import { NextResponse } from "next/server"
import { getHistory } from "@/lib/server/poll-store"

export async function GET() {
  return NextResponse.json({ polls: getHistory() })
}




