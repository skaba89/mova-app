export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateRequest } from '@/lib/mova/auth-middleware';

// POST /api/mova/wallet/transfer
export async function POST(request: NextRequest) {
  try {
    const auth = await validateRequest(request);
    if (!auth.success) return auth.response;

    const body = await request.json();
    const { fromUserId, toUserId, amount } = body;

    if (!fromUserId || !toUserId || !amount) {
      return NextResponse.json(
        { success: false, error: 'L\'expéditeur, le destinataire et le montant sont requis' },
        { status: 400 }
      );
    }

    if (fromUserId === toUserId) {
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
      db.wallet.findUnique({ where: { userId: fromUserId } }),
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

    const reference = `TRF-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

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
          description: `Transfert de l'utilisateur ${fromUserId.substring(0, 8)}`,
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
      where: { id: fromUserId },
      select: { name: true },
    });

    const recipientUser = await db.user.findUnique({
      where: { id: toUserId },
      select: { name: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        reference,
        amount,
        currency: senderWallet.currency,
        sender: {
          userId: fromUserId,
          name: senderUser?.name,
          newBalance: Number(senderWallet.balance) - amount,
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
