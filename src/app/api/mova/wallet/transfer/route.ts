export const runtime = 'nodejs';

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateRequest } from '@/lib/mova/auth-middleware';

// POST /api/mova/wallet/transfer
export async function POST(request: NextRequest) {
  try {
    const auth = await validateRequest(request);
    if (!auth.success) return auth.response;

    // C4 fix: always use authenticated user ID, never trust body.fromUserId
    const authenticatedUserId = auth.user.id;

    const body = await request.json();
    const { toUserId, amount } = body;

    if (!toUserId || !amount) {
      return NextResponse.json(
        { success: false, error: 'Le destinataire et le montant sont requis' },
        { status: 400 }
      );
    }

    if (authenticatedUserId === toUserId) {
      return NextResponse.json(
        { success: false, error: 'Vous ne pouvez pas effectuer un transfert vers votre propre portefeuille' },
        { status: 400 }
      );
    }

    if (amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Le montant doit être supérieur à zéro' },
        { status: 400 }
      );
    }

    // Find or create both wallets
    const [senderWallet, recipientWallet] = await Promise.all([
      db.wallet.findUnique({ where: { userId: authenticatedUserId } }),
      db.wallet.findUnique({ where: { userId: toUserId } }),
    ]);

    if (!senderWallet) {
      return NextResponse.json(
        { success: false, error: 'Portefeuille de l\'expéditeur introuvable' },
        { status: 404 }
      );
    }

    if (!recipientWallet) {
      // Auto-create recipient wallet
      await db.wallet.create({ data: { userId: toUserId } });
    }

    if (!senderWallet.isActive) {
      return NextResponse.json(
        { success: false, error: 'Votre portefeuille est désactivé' },
        { status: 400 }
      );
    }

    const reference = `TRF-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    // Perform transfer in a transaction with atomic balance check (BUG-011 fix)
    const result = await db.$transaction(async (tx) => {
      // Re-read sender wallet inside transaction to prevent race condition
      const freshSender = await tx.wallet.findUnique({ where: { id: senderWallet.id } });
      if (!freshSender || !freshSender.isActive) {
        throw new Error('Portefeuille de l\'expediteur introuvable ou desactive');
      }
      if (Number(freshSender.balance) < amount) {
        throw new Error('Solde insuffisant pour effectuer ce transfert');
      }

      // Debit sender (using fresh balance)
      const senderNewBalance = Number(freshSender.balance) - amount;
      const debitTx = await tx.walletTransaction.create({
        data: {
          walletId: senderWallet.id,
          type: 'transfer_out',
          amount,
          balance: senderNewBalance,
          description: `Transfert vers l'utilisateur ${toUserId.substring(0, 8)}`,
          method: 'transfer',
          reference: `${reference}-OUT`,
          status: 'completed',
        },
      });
      await tx.wallet.update({
        where: { id: freshSender.id },
        data: { balance: { decrement: amount } },
      });

      // Get recipient wallet (may have been created)
      const recipient = await tx.wallet.findUnique({ where: { userId: toUserId } });
      if (!recipient) throw new Error('Portefeuille du destinataire introuvable');

      // Credit recipient
      const recipientNewBalance = Number(recipient.balance) + amount;
      const creditTx = await tx.walletTransaction.create({
        data: {
          walletId: recipient.id,
          type: 'transfer_in',
          amount,
          balance: recipientNewBalance,
          description: `Transfert de l'utilisateur ${authenticatedUserId.substring(0, 8)}`,
          method: 'transfer',
          reference: `${reference}-IN`,
          status: 'completed',
        },
      });
      await tx.wallet.update({
        where: { id: recipient.id },
        data: { balance: { increment: amount } },
      });

      return { debitTx, creditTx };
    });

    // Fetch sender user name for description
    const senderUser = await db.user.findUnique({
      where: { id: authenticatedUserId },
      select: { name: true },
    });

    const recipientUser = await db.user.findUnique({
      where: { id: toUserId },
      select: { name: true },
    });

    // M2 fix: fetch fresh wallet balances after transaction instead of using pre-transaction snapshot
    const [freshSenderWallet, freshRecipientWallet] = await Promise.all([
      db.wallet.findUnique({ where: { userId: authenticatedUserId } }),
      db.wallet.findUnique({ where: { userId: toUserId } }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        reference,
        amount,
        currency: freshSenderWallet?.currency ?? senderWallet.currency,
        sender: {
          userId: authenticatedUserId,
          name: senderUser?.name,
          newBalance: freshSenderWallet ? Number(freshSenderWallet.balance) : 0,
        },
        recipient: {
          userId: toUserId,
          name: recipientUser?.name,
        },
        debitTransaction: result.debitTx.id,
        creditTransaction: result.creditTx.id,
        completedAt: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors du transfert: ${message}` },
      { status: 500 }
    );
  }
}
