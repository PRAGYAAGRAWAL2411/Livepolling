"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

interface Option { id: number; text: string; votes: number; isCorrect?: boolean }
interface Poll { id: string; question: string; options: Option[]; totalVotes: number }

export default function AnalysisPage() {
  const [polls, setPolls] = useState<Poll[]>([])

  useEffect(() => {
    ;(async () => {
      const res = await fetch("/api/history", { cache: "no-store" })
      const data = await res.json()
      setPolls(data?.polls || [])
    })()
  }, [])

  const metrics = useMemo(() => {
    if (polls.length === 0) return null
    const totalPolls = polls.length
    const totalVotes = polls.reduce((sum, p) => sum + (p.totalVotes || 0), 0)
    const optionStats: Record<string, { text: string; votes: number; correct: boolean }> = {}
    polls.forEach((p) => {
      p.options.forEach((o) => {
        const key = `${o.text}`
        if (!optionStats[key]) optionStats[key] = { text: o.text, votes: 0, correct: !!o.isCorrect }
        optionStats[key].votes += o.votes || 0
        optionStats[key].correct = optionStats[key].correct || !!o.isCorrect
      })
    })
    const topOptions = Object.values(optionStats)
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 5)
    const accuracy = (() => {
      let correctVotes = 0
      polls.forEach((p) => {
        p.options.forEach((o) => {
          if (o.isCorrect) correctVotes += o.votes || 0
        })
      })
      return totalVotes > 0 ? Math.round((correctVotes / totalVotes) * 100) : 0
    })()
    // Per-question summaries
    const perQuestion = polls.map((p, idx) => ({
      idx: idx + 1,
      id: p.id,
      question: p.question,
      totalVotes: p.totalVotes,
      correctOption: p.options.find((o) => o.isCorrect)?.text || "",
      topChosen: [...p.options].sort((a, b) => (b.votes || 0) - (a.votes || 0))[0]?.text || "",
      options: p.options.map((o) => ({ text: o.text, votes: o.votes || 0, isCorrect: !!o.isCorrect })),
    }))
    return { totalPolls, totalVotes, topOptions, accuracy, perQuestion }
  }, [polls])

  return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center justify-between p-4 max-w-5xl mx-auto">
        <Badge variant="secondary" className="bg-primary text-primary-foreground px-4 py-2">
          ✨ Intervue Poll
        </Badge>
        <span className="text-sm text-muted-foreground">Analysis Board</span>
      </div>

      <div className="max-w-5xl mx-auto p-4 space-y-6">
        {!metrics && <div className="text-center text-muted-foreground">No data yet.</div>}
        {metrics && (
          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-muted-foreground">Total Polls</div>
                <div className="text-3xl font-bold text-foreground">{metrics.totalPolls}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-muted-foreground">Total Votes</div>
                <div className="text-3xl font-bold text-foreground">{metrics.totalVotes}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-muted-foreground">Answer Accuracy</div>
                <div className="text-3xl font-bold text-foreground">{metrics.accuracy}%</div>
              </CardContent>
            </Card>
          </div>
        )}

        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4">Top Answers by Votes</h2>
            <div className="space-y-2">
              {metrics?.topOptions?.map((o, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-foreground">{o.text}</span>
                  <span className="text-muted-foreground">{o.votes} votes{o.correct ? " • correct" : ""}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Per-question breakdown */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Per-question summary</h2>
            {metrics?.perQuestion?.map((q) => (
              <div key={q.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-foreground font-medium">Q{q.idx}: {q.question}</div>
                  <div className="text-sm text-muted-foreground">Total votes: {q.totalVotes}</div>
                </div>
                <div className="text-sm text-muted-foreground">Correct answer: <span className="text-foreground">{q.correctOption || "—"}</span></div>
                <div className="text-sm text-muted-foreground">Most chosen: <span className="text-foreground">{q.topChosen || "—"}</span></div>
                <div className="space-y-1 pt-1">
                  {q.options.map((o, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-foreground">{i + 1}. {o.text}</span>
                      <span className="text-muted-foreground">{o.votes} votes{o.isCorrect ? " • correct" : ""}</span>
                    </div>
                  ))}
                </div>
                <Separator className="my-2" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}




