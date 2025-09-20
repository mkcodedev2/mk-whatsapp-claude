import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'

export async function POST(request: NextRequest) {
  try {
    const { sessionId, number, message } = await request.json()

    if (!sessionId || !number || !message) {
      return NextResponse.json(
        { error: 'sessionId, number e message são obrigatórios' },
        { status: 400 }
      )
    }

    const manager = getWhatsAppManager()
    const result = await manager.sendMessage(sessionId, number, message)

    return NextResponse.json({
      success: true,
      messageId: result.id.id,
      timestamp: result.timestamp
    })
  } catch (error: any) {
    console.error('Erro ao enviar mensagem:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao enviar mensagem' },
      { status: 500 }
    )
  }
}