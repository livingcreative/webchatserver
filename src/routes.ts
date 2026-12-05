import { Router, type Response } from 'express'
import type { ApiResult, LoginAttemptRequest, LoginRequest } from '../shared/protocol.ts'
import { chat, snapshotFor } from './chat.ts'
import { removeUser } from './ws.ts'

export const chatRoutes = Router()

const reply = (res: Response, status: number, body: ApiResult) => res.status(status).json(body)

chatRoutes.get('/', (_req, res) => {
  res.json(snapshotFor())
})

chatRoutes.post('/login/attempt', (req, res) => {
  const { id } = (req.body ?? {}) as Partial<LoginAttemptRequest>
  console.log('Login attempt:', id)

  if (id && chat.users[id] === undefined) {
    reply(res, 200, { result: 'Available' })
  } else {
    reply(res, 403, { result: 'Already logged in' })
  }
})

chatRoutes.post('/login', (req, res) => {
  const { id, firstName = '', lastName = '' } = (req.body ?? {}) as Partial<LoginRequest>
  console.log('Login:', req.body)

  if (!id || chat.users[id] !== undefined) {
    reply(res, 403, { result: 'Already logged in' })
    return
  }

  chat.users[id] = { firstName, lastName, lastMessage: '' }
  req.session.userId = id
  reply(res, 200, { result: 'Authenticated', chat: snapshotFor(id) })
})

chatRoutes.post('/logout', (req, res) => {
  const { userId } = req.session
  if (!userId) {
    reply(res, 403, { result: 'Unauthorized' })
    return
  }

  // The client may have closed its socket first, which already removed the user.
  if (chat.users[userId]) removeUser(userId)
  req.session.userId = undefined
  reply(res, 200, { result: 'Logged out' })
})
