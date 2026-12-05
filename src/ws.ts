import type { Server } from 'node:http'
import { WebSocket, WebSocketServer } from 'ws'
import { transferId, type ClientMessage, type ServerMessage } from '../shared/protocol.ts'
import { author, chat } from './chat.ts'

let wss: WebSocketServer | null = null

/** Which user each logged-in socket belongs to. */
const socketUsers = new Map<WebSocket, string>()

/** Open file transfers by transfer id (receiver + attachment): who asked for it and who owns it. */
const transfers = new Map<string, { receiver: WebSocket; sender: WebSocket }>()

function send(socket: WebSocket, message: ServerMessage) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message))
  }
}

function broadcast(message: ServerMessage, except?: WebSocket) {
  for (const client of wss?.clients ?? []) {
    if (client !== except) send(client, message)
  }
}

/** Ends every transfer `socket` takes part in and tells the other side why. */
function failTransfers(socket: WebSocket, reason: string) {
  for (const [uid, transfer] of transfers) {
    if (transfer.sender === socket || transfer.receiver === socket) {
      transfers.delete(uid)
      send(transfer.sender === socket ? transfer.receiver : transfer.sender, { type: 'webrtc-failed', uid, reason })
    }
  }
}

/** Logs `userId` out everywhere: frees the nickname, closes their sockets, tells everyone. */
export function removeUser(userId: string) {
  delete chat.users[userId]

  for (const [socket, id] of socketUsers) {
    if (id === userId) {
      socketUsers.delete(socket) // so its close handler doesn't announce the user again
      failTransfers(socket, 'The other side left')
      socket.close()
    }
  }

  broadcast({ type: 'left', id: userId })
}

export function attachWebSocketServer(server: Server) {
  wss = new WebSocketServer({ server, path: '/ws' })

  wss.on('connection', socket => {
    console.log('WS connection')

    socket.on('close', () => {
      failTransfers(socket, 'The other side disconnected')

      const userId = socketUsers.get(socket)
      socketUsers.delete(socket)

      // A closed tab means the user is gone, unless they still have another tab open.
      if (userId && ![...socketUsers.values()].includes(userId)) {
        removeUser(userId)
      }
    })

    socket.on('message', raw => {
      let message: ClientMessage
      try {
        message = JSON.parse(raw.toString())
      } catch {
        console.log('WS invalid JSON')
        return
      }
      console.log('WS received:', message)

      const userId = socketUsers.get(socket)

      if (message.type === 'login') {
        if (userId) return
        const user = chat.users[message.id]
        if (!user) {
          console.log('WS login from unknown user', message.id)
          return
        }

        socketUsers.set(socket, message.id)
        send(socket, { type: 'accepted', data: message.id })
        broadcast({ type: 'joined', id: message.id, firstName: user.firstName, lastName: user.lastName }, socket)
        return
      }

      if (!userId) {
        console.log('WS message from a socket that has not logged in')
        return
      }

      switch (message.type) {
        case 'message': {
          const parsed = new Date(message.time)
          const time = (isNaN(parsed.getTime()) ? new Date() : parsed).toISOString()
          const attachments = message.attachments ?? []

          chat.messages.push({ user: author(userId), time, message: message.message, attachments })
          chat.users[userId].lastMessage = message.message

          broadcast({ type: 'message', id: userId, time, message: message.message, attachments })
          break
        }

        case 'webrtc-start': {
          console.log('WebRTC start:', message.uid)

          const owner = [...socketUsers].find(([, id]) => id === message.user)?.[0]
          const validId = message.uid === transferId(userId, message.attachment)
          if (!owner || !validId) {
            send(socket, { type: 'webrtc-accept', uid: message.uid, result: 'rejected' })
            break
          }

          transfers.set(message.uid, { receiver: socket, sender: owner })
          send(socket, { type: 'webrtc-accept', uid: message.uid, result: 'accepted' })
          send(owner, { type: 'webrtc-request', uid: message.uid, attachment: message.attachment })
          break
        }

        case 'webrtc-done':
          if (transfers.get(message.uid)?.receiver === socket) {
            transfers.delete(message.uid)
          }
          break

        case 'webrtc-description':
        case 'webrtc-failed': {
          const transfer = transfers.get(message.uid)
          if (!transfer || (transfer.sender !== socket && transfer.receiver !== socket)) {
            console.log('Unknown WebRTC uid', message.uid)
            break
          }
          const other = transfer.sender === socket ? transfer.receiver : transfer.sender

          if (message.type === 'webrtc-failed') {
            transfers.delete(message.uid)
            send(other, { type: 'webrtc-failed', uid: message.uid, reason: message.reason })
          } else {
            send(other, { type: 'webrtc-description', uid: message.uid, desc: message.desc })
          }
          break
        }
      }
    })
  })

  return wss
}
