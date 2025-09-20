"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageCircle, Users, Link, Power, RefreshCw, Send } from 'lucide-react'

interface Session {
  sessionId: string
  name: string
  status: string
  connectedAt: string | null
  lastSeen: string
}

interface Stats {
  totalMessages: number
  totalContacts: number
  activeSessions: number
}

export default function Dashboard() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [stats, setStats] = useState<Stats>({
    totalMessages: 0,
    totalContacts: 0,
    activeSessions: 0
  })
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetchSessions()
    const interval = setInterval(fetchSessions, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/whatsapp/status')
      const data = await response.json()
      setSessions(data.sessions || [])

      const activeSessions = data.sessions?.filter(
        (s: Session) => s.status === 'connected'
      ).length || 0

      setStats({
        totalMessages: 0,
        totalContacts: 0,
        activeSessions
      })
    } catch (error) {
      console.error('Erro ao buscar sessões:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDisconnect = async (sessionId: string) => {
    if (!confirm('Deseja desconectar esta sessão?')) return

    try {
      const response = await fetch('/api/whatsapp/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      })

      if (response.ok) {
        fetchSessions()
      }
    } catch (error) {
      console.error('Erro ao desconectar:', error)
    }
  }

  const goToChat = (sessionId: string) => {
    router.push(`/chat?sessionId=${sessionId}`)
  }

  const goToConnect = () => {
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <Button onClick={goToConnect} className="bg-green-500 hover:bg-green-600">
              Nova Conexão
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Estatísticas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Mensagens</CardTitle>
              <MessageCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalMessages}</div>
              <p className="text-xs text-muted-foreground">Total enviadas/recebidas</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Contatos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalContacts}</div>
              <p className="text-xs text-muted-foreground">Contatos salvos</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sessões Ativas</CardTitle>
              <Link className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.activeSessions}</div>
              <p className="text-xs text-muted-foreground">WhatsApp conectados</p>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Sessões */}
        <Card>
          <CardHeader>
            <CardTitle>Sessões WhatsApp</CardTitle>
            <CardDescription>Gerencie suas conexões WhatsApp</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Nenhuma sessão encontrada. Conecte um WhatsApp para começar.
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div
                    key={session.sessionId}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-3 h-3 rounded-full ${
                          session.status === 'connected'
                            ? 'bg-green-500'
                            : session.status === 'connecting'
                            ? 'bg-yellow-500 animate-pulse'
                            : 'bg-gray-400'
                        }`}
                      />
                      <div>
                        <h3 className="font-semibold">{session.name}</h3>
                        <p className="text-sm text-gray-500">
                          {session.status === 'connected'
                            ? 'Conectado'
                            : session.status === 'connecting'
                            ? 'Conectando...'
                            : 'Desconectado'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {session.status === 'connected' && (
                        <>
                          <Button
                            onClick={() => goToChat(session.sessionId)}
                            size="sm"
                            variant="outline"
                          >
                            <Send className="h-4 w-4 mr-1" />
                            Chat
                          </Button>
                          <Button
                            onClick={() => handleDisconnect(session.sessionId)}
                            size="sm"
                            variant="destructive"
                          >
                            <Power className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}