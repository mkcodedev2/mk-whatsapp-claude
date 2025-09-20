import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')
    const contactNumber = searchParams.get('contact')
    const limit = parseInt(searchParams.get('limit') || '50')

    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId é obrigatório' },
        { status: 400 }
      )
    }

    let whereCondition: any = { sessionId }

    if (contactNumber) {
      // Filtrar mensagens de/para um contato específico
      whereCondition = {
        sessionId,
        OR: [
          { fromNumber: { contains: contactNumber } },
          { toNumber: { contains: contactNumber } }
        ]
      }
    }

    const messages = await prisma.message.findMany({
      where: whereCondition,
      orderBy: { timestamp: 'desc' },
      take: limit
    })

    return NextResponse.json({
      messages: messages.reverse() // Retornar em ordem cronológica
    })
  } catch (error: any) {
    console.error('Erro ao buscar mensagens:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao buscar mensagens' },
      { status: 500 }
    )
  }
}