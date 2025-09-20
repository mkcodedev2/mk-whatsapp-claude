"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { QRDisplay } from '@/components/whatsapp/qr-display'
import { MessageCircle, Loader2 } from 'lucide-react'

export default function Home() {
  const [sessionId, setSessionId] = useState('')
  const [sessionName, setSessionName] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const router = useRouter()

  const handleConnect = async () => {
    if (!sessionId || !sessionName) {
      alert('Por favor, preencha todos os campos')
      return
    }

    setIsConnecting(true)
    try {
      const response = await fetch('/api/whatsapp/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, sessionName })
      })

      if (response.ok) {
        setShowQR(true)
      } else {
        const error = await response.json()
        alert(`Erro: ${error.error}`)
      }
    } catch (error) {
      alert('Erro ao conectar')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleWhatsAppConnected = () => {
    console.log(`[Page] handleWhatsAppConnected chamado!`)
    setIsRedirecting(true)

    // Redirecionamento automático após 1.5 segundos
    setTimeout(() => {
      console.log(`[Page] Redirecionando para dashboard...`)
      router.push('/dashboard')
    }, 1500)
  }

  const goToDashboard = () => {
    router.push('/dashboard')
  }

  if (showQR) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <QRDisplay
            sessionId={sessionId}
            sessionName={sessionName}
            onConnected={handleWhatsAppConnected}
          />

          {isRedirecting && (
            <div className="mt-4 text-center">
              <div className="bg-green-100 border border-green-200 rounded-lg p-4 animate-pulse">
                <p className="text-green-800 font-medium mb-2">✓ WhatsApp Conectado!</p>
                <p className="text-green-600 text-sm">
                  Redirecionando para o Dashboard...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mb-4">
            <MessageCircle className="h-6 w-6 text-white" />
          </div>
          <CardTitle>WhatsApp Automation</CardTitle>
          <CardDescription>
            Conecte seu WhatsApp e automatize suas conversas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="sessionId" className="block text-sm font-medium mb-2">
              ID da Sessão
            </label>
            <input
              id="sessionId"
              type="text"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder="minha-sessao"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label htmlFor="sessionName" className="block text-sm font-medium mb-2">
              Nome da Sessão
            </label>
            <input
              id="sessionName"
              type="text"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="WhatsApp Principal"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button
            onClick={handleConnect}
            disabled={isConnecting}
            className="flex-1 bg-green-500 hover:bg-green-600"
          >
            {isConnecting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Conectando...
              </>
            ) : (
              'Conectar WhatsApp'
            )}
          </Button>
          <Button onClick={goToDashboard} variant="outline" className="flex-1">
            Dashboard
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}