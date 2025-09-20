"use client"

import { useEffect, useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Send, Paperclip, Smile } from 'lucide-react'
import { formatTime, formatPhoneNumber } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  fromNumber: string
  toNumber: string
  body: string
  timestamp: string | Date
  isFromMe: boolean
}

interface ChatInterfaceProps {
  sessionId: string
  contactNumber: string
  contactName?: string
}

export function ChatInterface({ sessionId, contactNumber, contactName }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [socketPort, setSocketPort] = useState<number | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    // Obter porta do Socket.io
    fetch('/api/socket')
      .then(res => res.json())
      .then(data => setSocketPort(data.port))
      .catch(console.error)
  }, [])

  useEffect(() => {
    // Carregar mensagens iniciais
    fetchMessages()
  }, [sessionId, contactNumber])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (!socketPort) return

    // Conectar ao Socket.io para receber mensagens em tempo real
    import('socket.io-client').then(({ io }) => {
      const socket = io(`http://localhost:${socketPort}`)

      socket.on(`message-${sessionId}`, (data: any) => {
        const { message } = data
        if (
          message.from.includes(contactNumber) ||
          message.to.includes(contactNumber)
        ) {
          setMessages(prev => [...prev, {
            id: message.id,
            fromNumber: message.from,
            toNumber: message.to,
            body: message.body,
            timestamp: new Date(message.timestamp * 1000),
            isFromMe: message.fromMe
          }])
        }
      })

      return () => {
        socket.disconnect()
      }
    })
  }, [sessionId, contactNumber, socketPort])

  const fetchMessages = async () => {
    try {
      const response = await fetch(
        `/api/whatsapp/messages?sessionId=${sessionId}&contact=${contactNumber}`
      )
      const data = await response.json()
      setMessages(data.messages || [])
    } catch (error) {
      console.error('Erro ao buscar mensagens:', error)
    }
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || sending) return

    setSending(true)
    try {
      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          number: contactNumber,
          message: newMessage
        })
      })

      if (response.ok) {
        setNewMessage('')
        // A mensagem será adicionada via Socket.io
      } else {
        const error = await response.json()
        console.error('Erro ao enviar mensagem:', error)
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error)
    } finally {
      setSending(false)
    }
  }

  return (
    <Card className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
            <span className="text-sm font-medium">
              {contactName?.charAt(0) || contactNumber.charAt(0)}
            </span>
          </div>
          <div>
            <h3 className="font-semibold">{contactName || formatPhoneNumber(contactNumber)}</h3>
            <p className="text-xs text-muted-foreground">Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex",
              message.isFromMe ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[70%] rounded-lg px-3 py-2",
                message.isFromMe
                  ? "bg-green-500 text-white"
                  : "bg-gray-100 text-gray-900"
              )}
            >
              <p className="text-sm">{message.body}</p>
              <p className={cn(
                "text-xs mt-1",
                message.isFromMe ? "text-green-100" : "text-gray-500"
              )}>
                {formatTime(message.timestamp)}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="border-t p-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-gray-500"
          >
            <Paperclip className="h-5 w-5" />
          </Button>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Digite uma mensagem..."
            className="flex-1 px-3 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
            disabled={sending}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-gray-500"
          >
            <Smile className="h-5 w-5" />
          </Button>
          <Button
            type="submit"
            size="icon"
            className="bg-green-500 hover:bg-green-600"
            disabled={sending || !newMessage.trim()}
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </form>
    </Card>
  )
}