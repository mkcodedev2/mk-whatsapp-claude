"use client"

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, Smartphone, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'

interface QRDisplayProps {
  sessionId: string
  sessionName: string
  onConnected?: () => void
}

export function QRDisplay({ sessionId, sessionName, onConnected }: QRDisplayProps) {
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [status, setStatus] = useState<'loading' | 'waiting' | 'connected' | 'error'>('loading')
  const [countdown, setCountdown] = useState(90)
  const [socketPort, setSocketPort] = useState<number | null>(null)

  useEffect(() => {
    // Obter porta dinâmica do Socket.io
    console.log('🔌 [QR Display] Obtendo porta do Socket.io...')

    fetch('/api/socket')
      .then(res => res.json())
      .then(data => {
        console.log('🎯 [QR Display] Resposta do Socket.io:', data)
        if (data.port) {
          setSocketPort(data.port)
          console.log(`✅ [QR Display] Porta Socket.io configurada: ${data.port}`)
        } else {
          console.error('❌ [QR Display] Nenhuma porta recebida do Socket.io')
          setStatus('error')
        }
      })
      .catch(error => {
        console.error('❌ [QR Display] Erro ao obter porta Socket.io:', error)
        setStatus('error')
      })
  }, [])

  useEffect(() => {
    if (!socketPort) return

    let pollingInterval: NodeJS.Timeout
    let isConnected = false

    // SISTEMA DE POLLING COMO BACKUP
    const startPolling = () => {
      pollingInterval = setInterval(async () => {
        if (isConnected) return // Não fazer polling se já conectou via Socket

        try {
          console.log(`🔄 [Polling] Verificando status da sessão ${sessionId}...`)
          const response = await fetch(`/api/whatsapp/status?sessionId=${sessionId}`)
          const data = await response.json()

          console.log(`📊 [Polling] Status recebido:`, data)

          if (data.status === 'connected') {
            console.log(`🎉 [Polling] WhatsApp conectado via polling!`)
            setStatus('connected')
            setQrCode(null)
            isConnected = true
            clearInterval(pollingInterval)

            if (onConnected) {
              console.log(`🚀 [Polling] Executando callback de conexão`)
              onConnected()
            }
          }
        } catch (error) {
          console.error('❌ [Polling] Erro ao verificar status:', error)
        }
      }, 2000) // Verificar a cada 2 segundos
    }

    // Conectar ao Socket.io usando porta DINÂMICA obtida do servidor
    import('socket.io-client').then(({ io }) => {
      console.log(`🔌 [Socket.io] Conectando na porta dinâmica: ${socketPort}`)

      const socket = io(`http://localhost:${socketPort}`, {
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000
      })

      socket.on('connect', () => {
        console.log(`✅ [Socket.io] Conectado com SUCESSO na porta ${socketPort}`)
        console.log(`🆔 [Socket.io] Socket ID: ${socket.id}`)
      })

      socket.on('connect_error', (error) => {
        console.error(`❌ [Socket.io] Erro de conexão na porta ${socketPort}:`, error)
        console.log(`🔄 [Socket.io] Iniciando polling como backup...`)
        startPolling() // Iniciar polling se Socket.io falhar
      })

      socket.on('disconnect', (reason) => {
        console.log(`⚠️ [Socket.io] Desconectado: ${reason}`)
        if (reason === 'io server disconnect') {
          socket.connect()
        }
      })

      socket.on(`qr-${sessionId}`, async (data: any) => {
        console.log('📱 [Socket.io] QR Code recebido:', data)
        if (data.qr) {
          try {
            console.log('🔄 [Socket.io] Convertendo QR Code para imagem...')
            const qrDataUrl = await QRCode.toDataURL(data.qr, {
              width: 256,
              margin: 2,
              color: {
                dark: '#000000',
                light: '#FFFFFF'
              }
            })
            setQrCode(qrDataUrl)
            setStatus('waiting')
            setCountdown(90) // Reset countdown
            console.log('✅ [Socket.io] QR Code exibido com sucesso')
          } catch (error) {
            console.error('❌ [Socket.io] Erro ao gerar QR code:', error)
            setStatus('error')
          }
        }
      })

      socket.on(`status-${sessionId}`, (data: any) => {
        console.log(`📊 [Socket.io] Status recebido para ${sessionId}:`, data)
        if (data.status === 'connected') {
          console.log(`🎉 [Socket.io] WhatsApp conectado!`)
          setStatus('connected')
          setQrCode(null)
          isConnected = true
          clearInterval(pollingInterval) // Parar polling

          if (onConnected) {
            console.log(`🚀 [Socket.io] Executando callback de conexão`)
            onConnected()
          }
        } else if (data.status === 'auth_failure' || data.status === 'disconnected') {
          console.log(`❌ [Socket.io] Status de erro:`, data.status)
          setStatus('error')
        }
      })

      // Escutar evento geral também
      socket.on('whatsapp-ready', (data: any) => {
        console.log(`🎉 [Socket.io] Evento whatsapp-ready recebido:`, data)
        if (data.sessionId === sessionId) {
          console.log(`🎉 [Socket.io] WhatsApp ready para nossa sessão!`)
          setStatus('connected')
          setQrCode(null)
          isConnected = true
          clearInterval(pollingInterval) // Parar polling

          if (onConnected) {
            console.log(`🚀 [Socket.io] Executando callback via whatsapp-ready`)
            onConnected()
          }
        }
      })

      console.log(`🔌 [Socket.io] Configurado para sessão ${sessionId}`)

      // Solicitar QR inicial
      fetchQR()

      // Iniciar polling como backup
      startPolling()

      return () => {
        socket.disconnect()
        if (pollingInterval) clearInterval(pollingInterval)
      }
    })
  }, [sessionId, socketPort])

  useEffect(() => {
    // Countdown timer
    if (status === 'waiting' && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    } else if (countdown === 0) {
      setStatus('error')
    }
  }, [countdown, status])

  const fetchQR = async () => {
    try {
      console.log('Buscando QR Code para sessão:', sessionId)
      const response = await fetch(`/api/whatsapp/qr?sessionId=${sessionId}`)
      const data = await response.json()

      console.log('Resposta do QR Code:', data)

      if (data.status === 'connected') {
        setStatus('connected')
      } else if (data.qr) {
        console.log('QR Code recebido, gerando imagem...')
        const qrDataUrl = await QRCode.toDataURL(data.qr, {
          width: 256,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        })
        setQrCode(qrDataUrl)
        setStatus('waiting')
        console.log('QR Code gerado com sucesso')
      } else {
        console.log('QR Code ainda não disponível')
      }
    } catch (error) {
      console.error('Erro ao buscar QR:', error)
      setStatus('error')
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>{sessionName}</CardTitle>
        <CardDescription>
          {status === 'waiting' && `Escaneie o QR Code com seu WhatsApp (${countdown}s)`}
          {status === 'connected' && 'WhatsApp conectado com sucesso!'}
          {status === 'loading' && 'Iniciando sessão...'}
          {status === 'error' && 'Erro na conexão. Tente novamente.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center p-6">
        {status === 'loading' && (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-green-500" />
            <p className="text-sm text-muted-foreground">Gerando QR Code...</p>
          </div>
        )}

        {status === 'waiting' && qrCode && (
          <div className="flex flex-col items-center gap-4">
            <img src={qrCode} alt="QR Code" className="rounded-lg" />
            <div className={cn(
              "bg-gray-100 px-4 py-2 rounded-full text-sm font-medium",
              countdown < 30 && "bg-red-100 text-red-700",
              countdown >= 30 && "bg-green-100 text-green-700"
            )}>
              Expira em {countdown} segundos
            </div>
          </div>
        )}

        {status === 'connected' && (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-green-100 p-4">
              <Smartphone className="h-12 w-12 text-green-600" />
            </div>
            <p className="text-lg font-medium text-green-600">Conectado!</p>
            <p className="text-sm text-muted-foreground text-center">
              Seu WhatsApp está conectado e pronto para uso
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-red-100 p-4">
              <WifiOff className="h-12 w-12 text-red-600" />
            </div>
            <p className="text-lg font-medium text-red-600">Conexão Falhou</p>
            <p className="text-sm text-muted-foreground text-center">
              Não foi possível conectar ao WhatsApp.
              Por favor, tente novamente.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}