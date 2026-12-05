// Mock users and messages, so the chat isn't empty when you first open it.
import { ATT_IMAGE, type ChatMessage, type UserInfo } from '../shared/protocol.ts'

export function seedUsers(): Record<string, UserInfo> {
  return {
    someguy: { firstName: 'Some', lastName: 'Guy', lastMessage: "Don't shoot me, I want to live!" },
    freeman: { firstName: 'Gordon', lastName: 'Freeman', lastMessage: '...' },
    guy: { firstName: 'Doom', lastName: 'Guy', lastMessage: 'Where are demons?' },
    jesse: { firstName: 'Jesse', lastName: 'Pinkman', lastMessage: 'Bitch!' },
    rick: { firstName: 'Rick', lastName: 'Grimes', lastMessage: 'How many people did you kill?' },
    neo: { firstName: 'Thomas', lastName: 'Anderson', lastMessage: 'I followed the white rabbit' },
    jones: { firstName: 'Jessica', lastName: 'Jones', lastMessage: 'Got some booze?' }
  }
}

export function seedMessages(users: Record<string, UserInfo>): ChatMessage[] {
  const time = (hours: number, minutes: number) => {
    const date = new Date()
    date.setHours(hours, minutes)
    return date.toISOString()
  }

  const msg = (id: string, at: string, message: string, attachments: ChatMessage['attachments'] = []): ChatMessage => ({
    user: { id, firstName: users[id].firstName, lastName: users[id].lastName },
    time: at,
    message,
    attachments
  })

  return [
    msg('freeman', time(13, 25), '...'),
    msg('guy', time(13, 32), 'Give me a gun!'),
    msg('guy', time(13, 33), 'I need to shoot some demons now! I need to shoot some demons now! I need to shoot some demons now! I need to shoot some demons now!'),
    msg('guy', time(13, 34), 'Where are demons?'),
    msg('someguy', time(13, 36), "I'm not a demon!"),
    msg('someguy', time(13, 37), 'Very very very very very very very long long long long looooooooooooooooooooooooong message. Was not long enough though'),
    msg('someguy', time(13, 38), "Don't shoot me, I want to live!"),
    msg('jesse', time(13, 39), "I'm not a demon too\nDon't even try to shoot me!"),
    msg('jesse', time(13, 42), 'Bitch!'),
    msg('rick', time(13, 44), 'Hey, Doom Guy'),
    msg('rick', time(13, 45), 'How many people did you kill?'),
    msg('neo', time(13, 51), 'I followed the white rabbit'),
    msg('jones', time(13, 58), 'Got some booze?', [
      { id: '0', type: ATT_IMAGE, name: 'booze.jpg', size: 10056 },
      { id: '1', type: ATT_IMAGE, name: 'morebooze.jpg', size: 78543 }
    ])
  ]
}
