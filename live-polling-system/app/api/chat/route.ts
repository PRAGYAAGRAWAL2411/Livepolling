import { NextResponse } from "next/server"
import { listMessages, postMessage } from "@/lib/server/chat-store"

export async function GET() {
  return NextResponse.json({ messages: listMessages(200) })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const action = body?.action as string
  if (action === "send") {
    const { userId, userName, text } = body
    const res = postMessage({ userId, userName, text })
    return NextResponse.json(res)
  }
  return NextResponse.json({ ok: false, error: "unknown_action" }, { status: 400 })
}



