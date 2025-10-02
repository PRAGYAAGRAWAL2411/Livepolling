"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface PollOption {
  id: number
  text: string
  votes: number
  percentage: number
  isCorrect?: boolean
}

interface PollResultsProps {
  question: string
  options: PollOption[]
  totalVotes: number
  onAskNewQuestion?: () => void
  showCorrectAnswer?: boolean
}

export function PollResults({
  question,
  options,
  totalVotes,
  onAskNewQuestion,
  showCorrectAnswer = false,
}: PollResultsProps) {
  // Determine ranking to style bars by relative length
  const percentages = options.map((o) => o.percentage)
  const sorted = [...percentages].sort((a, b) => b - a)
  const getRankColor = (pct: number) => {
    const max = sorted[0]
    const second = sorted[1]
    if (pct === max) return "#5767D0" // deep purple for the longest bar
    if (pct === second) return "#7765DA" // light purple for second longest
    return "#F2F2F2" // light gray for the rest
  }
  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground mb-2">Question</h1>
      </div>

      <Card className="bg-primary/10 border-primary/20">
        <CardContent className="p-6">
          <h2 className="text-xl font-semibold mb-6 rounded-lg px-4 py-3" style={{ backgroundColor: "#373737", color: "#F2F2F2" }}>
            {question}
          </h2>

          <div className="space-y-4">
            {options.map((option, index) => (
              <div key={option.id} className="relative w-full">
                {/* Row container */}
                <div className="relative h-12 w-full rounded-lg border border-primary/40 bg-transparent overflow-hidden">
                  {/* Filled bar */}
                  <div
                    className={`h-full rounded-lg transition-[width] duration-300 ease-out`}
                    style={{ width: `${option.percentage}%`, backgroundColor: showCorrectAnswer && option.isCorrect ? "#7765DA" : getRankColor(option.percentage) }}
                  />

                  {/* Number badge */}
                  <div
                    className={`absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium text-white shadow-sm`}
                    style={{ backgroundColor: showCorrectAnswer && option.isCorrect ? "#7765DA" : getRankColor(option.percentage) }}
                  >
                    {index + 1}
                  </div>

                  {/* Option text */}
                  <div className="absolute inset-y-0 left-14 right-24 flex items-center">
                    <span className="font-medium truncate text-white">{option.text}</span>
                  </div>

                  {/* Percentage pill */}
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="min-w-[48px] h-8 px-2 flex items-center justify-center text-sm font-semibold text-white">
                      {option.percentage}%
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 text-center text-sm text-muted-foreground">Total votes: {totalVotes}</div>
        </CardContent>
      </Card>

      {onAskNewQuestion && (
        <div className="text-center">
          <Button
            onClick={onAskNewQuestion}
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg font-medium rounded-full"
          >
            + Ask a new question
          </Button>
        </div>
      )}
    </div>
  )
}
