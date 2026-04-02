import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod/v4'

export const runtime = 'nodejs'

// In-memory support ticket store (demo)
interface SupportTicket {
  id: string
  userId: string
  subject: string
  description: string
  category: string
  status: string
  priority: string
  createdAt: string
  updatedAt: string
  response?: string
}

declare global {
  var __movaSupportTickets__: Map<string, SupportTicket[]>
}

if (!globalThis.__movaSupportTickets__) {
  globalThis.__movaSupportTickets__ = new Map<string, SupportTicket[]>()
}
const supportStore = globalThis.__movaSupportTickets__

const createTicketSchema = z.object({
  userId: z.string().min(1, 'userId requis'),
  subject: z.string().min(3, 'Le sujet doit avoir au moins 3 caracteres'),
  description: z.string().min(10, 'La description doit avoir au moins 10 caracteres'),
  category: z
    .enum(['course', 'paiement', 'livraison', 'compte', 'technique', 'autre'])
    .default('autre'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
})

// POST /api/mova/support
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, subject, description, category, priority } =
      createTicketSchema.parse(body)

    const now = new Date().toISOString()
    const ticket: SupportTicket = {
      id: `ticket-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId,
      subject,
      description,
      category,
      status: 'open',
      priority,
      createdAt: now,
      updatedAt: now,
    }

    const existing = supportStore.get(userId) || []
    existing.unshift(ticket)
    supportStore.set(userId, existing)

    return NextResponse.json(
      { success: true, data: ticket },
      { status: 201 }
    )
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || 'Donnees invalides' },
        { status: 400 }
      )
    }
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Support POST error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

// GET /api/mova/support?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const tickets = supportStore.get(userId) || []

    return NextResponse.json({
      success: true,
      data: {
        tickets,
        totalCount: tickets.length,
        openCount: tickets.filter((t) => t.status === 'open').length,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Support GET error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}
