"use client"

import { useEffect, useState } from "react"
import { PollResults } from "@/components/poll-results"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

interface PollOption { id: number; text: string; votes: number; percentage: number; isCorrect?: boolean }
interface Poll { id: string; question: string; options: PollOption[]; totalVotes: number }

export default function ResultsPage() {
  const router = useRouter()
  const [polls, setPolls] = useState<Poll[]>([])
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
      {/* Header */}
      <div className="flex items-center justify-between p-4 max-w-5xl mx-auto">
        <Badge variant="secondary" className="bg-primary text-primary-foreground px-4 py-2">
          ✨ Intervue Poll
        </Badge>
        <Button variant="outline" className="text-primary border-primary hover:bg-primary/5 bg-transparent" onClick={() => router.push("/teacher")}>
          Back to Teacher
        </Button>
      </div>

      <div className="max-w-5xl mx-auto p-4 space-y-6">
        {loading && <div className="text-muted-foreground">Loading…</div>}
        {!loading && polls.length === 0 && <div className="text-muted-foreground">No completed polls yet.</div>}

        {!loading && polls.map((p) => (
          <PollResults
            key={p.id}
            question={p.question}
            options={p.options as any}
            totalVotes={p.totalVotes}
            showCorrectAnswer={true}
          />
        ))}
      </div>
    </div>
  )
}
