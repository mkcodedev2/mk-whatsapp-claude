import { type ClassValue, clsx } from "clsx"

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatPhoneNumber(number: string): string {
  // Remove @c.us ou @g.us do número
  const cleaned = number.replace(/@[cg]\.us/g, '')

  // Formatar número brasileiro
  if (cleaned.startsWith('55')) {
    const match = cleaned.match(/^55(\d{2})(\d{5})(\d{4})$/)
    if (match) {
      return `+55 (${match[1]}) ${match[2]}-${match[3]}`
    }
  }

  return cleaned
}

export function formatTime(date: Date | string): string {
  const d = new Date(date)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) {
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  } else if (days === 1) {
    return 'Ontem'
  } else if (days < 7) {
    return d.toLocaleDateString('pt-BR', { weekday: 'long' })
  } else {
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }
}