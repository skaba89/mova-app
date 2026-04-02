export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { validateBody, feedbackSchema } from '@/lib/validations';
import { errorLogger } from '@/lib/error-logger';
import { cache } from '@/lib/cache';

// ─── In-Memory Storage (demo mode) ─────────────────────────────────────

interface FeedbackEntry {
  id: string;
  userId: string;
  type: 'ride' | 'delivery' | 'general';
  targetId?: string;
  rating: number;
  comment?: string;
  categories?: string[];
  createdAt: string;
}

const feedbackStore = new Map<string, FeedbackEntry>();
let feedbackCounter = 0;

// ─── POST /api/mova/feedback — Submit feedback ──────────────────────────

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(feedbackSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const { type, targetId, rating, comment, categories } = validated.data;

    feedbackCounter++;
    const feedbackId = `fb-${Date.now()}-${feedbackCounter}`;

    const entry: FeedbackEntry = {
      id: feedbackId,
      userId,
      type,
      targetId,
      rating,
      comment,
      categories,
      createdAt: new Date().toISOString(),
    };

    feedbackStore.set(feedbackId, entry);

    // Invalidate cached stats
    cache.del('feedback:stats');

    // Log as info
    errorLogger.logInfo(`Nouveau feedback soumis: ${feedbackId}`, {
      path: '/api/mova/feedback',
      method: 'POST',
      userId,
    });

    return NextResponse.json({
      success: true,
      data: { feedbackId },
      message: 'Merci pour votre retour !',
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    errorLogger.logError(error, { path: '/api/mova/feedback', method: 'POST' });
    return NextResponse.json(
      { success: false, error: `Erreur lors de la soumission du feedback: ${message}` },
      { status: 500 }
    );
  }
}

// ─── GET /api/mova/feedback?type=ride&targetId=xxx&minRating=3&page=1&limit=20 ──

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const targetId = searchParams.get('targetId');
    const minRating = searchParams.get('minRating');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);

    // Get all feedback entries
    let entries = Array.from(feedbackStore.values());

    // Non-admin users only see their own feedback
    if (userRole !== 'admin') {
      entries = entries.filter((e) => e.userId === userId);
    }

    // Apply filters
    if (type) {
      entries = entries.filter((e) => e.type === type);
    }
    if (targetId) {
      entries = entries.filter((e) => e.targetId === targetId);
    }
    if (minRating) {
      const min = parseInt(minRating, 10);
      entries = entries.filter((e) => e.rating >= min);
    }

    // Sort by newest first
    entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Calculate average rating
    const totalEntries = entries.length;
    const averageRating = totalEntries > 0
      ? entries.reduce((sum, e) => sum + e.rating, 0) / totalEntries
      : 0;

    // Paginate
    const offset = (page - 1) * limit;
    const paginatedEntries = entries.slice(offset, offset + limit);

    return NextResponse.json({
      success: true,
      data: paginatedEntries,
      meta: {
        averageRating: Math.round(averageRating * 10) / 10,
        totalCount: totalEntries,
        page,
        limit,
        totalPages: Math.ceil(totalEntries / limit),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    errorLogger.logError(error, { path: '/api/mova/feedback', method: 'GET' });
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération des feedbacks: ${message}` },
      { status: 500 }
    );
  }
}
