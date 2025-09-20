import { NextResponse } from 'next/server'
import { getSocketManager } from '@/lib/socket-manager'

export async function GET() {
  try {
    console.log('📡 [API Socket] Obtendo informações do Socket.io...')

    const manager = getSocketManager()

    // Verificar se já está inicializado
    if (manager.isReady()) {
      const port = manager.getPort()
      console.log(`✅ [API Socket] Socket.io já rodando na porta ${port}`)

      return NextResponse.json({
        port,
        url: `http://localhost:${port}`,
        status: 'ready'
      })
    }

    // Inicializar se necessário
    console.log('🔄 [API Socket] Inicializando Socket.io...')
    const { io, port } = await manager.initialize()

    console.log(`🚀 [API Socket] Socket.io inicializado com sucesso na porta ${port}`)

    return NextResponse.json({
      port,
      url: `http://localhost:${port}`,
      status: 'initialized',
      clients: io.engine.clientsCount || 0
    })

  } catch (error: any) {
    console.error('❌ [API Socket] Erro ao obter informações do Socket.io:', error)

    return NextResponse.json(
      {
        error: error.message || 'Erro ao obter informações do Socket.io',
        status: 'error'
      },
      { status: 500 }
    )
  }
}