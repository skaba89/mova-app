import { NextRequest, NextResponse } from 'next/server'

// Valid beta codes — in production, store in database
const VALID_BETA_CODES = new Set([
  'MOVA-BETA',
  'MOVA-2025',
  'MOVA-ALPHA',
  'MOVATEST',
])

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code } = body

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Code requis' },
        { status: 400 }
      )
    }

    const normalized = code.trim().toUpperCase()

    if (VALID_BETA_CODES.has(normalized)) {
      return NextResponse.json({
        success: true,
        message: 'Code beta valide',
        code: normalized,
      })
    }

    return NextResponse.json(
      { success: false, error: 'Code beta invalide' },
      { status: 401 }
    )
  } catch {
    return NextResponse.json(
      { success: false, error: 'Requete invalide' },
      { status: 400 }
    )
  }
}
