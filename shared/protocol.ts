// Types shared by the server and the client: REST payloads and WebSocket messages.
// Dates travel over JSON as ISO strings.

export const ATT_IMAGE = 0
export const ATT_FILE = 1
export type AttachmentType = typeof ATT_IMAGE | typeof ATT_FILE

export interface Attachment {
  id: string
  type: AttachmentType
  name: string
  size: number
}

export interface UserInfo {
  firstName: string
  lastName: string
  lastMessage: string
}

export interface MessageAuthor {
  id: string
  firstName: string
  lastName: string
}

export interface ChatMessage {
  user: MessageAuthor
  time: string
  message: string
  attachments: Attachment[]
}

// ---- REST: /chat ----

export interface LoginRequest {
  id: string
  firstName: string
  lastName: string
}

export interface LoginAttemptRequest {
  id: string
}

export interface ChatSnapshot {
  title: string
  users: Record<string, UserInfo>
  messages: ChatMessage[]
}

export type ApiResult =
  | { result: 'Available' }
  | { result: 'Authenticated'; chat: ChatSnapshot }
  | { result: 'Logged out' }
  | { result: 'Already logged in' }
  | { result: 'Unauthorized' }

// ---- WebSocket: /ws ----
//
// In the webrtc-* messages `uid` is the transfer id, not the attachment id, so several people can
// download the same attachment at once. The receiver makes it with `transferId()`.

/** Id of one download: who receives it and which attachment. */
export function transferId(receiverId: string, attachmentId: string) {
  return `${receiverId}:${attachmentId}`
}

/** Messages the client sends to the server. */
export type ClientMessage =
  | { type: 'login'; id: string }
  | { type: 'message'; message: string; time: string; attachments: Attachment[] }
  /** Receiver asks user `user` to send `attachment`, as transfer `uid`. */
  | { type: 'webrtc-start'; uid: string; user: string; attachment: string }
  | { type: 'webrtc-description'; uid: string; desc: RTCSessionDescriptionInit }
  /** Either side gives up on transfer `uid` (e.g. the owner no longer has the file). */
  | { type: 'webrtc-failed'; uid: string; reason: string }
  /** Receiver got the whole file; the server can forget transfer `uid`. */
  | { type: 'webrtc-done'; uid: string }

/** Messages the server sends to clients. */
export type ServerMessage =
  | { type: 'accepted'; data: string }
  | { type: 'joined'; id: string; firstName: string; lastName: string }
  | { type: 'left'; id: string }
  | { type: 'message'; id: string; time: string; message: string; attachments: Attachment[] }
  | { type: 'webrtc-accept'; uid: string; result: 'accepted' | 'rejected' }
  /** Tells the owner that someone wants `attachment`, as transfer `uid`. */
  | { type: 'webrtc-request'; uid: string; attachment: string }
  | { type: 'webrtc-description'; uid: string; desc: RTCSessionDescriptionInit }
  /** The other side gave up on transfer `uid`, or disconnected. */
  | { type: 'webrtc-failed'; uid: string; reason: string }

// Minimal copy of the DOM type so the server compiles without the DOM lib.
export interface RTCSessionDescriptionInit {
  type: 'answer' | 'offer' | 'pranswer' | 'rollback'
  sdp?: string
}
