import { prisma } from './prisma'
import { getSocketManager } from './socket-manager'

// Import whatsapp-web.js dinamicamente para evitar problemas SSR
let Client: any, LocalAuth: any, ClientOptions: any

const initWhatsAppWeb = async () => {
  if (!Client) {
    try {
      const whatsappWeb = await import('whatsapp-web.js')
      Client = whatsappWeb.Client
      LocalAuth = whatsappWeb.LocalAuth
      ClientOptions = whatsappWeb.ClientOptions
      console.log('[WhatsApp] whatsapp-web.js carregado com sucesso')
    } catch (error) {
      console.error('[WhatsApp] Erro ao carregar whatsapp-web.js:', error)
      throw error
    }
  }
}

// Configuração otimizada para whatsapp-web.js 1.34.1 no Windows (2025)
const getBrowserConfig = () => {
  const fs = require('fs')
  const path = require('path')

  // Primeiro tentar usar navegador instalado
  const possiblePaths = [
    // Chrome (mais compatível com WhatsApp Web)
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    // Edge Chromium
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ]

  for (const browserPath of possiblePaths) {
    try {
      if (browserPath && fs.existsSync(browserPath)) {
        console.log(`🌐 [WhatsApp] Navegador encontrado: ${browserPath}`)
        return {
          executablePath: browserPath,
          channel: undefined
        }
      }
    } catch (error) {
      continue
    }
  }

  // Fallback: usar Puppeteer padrão
  console.log('🌐 [WhatsApp] Usando navegador padrão do Puppeteer')
  return {
    executablePath: undefined,
    channel: 'chrome' // Força uso do Chrome se disponível
  }
}

interface WhatsAppSession {
  sessionId: string
  client: any // Client
  qrCode?: string
  status: 'connecting' | 'connected' | 'disconnected'
}

class WhatsAppManager {
  private sessions: Map<string, WhatsAppSession> = new Map()

  async createSession(sessionId: string, sessionName: string): Promise<WhatsAppSession> {
    console.log(`[WhatsApp] Criando sessão: ${sessionId}`)

    // Inicializar whatsapp-web.js se necessário
    await initWhatsAppWeb()

    // Verificar se já existe uma sessão ativa
    if (this.sessions.has(sessionId)) {
      const existing = this.sessions.get(sessionId)!
      console.log(`[WhatsApp] Sessão ${sessionId} já existe com status: ${existing.status}`)

      if (existing.status === 'connected') {
        console.log(`[WhatsApp] Sessão ${sessionId} já está conectada, retornando existente`)
        return existing
      } else if (existing.status === 'connecting') {
        console.log(`[WhatsApp] Sessão ${sessionId} ainda conectando, retornando existente`)
        return existing
      } else {
        // Destruir sessão anterior se desconectada
        console.log(`[WhatsApp] Destruindo sessão anterior desconectada: ${sessionId}`)
        try {
          await existing.client.destroy()
        } catch (error) {
          console.log(`[WhatsApp] Erro ao destruir sessão anterior: ${error}`)
        }
        this.sessions.delete(sessionId)
      }
    }

    // Verificar se há muitas sessões ativas (limite de 2)
    const activeSessions = Array.from(this.sessions.values()).filter(s => s.status !== 'disconnected')
    if (activeSessions.length >= 2) {
      console.log(`[WhatsApp] Limite de sessões ativas atingido (${activeSessions.length}), rejeitando nova sessão`)
      throw new Error('Limite de sessões simultâneas atingido. Desconecte uma sessão primeiro.')
    }

    console.log(`[WhatsApp] Salvando sessão no banco: ${sessionId}`)
    // Criar ou atualizar sessão no banco
    await prisma.session.upsert({
      where: { sessionId },
      update: {
        status: 'connecting',
        lastSeen: new Date()
      },
      create: {
        sessionId,
        name: sessionName,
        status: 'connecting'
      }
    })

    console.log(`[WhatsApp] Configurando cliente whatsapp-web.js 1.34.1`)

    // Obter configuração de navegador otimizada
    const browserConfig = getBrowserConfig()
    console.log(`[WhatsApp] Configuração do navegador:`, browserConfig)

    // Configuração otimizada para whatsapp-web.js 1.34.1 (padrão 2025)
    const clientOptions = {
      authStrategy: new LocalAuth({
        clientId: sessionId,
        dataPath: './sessions'
      }),
      puppeteer: {
        headless: true,
        executablePath: browserConfig.executablePath,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-extensions',
          '--disable-default-apps',
          '--disable-translate',
          '--disable-features=VizDisplayCompositor',
          '--disable-web-security',
          '--disable-blink-features=AutomationControlled',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-ipc-flooding-protection',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding'
        ],
        defaultViewport: null
      },
      webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
      },
      // Configurações específicas para estabilidade 2025
      restartOnAuthFail: true,
      takeoverOnConflict: true,
      takeoverTimeoutMs: 60000
    }

    const client = new Client(clientOptions)
    const session: WhatsAppSession = {
      sessionId,
      client,
      status: 'connecting'
    }

    this.sessions.set(sessionId, session)

    console.log(`[WhatsApp] 🚀 Inicializando whatsapp-web.js 1.34.1 para ${sessionId}`)
    console.log(`[WhatsApp] ⏱️ Timeout: 90 segundos (otimizado para 2025)`)

    try {
      // Garantir que Socket.io já está disponível via API
      console.log(`[WhatsApp] ✅ Usando Socket.io já inicializado`)

      // Buscar io de forma segura
      const socketManager = getSocketManager()
      let io: any = null

      try {
        // Tentar pegar o Socket.io já existente
        io = socketManager.getIOSync()
        if (!io) {
          console.log(`[WhatsApp] ⚠️ Socket.io não encontrado, será configurado durante os eventos`)
        } else {
          console.log(`[WhatsApp] ✅ Socket.io confirmado na porta ${socketManager.getPort()}`)
          console.log(`[WhatsApp] 📊 Clientes Socket.io: ${io.engine.clientsCount}`)
        }
      } catch (error) {
        console.log(`[WhatsApp] ⚠️ Socket.io será configurado depois:`, error.message)
      }

      console.log(`[WhatsApp] Configurando event handlers para ${sessionId}`)
      // Configurar event handlers ANTES de inicializar
      this.setupEventHandlers(sessionId, client, io)

      // Inicializar cliente com timeout otimizado para 2025
      const initPromise = client.initialize()
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout na inicialização WhatsApp após 90 segundos')), 90000)
      )

      // Aguardar inicialização com timeout
      await Promise.race([initPromise, timeoutPromise])

      console.log(`[WhatsApp] 🎉 Cliente ${sessionId} inicializado com SUCESSO!`)
      console.log(`[WhatsApp] 📱 WhatsApp Web ready para uso`)

    } catch (error) {
      console.error(`[WhatsApp] 💥 ERRO CRÍTICO na inicialização ${sessionId}:`, error)

      // Marcar sessão como falha no banco
      await prisma.session.update({
        where: { sessionId },
        data: {
          status: 'disconnected',
          qrCode: null
        }
      }).catch(dbError => console.error('[WhatsApp] Erro ao atualizar status:', dbError))

      // Cleanup do cliente com falha
      try {
        await client.destroy()
        console.log(`[WhatsApp] 🧹 Cliente destruído após falha`)
      } catch (destroyError) {
        console.log(`[WhatsApp] ⚠️ Erro ao destruir cliente: ${destroyError}`)
      }

      // Remover da lista de sessões
      this.sessions.delete(sessionId)

      throw new Error(`Falha crítica na inicialização do WhatsApp: ${error.message}`)
    }

    return session
  }

  private setupEventHandlers(sessionId: string, client: Client, io: any) {
    const session = this.sessions.get(sessionId)!

    // QR Code
    client.on('qr', async (qr: string) => {
      console.log(`[WhatsApp] 🔳 QR CODE GERADO para sessão: ${sessionId}`)
      console.log(`[WhatsApp] QR Code tem ${qr.length} caracteres`)

      session.qrCode = qr

      try {
        await prisma.session.update({
          where: { sessionId },
          data: { qrCode: qr, status: 'connecting' }
        })
        console.log(`[WhatsApp] ✅ QR Code salvo no banco para ${sessionId}`)

        // Emitir QR Code via Socket.io se disponível
        if (io && io.emit) {
          console.log(`[WhatsApp] Socket.io clientes conectados: ${io.engine.clientsCount}`)
          io.emit(`qr-${sessionId}`, { qr, sessionId })
          console.log(`[WhatsApp] ✅ QR Code ENVIADO via Socket.io para ${sessionId}`)
          console.log(`[WhatsApp] 📡 Evento emitido: 'qr-${sessionId}'`)
          console.log(`[WhatsApp] 📡 Dados: {qr: '${qr.substring(0, 50)}...', sessionId: '${sessionId}'}`)
        } else {
          console.log(`[WhatsApp] ⚠️ Socket.io não disponível, QR salvo apenas no banco`)
        }
      } catch (error) {
        console.error(`[WhatsApp] ❌ ERRO ao processar QR Code para ${sessionId}:`, error)
      }
    })

    // Cliente pronto
    client.on('ready', async () => {
      console.log(`[WhatsApp] ✅ Cliente pronto para ${sessionId}`)
      session.status = 'connected'
      session.qrCode = undefined

      await prisma.session.update({
        where: { sessionId },
        data: {
          status: 'connected',
          qrCode: null,
          connectedAt: new Date()
        }
      })

      if (io && io.emit) {
        console.log(`[WhatsApp] 📡 Enviando evento 'status-${sessionId}' com status 'connected'`)
        console.log(`[WhatsApp] 📡 Clientes conectados:`, io.engine.clientsCount)
        io.emit(`status-${sessionId}`, { status: 'connected', sessionId })
        console.log(`[WhatsApp] 📡 Evento enviado com sucesso para ${sessionId}`)

        // Emitir evento geral também
        io.emit('whatsapp-ready', { sessionId, status: 'connected' })
        console.log(`[WhatsApp] 📡 Evento geral whatsapp-ready enviado`)
      } else {
        console.log(`[WhatsApp] ⚠️ Socket.io não disponível para eventos de status`)
      }
    })

    // Autenticado
    client.on('authenticated', () => {
      console.log(`[WhatsApp] 🔐 Cliente autenticado: ${sessionId}`)
      if (io && io.emit) {
        io.emit(`status-${sessionId}`, { status: 'authenticated', sessionId })
      }
    })

    // Falha na autenticação
    client.on('auth_failure', async (msg: string) => {
      console.error(`[WhatsApp] ❌ Falha na autenticação para ${sessionId}:`, msg)
      session.status = 'disconnected'

      await prisma.session.update({
        where: { sessionId },
        data: { status: 'disconnected' }
      })

      if (io && io.emit) {
        io.emit(`status-${sessionId}`, { status: 'auth_failure', sessionId, error: msg })
      }
    })

    // Desconectado
    client.on('disconnected', async (reason: string) => {
      console.log(`[WhatsApp] 🔌 Cliente desconectado ${sessionId}:`, reason)
      session.status = 'disconnected'

      await prisma.session.update({
        where: { sessionId },
        data: { status: 'disconnected' }
      })

      if (io && io.emit) {
        io.emit(`status-${sessionId}`, { status: 'disconnected', sessionId, reason })
      }
    })

    // Eventos de erro
    client.on('error', async (error: any) => {
      console.error(`[WhatsApp] ❌ Erro no cliente ${sessionId}:`, error)

      // Se for erro de contexto destruído, tentar reconectar
      if (error.message && error.message.includes('Execution context was destroyed')) {
        console.log(`[WhatsApp] Tentando recuperar sessão ${sessionId}...`)
        session.status = 'disconnected'

        // Atualizar status no banco
        await prisma.session.update({
          where: { sessionId },
          data: { status: 'disconnected' }
        })

        // Emitir evento de erro
        if (io && io.emit) {
          io.emit(`status-${sessionId}`, {
            status: 'error',
            sessionId,
            error: 'Sessão perdida. Por favor, reconecte.'
          })
        }

        // Tentar destruir o cliente com falha
        try {
          await client.destroy()
        } catch (destroyError) {
          console.log(`[WhatsApp] Erro ao destruir cliente com falha: ${destroyError}`)
        }

        // Remover da lista de sessões ativas
        this.sessions.delete(sessionId)
      }
    })

    // Evento de loading screen
    client.on('loading_screen', (percent: number, message: string) => {
      console.log(`[WhatsApp] 📱 Loading ${sessionId}: ${percent}% - ${message}`)
    })

    // Mensagem recebida
    client.on('message', async (message: any) => {
      try {
        const contact = await message.getContact()

        // Salvar contato PRIMEIRO (se não existir)
        await prisma.contact.upsert({
          where: {
            sessionId_number: {
              sessionId,
              number: contact.id.user
            }
          },
          update: {
            name: contact.name || contact.pushname
          },
          create: {
            sessionId,
            number: contact.id.user,
            name: contact.name || contact.pushname,
            isGroup: contact.isGroup || false
          }
        })

        // Depois salvar a mensagem
        await prisma.message.create({
          data: {
            sessionId,
            messageId: message.id.id,
            fromNumber: message.from,
            toNumber: message.to,
            body: message.body || '',
            type: message.type || 'text',
            isFromMe: message.fromMe || false,
            timestamp: new Date(message.timestamp * 1000)
          }
        })

        if (io && io.emit) {
          io.emit(`message-${sessionId}`, {
            sessionId,
            message: {
              id: message.id.id,
              from: message.from,
              to: message.to,
              body: message.body,
              timestamp: message.timestamp,
              fromMe: message.fromMe
            }
          })
        }
      } catch (error) {
        console.error('Erro ao processar mensagem:', error)
      }
    })
  }

  async getSession(sessionId: string): Promise<WhatsAppSession | undefined> {
    return this.sessions.get(sessionId)
  }

  async getAllSessions(): Promise<WhatsAppSession[]> {
    return Array.from(this.sessions.values())
  }

  async disconnectSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (session) {
      await session.client.destroy()
      this.sessions.delete(sessionId)

      await prisma.session.update({
        where: { sessionId },
        data: { status: 'disconnected' }
      })
    }
  }

  async sendMessage(sessionId: string, number: string, message: string): Promise<any> {
    const session = this.sessions.get(sessionId)
    if (!session || session.status !== 'connected') {
      throw new Error('Sessão não está conectada')
    }

    const chatId = number.includes('@') ? number : `${number}@c.us`
    const result = await session.client.sendMessage(chatId, message)

    // Salvar mensagem enviada
    await prisma.message.create({
      data: {
        sessionId,
        messageId: result.id.id,
        fromNumber: result.from,
        toNumber: result.to,
        body: message,
        type: 'text',
        isFromMe: true,
        timestamp: new Date(result.timestamp * 1000)
      }
    })

    return result
  }

  async getContacts(sessionId: string): Promise<any[]> {
    const session = this.sessions.get(sessionId)
    if (!session || session.status !== 'connected') {
      throw new Error('Sessão não está conectada')
    }

    const contacts = await session.client.getContacts()

    // Salvar contatos no banco
    for (const contact of contacts) {
      await prisma.contact.upsert({
        where: {
          sessionId_number: {
            sessionId,
            number: contact.id.user
          }
        },
        update: {
          name: contact.name || contact.pushname,
          profilePic: contact.profilePicThumb
        },
        create: {
          sessionId,
          number: contact.id.user,
          name: contact.name || contact.pushname,
          profilePic: contact.profilePicThumb,
          isGroup: contact.isGroup || false
        }
      })
    }

    return contacts
  }

  async getChats(sessionId: string): Promise<any[]> {
    const session = this.sessions.get(sessionId)
    if (!session || session.status !== 'connected') {
      throw new Error('Sessão não está conectada')
    }

    return await session.client.getChats()
  }
}

// Singleton
let whatsappManager: WhatsAppManager | null = null

export function getWhatsAppManager(): WhatsAppManager {
  if (!whatsappManager) {
    whatsappManager = new WhatsAppManager()
  }
  return whatsappManager
}