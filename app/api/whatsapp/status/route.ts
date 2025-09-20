import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')

    if (sessionId) {
      // Status de uma sessão específica
      const manager = getWhatsAppManager()
      const session = await manager.getSession(sessionId)

      if (!session) {
        // Buscar no banco de dados
        const dbSession = await prisma.session.findUnique({
          where: { sessionId }
        })

        if (!dbSession) {
          return NextResponse.json(
            { error: 'Sessão não encontrada' },
            { status: 404 }
          )
        }

        return NextResponse.json({
          sessionId: dbSession.sessionId,
          name: dbSession.name,
          status: dbSession.status,
          connectedAt: dbSession.connectedAt,
          lastSeen: dbSession.lastSeen
        })
      }

      return NextResponse.json({
        sessionId: session.sessionId,
        status: session.status,
        hasQR: !!session.qrCode
      })
    } else {
      // Status de todas as sessões
      const dbSessions = await prisma.session.findMany({
        orderBy: { createdAt: 'desc' }
      })

      const manager = getWhatsAppManager()
      const activeSessions = await manager.getAllSessions()

      const sessions = dbSessions.map(dbSession => {
        const activeSession = activeSessions.find(s => s.sessionId === dbSession.sessionId)
        return {
          sessionId: dbSession.sessionId,
          name: dbSession.name,
          status: activeSession ? activeSession.status : dbSession.status,
          connectedAt: dbSession.connectedAt,
          lastSeen: dbSession.lastSeen,
          hasQR: activeSession ? !!activeSession.qrCode : false
        }
      })

      return NextResponse.json({ sessions })
    }
  } catch (error: any) {
    console.error('Erro ao obter status:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao obter status' },
      { status: 500 }
    )
  }
}