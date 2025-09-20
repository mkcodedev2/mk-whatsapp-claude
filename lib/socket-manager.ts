import { Server } from 'socket.io'
import { createServer } from 'http'

class SocketManager {
  private io: Server | null = null
  private httpServer: any = null
  private port: number = 0 // Porta dinâmica
  private isInitialized: boolean = false
  private static globalInstance: SocketManager | null = null

  // Padrão Singleton verdadeiro compatível com Next.js 14
  static getInstance(): SocketManager {
    if (!SocketManager.globalInstance) {
      SocketManager.globalInstance = new SocketManager()
    }
    return SocketManager.globalInstance
  }

  // Detectar porta disponível automaticamente (range 4001-4020)
  private async findAvailablePort(): Promise<number> {
    const net = require('net')

    for (let port = 4001; port <= 4020; port++) {
      const isPortFree = await new Promise<boolean>((resolve) => {
        const server = net.createServer()

        server.on('error', () => {
          resolve(false)
        })

        server.listen(port, '127.0.0.1', () => {
          server.close(() => {
            resolve(true)
          })
        })
      })

      if (isPortFree) {
        console.log(`🎯 [Socket.io] Porta ${port} disponível`)
        return port
      } else {
        console.log(`⚠️ [Socket.io] Porta ${port} ocupada`)
      }
    }

    throw new Error('Nenhuma porta disponível no range 4001-4020')
  }

  async initialize(): Promise<{ io: Server; port: number }> {
    // Verificar se já foi inicializado
    if (this.isInitialized && this.io && this.httpServer) {
      console.log(`🔄 [Socket.io] Usando instância existente na porta ${this.port}`)
      return { io: this.io, port: this.port }
    }

    console.log(`🚀 [Socket.io] Inicializando servidor Socket.io...`)

    try {
      // Encontrar porta disponível dinamicamente
      this.port = await this.findAvailablePort()
      console.log(`🎯 [Socket.io] Utilizando porta dinâmica: ${this.port}`)

      // Criar servidor HTTP limpo
      this.httpServer = createServer()

      // Configurar Socket.io com opções otimizadas para 2025
      this.io = new Server(this.httpServer, {
        cors: {
          origin: '*',
          methods: ['GET', 'POST'],
          credentials: true
        },
        transports: ['websocket', 'polling'],
        allowEIO3: true,
        pingTimeout: 60000,
        pingInterval: 25000
      })

      // Event handlers essenciais
      this.setupEventHandlers()

      // Iniciar servidor com timeout
      await this.startServer()

      this.isInitialized = true
      console.log(`🚀 [Socket.io] SUCESSO! Servidor rodando na porta ${this.port}`)

      return { io: this.io, port: this.port }

    } catch (error) {
      console.error('❌ [Socket.io] Erro na inicialização:', error)
      await this.cleanup()
      throw error
    }
  }

  private setupEventHandlers(): void {
    if (!this.io) return

    this.io.on('connection', (socket) => {
      console.log(`✅ [Socket.io] Cliente conectado: ${socket.id}`)
      console.log(`📊 [Socket.io] Total de clientes: ${this.io?.engine.clientsCount || 0}`)

      socket.on('join-session', (sessionId: string) => {
        socket.join(`session-${sessionId}`)
        console.log(`✅ [Socket.io] Socket ${socket.id} entrou na sessão ${sessionId}`)
      })

      socket.on('leave-session', (sessionId: string) => {
        socket.leave(`session-${sessionId}`)
        console.log(`⚠️ [Socket.io] Socket ${socket.id} saiu da sessão ${sessionId}`)
      })

      socket.on('disconnect', (reason) => {
        console.log(`❌ [Socket.io] Cliente ${socket.id} desconectado: ${reason}`)
        console.log(`📊 [Socket.io] Clientes restantes: ${this.io?.engine.clientsCount || 0}`)
      })

      socket.on('error', (error) => {
        console.error(`🔥 [Socket.io] Erro no socket ${socket.id}:`, error)
      })
    })

    this.io.on('error', (error) => {
      console.error('🔥 [Socket.io] Erro no servidor:', error)
    })
  }

  private async startServer(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Timeout ao iniciar servidor na porta ${this.port}`))
      }, 5000)

      this.httpServer!.listen(this.port, '0.0.0.0', () => {
        clearTimeout(timeout)
        resolve()
      })

      this.httpServer!.on('error', (error: any) => {
        clearTimeout(timeout)
        reject(error)
      })
    })
  }

  async getIO(): Promise<Server> {
    if (!this.isInitialized || !this.io) {
      console.log(`🔄 [Socket.io] Auto-inicializando Socket.io...`)
      await this.initialize()
    }
    return this.io!
  }

  // Método para verificar e usar instância existente
  async ensureIO(): Promise<Server> {
    if (this.isInitialized && this.io) {
      return this.io
    }
    return await this.getIO()
  }

  getIOSync(): Server | null {
    return this.io
  }

  getPort(): number {
    return this.port
  }

  isReady(): boolean {
    return this.isInitialized && !!this.io && !!this.httpServer
  }

  // Cleanup completo
  async cleanup(): Promise<void> {
    console.log(`🧹 [Socket.io] Iniciando cleanup...`)

    if (this.io) {
      this.io.removeAllListeners()
      this.io.close()
      this.io = null
    }

    if (this.httpServer) {
      this.httpServer.close()
      this.httpServer = null
    }

    this.isInitialized = false
    this.port = 0

    console.log(`✅ [Socket.io] Cleanup completo`)
  }

  // Reset global (para desenvolvimento)
  static async resetGlobal(): Promise<void> {
    if (SocketManager.globalInstance) {
      await SocketManager.globalInstance.cleanup()
      SocketManager.globalInstance = null
    }
  }
}

// Export da função principal seguindo padrão 2025
export function getSocketManager(): SocketManager {
  return SocketManager.getInstance()
}

// Export para reset global (desenvolvimento/testes)
export async function resetSocketManager(): Promise<void> {
  await SocketManager.resetGlobal()
}