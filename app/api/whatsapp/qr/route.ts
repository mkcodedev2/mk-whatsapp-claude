import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    console.log('[API QR] Recebendo requisição para buscar QR Code')
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId é obrigatório' },
        { status: 400 }
      )
    }

    console.log(`[API QR] Buscando sessão: ${sessionId}`)

    // Primeiro tentar buscar da memória
    const manager = getWhatsAppManager()
    const session = await manager.getSession(sessionId)

    if (session) {
      console.log(`[API QR] Sessão encontrada na memória: ${session.status}`)
      return NextResponse.json({
        qr: session.qrCode || null,
        status: session.status,
        sessionId
      })
    }

    // Se não estiver na memória, buscar no banco de dados
    console.log(`[API QR] Sessão não encontrada na memória, buscando no banco...`)
    const dbSession = await prisma.session.findUnique({
      where: { sessionId }
    })

    if (!dbSession) {
      console.log(`[API QR] Sessão não encontrada no banco`)
      return NextResponse.json(
        { error: 'Sessão não encontrada' },
        { status: 404 }
      )
    }

    console.log(`[API QR] Sessão encontrada no banco: ${dbSession.status}`)
    return NextResponse.json({
      qr: dbSession.qrCode || null,
      status: dbSession.status,
      sessionId
    })
  } catch (error: any) {
    console.error('[API QR] Erro ao obter QR code:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao obter QR code' },
      { status: 500 }
    )
  }
}