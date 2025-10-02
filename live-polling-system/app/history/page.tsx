"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"

interface PollOption {
  id: number
  text: string
  votes?: number
  percentage?: number
  isCorrect?: boolean
}

interface PollItem {
  id: string
  question: string
  options: PollOption[]
  totalVotes: number
}

export default function HistoryPage() {
  const [polls, setPolls] = useState<PollItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const res = await fetch("/api/history", { cache: "no-store" })
        const data = await res.json()
        if (mounted) setPolls(data?.polls || [])
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto p-6 space-y-8">
        <h1 className="text-3xl font-bold text-foreground">View Poll History</h1>

        {loading && <div className="text-muted-foreground">Loading…</div>}

        {!loading && polls.length === 0 && (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">No polls yet.</CardContent>
          </Card>
        )}

        <div className="space-y-6">
          {[...polls].reverse().map((poll, index) => {
            const top = Math.max(...poll.options.map((o) => o.percentage || 0))
            return (
              <Card key={poll.id} className="border-border rounded-lg">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-muted-foreground">Question {index + 1}</h2>
                    <span className="text-sm text-muted-foreground">Total votes: {poll.totalVotes}</span>
                  </div>
                  <div className="text-lg font-bold text-foreground">{poll.question}</div>

                  <div className="space-y-3">
                    {poll.options.map((opt, idx) => {
                      const pct = opt.percentage || 0
                      const isTop = pct === top && top > 0
                      return (
                        <div key={opt.id} className="relative">
                          <div className="relative h-10 rounded-md bg-white border border-muted/50 overflow-hidden">
                            <div
                              className={`${isTop ? "bg-purple-700" : "bg-white border border-gray-200"} h-full transition-[width] duration-300 ease-out`}
                              style={{ width: `${pct}%` }}
                            />
                            <div className={`absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium ${isTop ? "text-white" : "text-foreground"}`}>
                              {idx + 1}. <span className={isTop ? "text-white" : "text-foreground"}>{opt.text}</span>
                            </div>
                            <div className={`absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold ${isTop ? "text-white" : "text-foreground"}`}>
                              {pct}%
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}


