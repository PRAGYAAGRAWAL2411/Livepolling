import { NextResponse } from "next/server"
import { kickParticipant, listParticipants, registerParticipant } from "@/lib/server/poll-store"

export async function GET() {
  return NextResponse.json({ participants: listParticipants() })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const action = body?.action as string
  if (action === "register") {
    const name = body?.name as string
    const res = registerParticipant(name)
    return NextResponse.json(res)
  }
  if (action === "kick") {
    const name = body?.name as string
    const res = kickParticipant(name)
    return NextResponse.json(res)
  }
  return NextResponse.json({ ok: false, error: "unknown_action" }, { status: 400 })
}




