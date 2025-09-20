import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'
import { getSocketManager } from '@/lib/socket-manager'

export async function POST(request: NextRequest) {
  try {
    console.log('[API] Recebendo requisição para inicializar sessão')

    const { sessionId, sessionName } = await request.json()
    console.log('[API] Dados recebidos:', { sessionId, sessionName })

    if (!sessionId || !sessionName) {
      console.log('[API] Dados faltando')
      return NextResponse.json(
        { error: 'sessionId e sessionName são obrigatórios' },
        { status: 400 }
      )
    }

    console.log('[API] Verificando Socket.io...')
    // Verificar se o Socket.io já está disponível sem tentar inicializar
    const socketManager = getSocketManager()
    const io = socketManager.getIOSync()
    if (!io) {
      console.log('[API] Socket.io não está inicializado ainda, mas continuando...')
    } else {
      console.log('[API] Socket.io confirmado disponível')
    }

    console.log('[API] Criando sessão WhatsApp...')
    const manager = getWhatsAppManager()
    const session = await manager.createSession(sessionId, sessionName)
    console.log('[API] Sessão criada com sucesso')

    return NextResponse.json({
      success: true,
      sessionId,
      status: session.status
    })
  } catch (error: any) {
    console.error('[API] ERRO COMPLETO ao inicializar sessão:', error)
    console.error('[API] Stack trace:', error.stack)
    return NextResponse.json(
      { error: error.message || 'Erro ao inicializar sessão', details: error.stack },
      { status: 500 }
    )
  }
}