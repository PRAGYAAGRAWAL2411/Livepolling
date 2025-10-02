import { NextResponse } from "next/server"
import { castVote, createOrQueuePoll, endCurrentPoll, getState, startNextPoll, resetTimer, clearQueue, hasVoted } from "@/lib/server/poll-store"

export async function GET() {
  return NextResponse.json(getState())
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const action = body?.action as string
  if (action === "create_or_queue" || action === "queue_only") {
    const { question, options, timeLimit } = body
    if (!question || !Array.isArray(options) || !timeLimit) {
      return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 })
    }
    const result = createOrQueuePoll({ question, options, timeLimit }, action === "queue_only")
    return NextResponse.json({ ok: true, ...result })
  }
  if (action === "end") {
    const result = endCurrentPoll()
    return NextResponse.json(result)
  }
  if (action === "start_next") {
    const result = startNextPoll()
    return NextResponse.json(result)
  }
  if (action === "clear_queue") {
    const result = clearQueue()
    return NextResponse.json(result)
  }
  if (action === "reset_timer") {
    const { seconds } = body
    const result = resetTimer(Number(seconds) || 60)
    return NextResponse.json(result)
  }
  if (action === "vote") {
    const { optionId, name, participantId } = body
    if (!optionId || !name) return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 })
    const result = castVote({ optionId, name, participantId })
    return NextResponse.json(result)
  }
  if (action === "voted_status") {
    const { name, participantId } = body
    const voterKey = participantId || name
    return NextResponse.json({ voted: hasVoted(voterKey) })
  }
  return NextResponse.json({ ok: false, error: "unknown_action" }, { status: 400 })
}


