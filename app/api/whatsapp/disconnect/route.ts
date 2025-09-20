import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'

export async function POST(request: NextRequest) {
  try {
    const { sessionId } = await request.json()

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId é obrigatório' },
        { status: 400 }
      )
    }

    const manager = getWhatsAppManager()
    await manager.disconnectSession(sessionId)

    return NextResponse.json({
      success: true,
      message: 'Sessão desconectada com sucesso'
    })
  } catch (error: any) {
    console.error('Erro ao desconectar sessão:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao desconectar sessão' },
      { status: 500 }
    )
  }
}