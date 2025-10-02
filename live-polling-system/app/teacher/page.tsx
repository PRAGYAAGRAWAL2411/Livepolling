"use client"

import { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Plus } from "lucide-react"
import { PollResults } from "@/components/poll-results"
import { usePoll } from "@/contexts/poll-context"
import { Card as BaseCard } from "@/components/ui/card"
import { socketService } from "@/lib/socket-service"

export default function TeacherPage() {
  const { state, dispatch } = usePoll()
  const router = useRouter()
  const [question, setQuestion] = useState("Which of the following are features offered by Intervue.io?")
  const [options, setOptions] = useState([
    { id: 1, text: "A) Expert-led technical interviews", isCorrect: false },
    { id: 2, text: "B) Structured and standardized evaluation for candidates", isCorrect: false },
    { id: 3, text: "C) Reduces time and effort in the hiring process", isCorrect: false },
    { id: 4, text: "D) All of the above", isCorrect: true },
  ])
  const [timeLimit, setTimeLimit] = useState(60)
  const [queued, setQueued] = useState<number>(0)
  const [addMode, setAddMode] = useState<"start" | "queue">("start")
  const [allAnswered, setAllAnswered] = useState<boolean>(false)
  const [queuePreview, setQueuePreview] = useState<Array<{ id: string; question: string; timeLimit: number }>>([])
  // Prevent bouncing back to the results view after asking a new question
  const [showResults, setShowResults] = useState<boolean>(true)

  const startNextNow = async () => {
    try {
      const res = await fetch("/api/poll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start_next" }),
      })
      const data = await res.json().catch(() => null)
      if (data?.poll) {
        dispatch({ type: "SYNC_POLL", payload: { poll: data.poll } })
        setShowResults(false)
      }
    } catch {}
  }

  useEffect(() => {
    let mounted = true
    
    // Connect to socket service for real-time updates
    const socket = socketService.connect()
    
    const tick = async () => {
      try {
        const res = await fetch("/api/poll", { cache: "no-store" })
        const data = await res.json()
        if (mounted) {
          setAllAnswered(!!data?.allAnswered)
          if (typeof data?.queueLength === "number") setQueued(data.queueLength)
          setQueuePreview(data?.queuePreview || [])
        }
      } catch {}
    }
    tick()
    const iv = setInterval(tick, 1000)
    return () => {
      mounted = false
      clearInterval(iv)
    }
  }, [])

  const canCreate = useMemo(() => {
    return !state.currentPoll || state.currentPoll.isCompleted
  }, [state.currentPoll])

  const addOption = () => {
    const newId = Math.max(...options.map((o) => o.id)) + 1
    setOptions([...options, { id: newId, text: "", isCorrect: false }])
  }

  const updateOption = (id: number, text: string) => {
    setOptions(options.map((opt) => (opt.id === id ? { ...opt, text } : opt)))
  }

  const setCorrectAnswer = (id: number) => {
    setOptions(options.map((opt) => ({ ...opt, isCorrect: opt.id === id })))
  }

  const removeOption = (id: number) => {
    if (options.length > 2) {
      setOptions(options.filter((opt) => opt.id !== id))
    }
  }

  const startPoll = async () => {
    if (!question.trim() || options.some((opt) => !opt.text.trim())) return
    
    // Connect to socket service if not already connected
    const socket = socketService.connect()
    
    // Create poll using the external backend
    const pollData = {
      question,
      options: options.map(opt => ({ text: opt.text })),
      duration: timeLimit
    }
    
    socketService.createPoll(pollData)
    
    // Reset the composer for the next question entry
    setQuestion("")
    setOptions([
      { id: 1, text: "", isCorrect: true },
      { id: 2, text: "", isCorrect: false },
    ])
    setTimeLimit(60)
  }

  const endPoll = async () => {
    await fetch("/api/poll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "end" }) })
    try { window.localStorage.removeItem("currentPoll") } catch {}
    try { const bc = new BroadcastChannel("poll_channel"); bc.postMessage({ type: "poll:end", poll: null }); bc.close() } catch {}
  }

  const handleAskNewQuestion = async () => {
    try {
      console.log("Ask new question clicked")
      // Reset teacher dashboard to create a fresh question
      dispatch({ type: "RESET_POLL" })
      setShowResults(false)
      setQuestion("")
      setOptions([
        { id: 1, text: "", isCorrect: true },
        { id: 2, text: "", isCorrect: false },
      ])
      setTimeLimit(60)
      setAddMode("start")
      // Navigate to teacher dashboard
      router.push("/teacher")
    } catch (error) {
      console.error("Error in handleAskNewQuestion:", error)
    }
  }

  if (showResults && state.currentPoll && state.currentPoll.isCompleted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-between p-4 max-w-4xl mx-auto">
          <Badge variant="secondary" className="bg-primary text-primary-foreground px-4 py-2">
            ✨ Intervue Poll
          </Badge>
          <Button variant="outline" className="text-primary border-primary hover:bg-primary/5 bg-transparent" onClick={() => router.push("/analysis")}>
            View Analysis Board
          </Button>
        </div>
        {state.currentPoll && (
          <PollResults
            question={state.currentPoll.question}
            options={state.currentPoll.options as any}
            totalVotes={state.currentPoll.totalVotes}
            onAskNewQuestion={handleAskNewQuestion}
            showCorrectAnswer={true}
          />
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Badge variant="secondary" className="bg-primary text-primary-foreground px-4 py-2">
            ✨ Intervue Poll
          </Badge>
        {queued > 0 && (
          <span className="text-sm text-muted-foreground">Queued: {queued}</span>
        )}
        </div>

        {/* Main Content */}
        <div className="space-y-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Let's Get Started</h1>
            <p className="text-muted-foreground text-lg">
              You'll have the ability to create and manage polls, ask questions, and monitor your students' responses in
              real-time.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Question Input */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-foreground">Enter your question</h2>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">{timeLimit} seconds</span>
                  <Button variant="ghost" size="sm" className="text-primary">
                    ▼
                  </Button>
                </div>
              </div>

              <Card>
                <CardContent className="p-4">
                  <Textarea
                    placeholder="Enter your question here..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    className="min-h-32 resize-none border-0 p-0 text-base focus-visible:ring-0"
                  />
                  <div className="flex justify-end mt-2">
                    <span className="text-xs text-muted-foreground">{question.length}/100</span>
                  </div>
                </CardContent>
              </Card>

              {/* Edit Options */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Edit Options</h3>

                {options.map((option, index) => (
                  <Card key={option.id} className="border-border">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                          {index + 1}
                        </div>
                        <Input
                          value={option.text}
                          onChange={(e) => updateOption(option.id, e.target.value)}
                          className="flex-1 border-0 p-0 focus-visible:ring-0"
                          placeholder={`Option ${index + 1}`}
                        />
                        {options.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeOption(option.id)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Button
                  variant="outline"
                  onClick={addOption}
                  className="w-full border-dashed border-primary text-primary hover:bg-primary/5 bg-transparent"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add More option
                </Button>
              </div>
            </div>

            {/* Correct Answer Selection */}
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-foreground">Is it Correct?</h3>

              <RadioGroup
                value={options.find((opt) => opt.isCorrect)?.id.toString()}
                onValueChange={(value) => setCorrectAnswer(Number.parseInt(value))}
                className="space-y-4"
              >
                {options.map((option, index) => (
                  <div key={option.id} className="flex items-center space-x-3">
                    <RadioGroupItem
                      value={option.id.toString()}
                      id={`correct-${option.id}`}
                      className="border-primary data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                    <Label htmlFor={`correct-${option.id}`} className="text-base">
                      Yes
                    </Label>
                    <RadioGroupItem value="" id={`incorrect-${option.id}`} className="ml-8" disabled />
                    <Label htmlFor={`incorrect-${option.id}`} className="text-base text-muted-foreground">
                      No
                    </Label>
                  </div>
                ))}
              </RadioGroup>

              {/* Start Poll Button */}
              <div className="pt-8">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={startPoll}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-lg font-medium rounded-lg"
                    disabled={
                      !question.trim() ||
                      options.some((opt) => !opt.text.trim())
                    }
                  >
                    {addMode === "queue" ? "Queue Question" : "Start Poll"}
                  </Button>
                  {state.currentPoll?.isActive && (
                    <Button
                      variant="outline"
                      onClick={endPoll}
                      className="w-full"
                    >
                      End Now
                    </Button>
                  )}
                </div>
                {state.currentPoll?.isActive && (
                  <div className="pt-2">
                    <Button
                      onClick={endPoll}
                      disabled={false}
                      className="w-full"
                    >
                      Submit Results
                    </Button>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-2">
                  <Button variant={addMode === "start" ? "default" : "outline"} onClick={() => setAddMode("start")}>Start now</Button>
                  <Button variant={addMode === "queue" ? "default" : "outline"} onClick={() => setAddMode("queue")}>Add to queue</Button>
                  {!state.currentPoll?.isActive && queuePreview.length > 0 && (
                    <Button variant="outline" onClick={startNextNow}>Start next from queue</Button>
                  )}
                </div>
              </div>
              {/* Queue Preview */}
              {queuePreview.length > 0 && (
                <BaseCard className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-foreground">Upcoming Questions</h4>
                    <span className="text-sm text-muted-foreground">{queuePreview.length}</span>
                  </div>
                  <div className="space-y-2 max-h-40 overflow-auto">
                    {queuePreview.map((q, idx) => (
                      <div key={q.id} className="text-sm text-muted-foreground truncate">{idx + 1}. {q.question}</div>
                    ))}
                  </div>
                </BaseCard>
              )}

              {/* Live Results Panel - Show during active poll */}
              {state.currentPoll && state.currentPoll.isActive && (
                <LiveResultsPanel currentPoll={state.currentPoll} />
              )}
              
              {/* Participants Panel */}
              <ParticipantsPanel />
              {/* Analysis Section */}
              <AnalysisPanel />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ParticipantsPanel() {
  const [participants, setParticipants] = useState<{ id: string; name: string; kicked?: boolean }[]>([])

  useEffect(() => {
    let mounted = true
    const tick = async () => {
      const res = await fetch("/api/participants", { cache: "no-store" })
      const data = await res.json()
      if (mounted) setParticipants(data?.participants || [])
    }
    tick()
    const iv = setInterval(tick, 2000)
    return () => {
      mounted = false
      clearInterval(iv)
    }
  }, [])

  const kick = async (name: string) => {
    await fetch("/api/participants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "kick", name }),
    })
    const res = await fetch("/api/participants", { cache: "no-store" })
    const data = await res.json()
    setParticipants(data?.participants || [])
  }

  return (
    <BaseCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-foreground">Participants</h4>
        <span className="text-sm text-muted-foreground">{participants.length}</span>
      </div>
      <div className="space-y-2 max-h-64 overflow-auto">
        {participants.map((p) => (
          <div key={p.id} className="flex items-center justify-between">
            <span className={`text-sm ${p.kicked ? "line-through text-muted-foreground" : "text-foreground"}`}>{p.name}</span>
            <Button variant="link" className="p-0 h-auto" onClick={() => kick(p.name)} disabled={!!p.kicked}>Kick out</Button>
          </div>
        ))}
        {participants.length === 0 && <div className="text-sm text-muted-foreground">No participants yet.</div>}
      </div>
    </BaseCard>
  )
}

function AnalysisPanel() {
  const [polls, setPolls] = useState<any[]>([])

  useEffect(() => {
    let mounted = true
    const load = async () => {
      const res = await fetch("/api/history", { cache: "no-store" })
      const data = await res.json()
      if (mounted) setPolls(data?.polls || [])
    }
    load()
  }, [])

  const totalPolls = polls.length
  const totalVotes = polls.reduce((sum, p) => sum + (p.totalVotes || 0), 0)
  const accuracy = (() => {
    let correct = 0
    polls.forEach((p) => p.options.forEach((o: any) => { if (o.isCorrect) correct += o.votes || 0 }))
    return totalVotes > 0 ? Math.round((correct / totalVotes) * 100) : 0
  })()

  return (
    <BaseCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-foreground">Analysis</h4>
        <Button variant="link" className="p-0 h-auto" onClick={() => (window.location.href = "/analysis")}>Open full board</Button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <div className="text-xs text-muted-foreground">Total Polls</div>
          <div className="text-xl font-bold text-foreground">{totalPolls}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Total Votes</div>
          <div className="text-xl font-bold text-foreground">{totalVotes}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Accuracy</div>
          <div className="text-xl font-bold text-foreground">{accuracy}%</div>
        </div>
      </div>
    </BaseCard>
  )
}

function LiveResultsPanel({ currentPoll }: { currentPoll: any }) {
  return (
    <BaseCard className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-foreground">Live Results</h4>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Total Votes: {currentPoll.totalVotes}</span>
          <div className={`w-2 h-2 rounded-full ${currentPoll.isActive ? 'bg-green-500' : 'bg-gray-400'}`}></div>
        </div>
      </div>
      
      <div className="space-y-3">
        <div className="text-sm font-medium text-foreground mb-2">{currentPoll.question}</div>
        
        {currentPoll.options.map((option: any, index: number) => (
          <div key={option.id} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-foreground">{option.text}</span>
              <span className="text-muted-foreground">
                {option.votes || 0} votes ({option.percentage || 0}%)
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300" 
                style={{ width: `${option.percentage || 0}%` }}
              ></div>
            </div>
          </div>
        ))}
        
        {currentPoll.timeRemaining > 0 && (
          <div className="mt-4 p-2 bg-muted/50 rounded-lg">
            <div className="text-sm text-muted-foreground">Time remaining: {currentPoll.timeRemaining}s</div>
          </div>
        )}
      </div>
    </BaseCard>
  )
}
