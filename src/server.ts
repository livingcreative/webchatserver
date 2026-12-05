import { createServer } from 'node:http'
import { join } from 'node:path'
import express, { type ErrorRequestHandler } from 'express'
import session from 'express-session'
import morgan from 'morgan'
import { chatRoutes } from './routes.ts'
import { attachWebSocketServer } from './ws.ts'

const port = Number(process.env.PORT ?? 3000)
const production = process.env.NODE_ENV === 'production'

const sessionSecret = process.env.SESSION_SECRET
if (production && !sessionSecret) {
  throw new Error('SESSION_SECRET must be set in production')
}

const app = express()

if (production) {
  app.set('trust proxy', 1)
}

app.use(morgan('dev'))
app.use(express.json())
app.use(express.static(join(import.meta.dirname, '../public')))
app.use(session({
  secret: sessionSecret ?? 'dev-only-secret',
  resave: false,
  saveUninitialized: false
}))

app.use('/chat', chatRoutes)

app.use((_req, res) => {
  res.status(404).json({ error: 'Not Found' })
})

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err)
  res.status(err.status ?? 500).json({ error: production ? 'Server error' : String(err.message ?? err) })
}
app.use(errorHandler)

const server = createServer(app)
attachWebSocketServer(server)

server.listen(port, () => {
  console.log(`WebRTC chat server on http://localhost:${port}`)
})
