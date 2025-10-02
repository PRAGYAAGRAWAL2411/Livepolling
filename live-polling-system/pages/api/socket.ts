import type { NextApiRequest, NextApiResponse } from "next"
import { Server as IOServer } from "socket.io"
import { getState } from "@/lib/server/poll-store"

export const config = {
  api: {
    bodyParser: false,
  },
}

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Reuse existing server if already initialized
  const anyRes = res as any
  if (!anyRes.socket) return res.end()
  const server = anyRes.socket.server as any
  if (server.io) {
    return res.end()
  }
  const io = new IOServer(server, {
    path: "/api/socket_io",
    cors: { origin: true, credentials: true },
  })
  server.io = io
  ;(global as any).io = io

  io.on("connection", (socket) => {
    try {
      const { currentPoll } = getState()
      // Send current poll immediately so new clients sync without waiting
      socket.emit("poll:update", { poll: currentPoll })
    } catch {}
    socket.on("disconnect", () => {})
  })

  res.end()
}


