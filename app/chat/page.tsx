"use client"

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ChatInterface } from '@/components/whatsapp/chat-interface'
import { ArrowLeft, Users, Search, MessageCircle } from 'lucide-react'
import { formatPhoneNumber, formatTime } from '@/lib/utils'

interface Contact {
  id: string
  number: string
  name: string | null
  profilePic: string | null
  isGroup: boolean
  lastMessage?: {
    body: string
    timestamp: string
    isFromMe: boolean
  }
}

export default function ChatPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const sessionId = searchParams.get('sessionId') || ''
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!sessionId) {
      router.push('/dashboard')
      return
    }
    fetchContacts()
  }, [sessionId])

  const fetchContacts = async (refresh = false) => {
    try {
      setLoading(true)
      const response = await fetch(
        `/api/whatsapp/contacts?sessionId=${sessionId}${refresh ? '&refresh=true' : ''}`
      )
      const data = await response.json()
      setContacts(data.contacts || [])
    } catch (error) {
      console.error('Erro ao buscar contatos:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredContacts = contacts.filter((contact) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      contact.name?.toLowerCase().includes(searchLower) ||
      contact.number.includes(searchTerm)
    )
  })

  return (
    <div className="h-screen flex">
      {/* Sidebar de Contatos */}
      <div className="w-96 border-r bg-white flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <Button
              onClick={() => router.push('/dashboard')}
              variant="ghost"
              size="sm"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <Button
              onClick={() => fetchContacts(true)}
              variant="outline"
              size="sm"
            >
              <Users className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Pesquisar contatos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-gray-500">Carregando contatos...</div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              {searchTerm ? 'Nenhum contato encontrado' : 'Nenhum contato disponível'}
            </div>
          ) : (
            filteredContacts.map((contact) => (
              <div
                key={contact.id}
                onClick={() => setSelectedContact(contact)}
                className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${
                  selectedContact?.id === contact.id ? 'bg-gray-100' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                    {contact.profilePic ? (
                      <img
                        src={contact.profilePic}
                        alt={contact.name || ''}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <span className="text-sm font-medium">
                        {contact.name?.charAt(0) || contact.number.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold truncate">
                        {contact.name || formatPhoneNumber(contact.number)}
                      </h3>
                      {contact.lastMessage && (
                        <span className="text-xs text-gray-500">
                          {formatTime(contact.lastMessage.timestamp)}
                        </span>
                      )}
                    </div>
                    {contact.lastMessage && (
                      <p className="text-sm text-gray-500 truncate">
                        {contact.lastMessage.isFromMe && 'Você: '}
                        {contact.lastMessage.body}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Área de Chat */}
      <div className="flex-1 bg-gray-50">
        {selectedContact ? (
          <ChatInterface
            sessionId={sessionId}
            contactNumber={selectedContact.number}
            contactName={selectedContact.name || undefined}
          />
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
                <MessageCircle className="h-10 w-10 text-gray-400" />
              </div>
              <h2 className="text-xl font-semibold text-gray-700 mb-2">
                Selecione um contato
              </h2>
              <p className="text-gray-500">
                Escolha um contato na lista para começar uma conversa
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}