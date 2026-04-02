import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod/v4'

export const runtime = 'nodejs'

declare global {
  var __movaSupportTickets__: Map<
    string,
    {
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
    }[]
  >
}

const supportStore = globalThis.__movaSupportTickets__ || new Map()

// GET /api/mova/support/[id]?userId=xxx
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const tickets = supportStore.get(userId) || []
    const ticket = tickets.find((t) => t.id === id)

    if (!ticket) {
      return NextResponse.json(
        { success: false, error: 'Ticket non trouve' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: ticket })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Support GET by id error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

const updateTicketSchema = z.object({
  status: z
    .enum(['open', 'in_progress', 'resolved', 'closed'])
    .optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  response: z.string().optional(),
})

// PATCH /api/mova/support/[id]?userId=xxx
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const updates = updateTicketSchema.parse(body)

    const tickets = supportStore.get(userId) || []
    const index = tickets.findIndex((t) => t.id === id)

    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Ticket non trouve' },
        { status: 404 }
      )
    }

    tickets[index] = {
      ...tickets[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    supportStore.set(userId, tickets)

    return NextResponse.json({
      success: true,
      data: tickets[index],
    })
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || 'Donnees invalides' },
        { status: 400 }
      )
    }
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Support PATCH error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

// DELETE /api/mova/support/[id]?userId=xxx
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const tickets = supportStore.get(userId) || []
    const index = tickets.findIndex((t) => t.id === id)

    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Ticket non trouve' },
        { status: 404 }
      )
    }

    const [removed] = tickets.splice(index, 1)
    supportStore.set(userId, tickets)

    return NextResponse.json({ success: true, data: removed })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Support DELETE error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}
