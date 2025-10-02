export interface ChatMessage {
  id: string
  userId?: string
  userName: string
  text: string
  createdAt: number
}

interface ChatStoreState {
  messages: ChatMessage[]
  maxMessages: number
}

const chatStore: ChatStoreState = {
  messages: [],
  maxMessages: 500,
}

export function listMessages(limit = 100): ChatMessage[] {
  const slice = chatStore.messages.slice(-limit)
  return slice
}

export function postMessage(input: { userId?: string; userName: string; text: string }) {
  const { userId, userName, text } = input
  if (!text || !userName) return { ok: false }
  const msg: ChatMessage = {
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    userId,
    userName,
    text: text.slice(0, 500),
    createdAt: Date.now(),
  }
  chatStore.messages.push(msg)
  if (chatStore.messages.length > chatStore.maxMessages) {
    chatStore.messages = chatStore.messages.slice(-chatStore.maxMessages)
  }
  return { ok: true, message: msg }
}



