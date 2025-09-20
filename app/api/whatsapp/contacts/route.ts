import { NextRequest, NextResponse } from 'next/server'
import { getWhatsAppManager } from '@/lib/whatsapp-client'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')
    const refresh = searchParams.get('refresh') === 'true'

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId é obrigatório' },
        { status: 400 }
      )
    }

    if (refresh) {
      // Buscar contatos diretamente do WhatsApp
      const manager = getWhatsAppManager()
      await manager.getContacts(sessionId)
    }

    // Buscar contatos do banco de dados
    const contacts = await prisma.contact.findMany({
      where: { sessionId },
      orderBy: { name: 'asc' }
    })

    // Buscar última mensagem de cada contato
    const contactsWithLastMessage = await Promise.all(
      contacts.map(async (contact) => {
        const lastMessage = await prisma.message.findFirst({
          where: {
            sessionId,
            OR: [
              { fromNumber: { contains: contact.number } },
              { toNumber: { contains: contact.number } }
            ]
          },
          orderBy: { timestamp: 'desc' }
        })

        return {
          ...contact,
          lastMessage: lastMessage ? {
            body: lastMessage.body,
            timestamp: lastMessage.timestamp,
            isFromMe: lastMessage.isFromMe
          } : null
        }
      })
    )

    return NextResponse.json({
      contacts: contactsWithLastMessage
    })
  } catch (error: any) {
    console.error('Erro ao buscar contatos:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar contatos' },
      { status: 500 }
    )
  }
}