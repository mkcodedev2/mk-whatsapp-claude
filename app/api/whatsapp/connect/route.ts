import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sessionId, sessionName } = body

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId é obrigatório' },
        { status: 400 }
      )
    }

    const manager = getWhatsAppManager()
    console.log(`[API] Iniciando conexão para sessão: ${sessionId}`)

    const session = await manager.createSession(
      sessionId,
      sessionName || `Sessão ${sessionId}`
    )

    return NextResponse.json({
      success: true,
      sessionId: session.sessionId,
      status: session.status,
      hasQR: !!session.qrCode,
      message: 'Sessão criada. Aguardando QR Code...'
    })
  } catch (error: any) {
    console.error('[API] Erro ao conectar:', error)
    return NextResponse.json(
      {
        error: error.message || 'Erro ao conectar',
        details: error.toString()
      },
      { status: 500 }
    )
  }
}