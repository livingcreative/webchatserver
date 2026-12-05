import type { ChatMessage, ChatSnapshot, MessageAuthor, UserInfo } from '../shared/protocol.ts'
import { seedMessages, seedUsers } from './seed.ts'

// In-memory chat state: one room, lost on restart.
export const chat = {
  title: 'New chat',
  users: seedUsers() as Record<string, UserInfo>,
  messages: [] as ChatMessage[]
}
chat.messages = seedMessages(chat.users)

export function author(id: string): MessageAuthor {
  const { firstName, lastName } = chat.users[id]
  return { id, firstName, lastName }
}

/** The chat as `userId` sees it: every user but themselves. */
export function snapshotFor(userId?: string): ChatSnapshot {
  const users = Object.fromEntries(
    Object.entries(chat.users).filter(([id]) => id !== userId)
  )
  return { title: chat.title, users, messages: chat.messages }
}
