# webchatserver

WebRTC chat server: REST login API, WebSocket signaling, and the built client in `public/`.
The client's source is in [webchat](../webchat).

Written in TypeScript and run directly by Node (type stripping), so there is no build step.

```sh
npm install
npm run dev        # restarts on change
npm start
npm run typecheck
```

Requires Node 22.18 or newer.

Environment: `PORT` (default 3000), `NODE_ENV=production`, `SESSION_SECRET` (required in production).

`shared/protocol.ts` holds the REST and WebSocket message types shared with the client.

## Demo limitations

This is a demo of WebRTC file transfer on one local network, not a production app. Known gaps,
kept on purpose to keep the code small:

- **Everything is in memory.** Users, messages and open transfers are lost on restart, and the
  message history grows without limit while the server runs.
- **No real authentication.** Anyone can pick any free nickname. The WebSocket `login` message
  is trusted as sent: it isn't checked against the session cookie, so a socket can claim any
  logged-in user.
- **No runtime validation of WebSocket messages.** They are typed in TypeScript but not checked
  at runtime, so a malformed message from a custom client can misbehave.
- **A user who logs in over REST but never opens the WebSocket** keeps the nickname until the
  server restarts.
- **Mock data:** the seed users are never online, so their sample attachments always show
  "not available".
- **No graceful shutdown:** stopping the server drops open sockets without notice.
- **Plain HTTP/WS only.** Put it behind an HTTPS proxy if you need `https://`/`wss://`; the
  client switches to `wss://` automatically on an HTTPS page.
