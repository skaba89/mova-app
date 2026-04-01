export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { topupSchema } from '@/lib/validations';

// GET /api/mova/wallet?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    // Use userId from headers — always show own wallet
    let wallet = await db.wallet.findUnique({
      where: { userId },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    // Auto-create wallet if not found
    if (!wallet) {
      wallet = await db.wallet.create({
        data: { userId },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });
    }

    const transactions = await db.walletTransaction.findMany({
      where: { walletId: wallet.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: wallet.id,
        balance: wallet.balance,
        currency: wallet.currency,
        isBlocked: wallet.isBlocked,
        user: wallet.user,
        recentTransactions: transactions,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la récupération du portefeuille' },
      { status: 500 }
    );
  }
}

// POST /api/mova/wallet/topup
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(topupSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const { amount, method, provider } = body;

    if (amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Le montant doit être supérieur à zéro' },
        { status: 400 }
      );
    }

    const validMethods = ['mobile_money', 'card', 'transfer'];
    if (!validMethods.includes(method)) {
      return NextResponse.json(
        { success: false, error: 'Méthode de paiement invalide' },
        { status: 400 }
      );
    }

    // Find or create wallet — use userId from headers
    let wallet = await db.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      wallet = await db.wallet.create({ data: { userId } });
    }

    if (wallet.isBlocked) {
      return NextResponse.json(
        { success: false, error: 'Ce portefeuille est désactivé' },
        { status: 400 }
      );
    }

    // Generate reference
    const reference = `TOPUP-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // Create transaction and update balance in a transaction
    const [transaction] = await db.$transaction([
      db.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'credit',
          amount,
          description: `Recharge via ${provider || method}`,
          method,
          provider: provider || null,
          reference,
          status: 'completed',
        },
      }),
      db.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: amount } },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        transactionId: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        reference: transaction.reference,
        status: transaction.status,
        newBalance: wallet.balance + amount,
        currency: wallet.currency,
        createdAt: transaction.createdAt,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la recharge' },
      { status: 500 }
    );
  }
}
