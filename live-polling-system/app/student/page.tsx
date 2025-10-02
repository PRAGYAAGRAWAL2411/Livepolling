"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Clock, Users } from "lucide-react"
import { usePoll } from "@/contexts/poll-context"
import { socketService } from "@/lib/socket-service"

// removed hardcoded participants list

export default function StudentPage() {
  const { state, dispatch } = usePoll()
  const [studentName, setStudentName] = useState("")
  const [isNameSet, setIsNameSet] = useState(false)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  // removed chat/participants tabs

  const currentPoll = state.currentPoll

  // removed hardcoded participants list

  const [timeRemaining, setTimeRemaining] = useState(currentPoll?.timeRemaining || 0)
  const [queueLength, setQueueLength] = useState<number>(0)
  const [queuePreview, setQueuePreview] = useState<Array<{ id: string; question: string; timeLimit: number }>>([])
  const lastPollIdRef = useRef<string | null>(currentPoll?.id || null)

  useEffect(() => {
    if (currentPoll?.isActive && timeRemaining > 0) {
      const timer = setTimeout(() => setTimeRemaining(timeRemaining - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [timeRemaining, currentPoll?.isActive])

  useEffect(() => {
    setTimeRemaining(currentPoll?.timeRemaining || 0)
    if (state.userAnswer !== null) {
      setHasSubmitted(true)
    }
  }, [currentPoll?.timeRemaining, state.userAnswer])

  // When a new poll starts on the server, reset local submission state so the student can answer
  useEffect(() => {
    const newId = currentPoll?.id || null
    if (newId && lastPollIdRef.current !== newId) {
      lastPollIdRef.current = newId
      setSelectedAnswer(null)
      setHasSubmitted(false)
      setTimeRemaining(currentPoll?.timeRemaining || 0)
      // Rehydrate prior answer if present in localStorage (frontend-only persistence)
      try {
        const store = JSON.parse(window.localStorage.getItem("studentAnswers") || "{}")
        const key = newId + ":" + (state.userName || studentName || "")
        if (store && store[key] != null) {
          setSelectedAnswer(store[key])
          setHasSubmitted(true)
        }
      } catch {}
    }
  }, [currentPoll?.id, currentPoll?.timeRemaining])

  // Global sync happens in PollProvider; avoid double-sync here to prevent flicker/repeats
  // Force an immediate sync on mount so students see the question right away
  useEffect(() => {
    let cancelled = false
    const syncNow = async () => {
      try {
        const res = await fetch("/api/poll", { cache: "no-store" })
        const data = await res.json().catch(() => null)
        if (!cancelled && data?.currentPoll) {
          dispatch({ type: "SYNC_POLL", payload: { poll: data.currentPoll } })
          setTimeRemaining(data.currentPoll.timeRemaining || 0)
        }
      } catch {}
    }
    syncNow()
    return () => {
      cancelled = true
    }
  }, [dispatch])

  // Hydrate identity from session only if already in context
  useEffect(() => {
    try {
      const savedName = sessionStorage.getItem("participantName")
      if (state.userName && savedName) {
        setStudentName(savedName)
        setIsNameSet(true)
      } else {
        // If not joined in this session, force navigation to join page unless in preview mode
        if (typeof window !== "undefined" && window.location.pathname === "/student") {
          const params = new URLSearchParams(window.location.search)
          if (!params.get("preview")) {
            window.location.replace("/join")
          }
        }
        setIsNameSet(false)
      }
    } catch {
      setIsNameSet(!!state.userName)
    }
  }, [state.userName])

  const handleAnswerSelect = (optionId: number) => {
    if (!hasSubmitted && timeRemaining > 0) {
      setSelectedAnswer(optionId)
    }
  }

  const handleSubmitAnswer = () => {
    if (selectedAnswer !== null) {
      setHasSubmitted(true)
      dispatch({ type: "SUBMIT_ANSWER", payload: selectedAnswer })
      
      // Persist locally for frontend-only mode
      try {
        const existing = JSON.parse(window.localStorage.getItem("studentAnswers") || "{}")
        const key = (state.currentPoll?.id || "") + ":" + (state.userName || studentName || "")
        existing[key] = selectedAnswer
        window.localStorage.setItem("studentAnswers", JSON.stringify(existing))
      } catch {}
      
      // Connect to socket service and submit vote to external backend
      const socket = socketService.connect()
      const optionKey = String.fromCharCode(65 + (selectedAnswer - 1)) // Convert to A, B, C, D format (selectedAnswer is 1-based)
      const voterId = state.userName || studentName || `user_${Date.now()}`
      
      socketService.submitVote({
        optionKey,
        voterId
      })
      
      // Also send to internal API for fallback
      fetch("/api/poll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "vote", optionId: selectedAnswer, name: studentName, participantId: state.userName || undefined }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => null)
          if (data && data.ok === false && data.reason === "kicked") {
            window.location.href = "/kicked"
          }
        })
        .catch(() => {})
    }
  }

  // After joining, verify voted status for this participant id so we only mark completed for those who truly submitted
  useEffect(() => {
    if (!isNameSet) return
    const check = async () => {
      try {
        const res = await fetch("/api/poll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "voted_status", name: studentName, participantId: state.userName || undefined }),
        })
        const data = await res.json()
        if (data?.voted) setHasSubmitted(true)
      } catch {}
    }
    check()
  }, [isNameSet, state.userName, studentName])

  // Periodically check if kicked mid-session
  useEffect(() => {
    if (!isNameSet) return
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/participants", { cache: "no-store" })
        const data = await res.json()
        const me = (data?.participants || []).find((p: any) => p.name === studentName)
        if (me && me.kicked) {
          clearInterval(interval)
          window.location.href = "/kicked"
        }
      } catch {}
    }, 2000)
    return () => clearInterval(interval)
  }, [isNameSet, studentName])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // Poll participation screen (show question to everyone; require joining to vote)
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-foreground">{currentPoll ? "Question" : "No active poll"}</h1>
            <div className="flex items-center gap-2 text-destructive">
              <Clock className="w-4 h-4" />
              <span className="font-mono text-lg">{formatTime(timeRemaining)}</span>
            </div>
          </div>
          <Button variant="outline" className="text-primary border-primary hover:bg-primary/5 bg-transparent" onClick={() => (window.location.href = "/history")}>
            <Users className="w-4 h-4 mr-2" />
            View Poll history
          </Button>
        </div>

        {/* Join banner intentionally removed; use /join route for login */}

        <div className="grid gap-6">
          {/* Poll Question and Options */}
          <div className="space-y-6">
            <Card className="bg-muted/50">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold text-foreground mb-6">
                  {currentPoll?.question || (queueLength > 0 ? `Upcoming questions in queue: ${queueLength}` : "No active poll")}
                </h2>

                {/* Show active poll options; otherwise present queued questions list */}
                {currentPoll && currentPoll.isActive ? (
                  <div className="space-y-3">
                    {currentPoll.options?.map((option, index) => (
                      <Card
                        key={option.id}
                        className={`transition-all duration-200 ${
                          selectedAnswer === option.id
                            ? "ring-2 ring-primary border-primary bg-primary/5"
                            : "border-border hover:border-primary/50 hover:bg-primary/5"
                        } ${hasSubmitted || !isNameSet || (currentPoll ? currentPoll.timeRemaining === 0 || !currentPoll.isActive : true) ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                        onClick={() => {
                          if (isNameSet && currentPoll && currentPoll.isActive && currentPoll.timeRemaining > 0) {
                            handleAnswerSelect(option.id)
                          }
                        }}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                              {index + 1}
                            </div>
                            <span className="text-foreground font-medium">{option.text}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {queuePreview.map((q, idx) => (
                      <Card key={q.id} className="border-dashed">
                        <CardContent className="p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                              {idx + 1}
                            </div>
                            <span className="text-foreground font-medium">{q.question}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{q.timeLimit}s</span>
                        </CardContent>
                      </Card>
                    ))}
                    {queuePreview.length === 0 && (
                      <div className="text-muted-foreground">No questions in queue.</div>
                    )}
                  </div>
                )}

                {!hasSubmitted && isNameSet && currentPoll && currentPoll.isActive && selectedAnswer !== null && (
                  <div className="mt-6">
                    <Button
                      onClick={handleSubmitAnswer}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground px-8"
                    >
                      Submit Answer
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {(hasSubmitted || (currentPoll ? currentPoll.timeRemaining === 0 || !currentPoll.isActive : true)) && (
              <Card>
                <CardContent className="p-6 text-center">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Wait for the teacher to ask a new question
                  </h3>
                  <p className="text-muted-foreground">Your answer has been submitted successfully!</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Chat and Participants */}
          <ChatPanel
            isNameSet={isNameSet}
            studentName={studentName}
            participantId={state.userName}
          />
        </div>
      </div>
    </div>
  )
}

function ChatPanel({ isNameSet, studentName, participantId }: { isNameSet: boolean; studentName: string; participantId: string }) {
  const [messages, setMessages] = useState<Array<{ id: string; userId?: string; userName: string; text: string; createdAt: number }>>([])
  const [participants, setParticipants] = useState<Array<{ id: string; name: string; kicked?: boolean }>>([])
  const [text, setText] = useState("")
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let mounted = true
    
    // Connect to socket service for real-time chat
    const socket = socketService.connect()
    
    // Listen for incoming messages from external backend
    socketService.onReceiveMessage((message) => {
      if (mounted) {
        setMessages(prev => [...prev, {
          id: `${Date.now()}_${Math.random()}`,
          userId: message.sender === studentName ? participantId : undefined,
          userName: message.sender,
          text: message.text,
          createdAt: Date.now()
        }])
      }
    })
    
    const tick = async () => {
      try {
        const [chatRes, partRes] = await Promise.all([
          fetch("/api/chat", { cache: "no-store" }),
          fetch("/api/participants", { cache: "no-store" }),
        ])
        const chat = await chatRes.json().catch(() => ({ messages: [] }))
        const ppl = await partRes.json().catch(() => ({ participants: [] }))
        if (mounted) {
          setMessages(chat?.messages || [])
          setParticipants(ppl?.participants || [])
        }
      } catch {}
    }
    tick()
    const iv = setInterval(tick, 1500)
    return () => {
      mounted = false
      clearInterval(iv)
      socketService.removeAllListeners()
    }
  }, [studentName, participantId])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages])

  const send = async () => {
    if (!isNameSet || !text.trim()) return
    try {
      // Send message via socket service to external backend
      socketService.sendMessage({
        sender: studentName,
        text: text.trim()
      })
      
      // Also send to internal API for fallback
      await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", userId: participantId, userName: studentName, text }),
      })
      setText("")
      const res = await fetch("/api/chat", { cache: "no-store" })
      const data = await res.json().catch(() => null)
      if (data?.messages) setMessages(data.messages)
    } catch {}
  }

  return (
    <Card>
      <CardContent className="p-0">
        <Tabs defaultValue="chat">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="participants">Participants</TabsTrigger>
          </TabsList>
          <TabsContent value="chat">
            <div className="p-4">
              <div ref={listRef} className="h-72 overflow-auto space-y-4 pr-2">
                {messages.map((m) => {
                  const mine = m.userId && m.userId === participantId
                  return (
                    <div key={m.id} className={`max-w-[75%] ${mine ? "ml-auto" : ""}`}>
                      <div className={`text-sm font-semibold mb-1 ${mine ? "text-purple-700 text-right" : "text-foreground"}`}>{m.userName}</div>
                      <div className={`${mine ? "bg-[#8B6CF6] text-white" : "bg-muted text-foreground"} rounded-xl px-4 py-3 shadow-sm`}>
                        {m.text}
                      </div>
                    </div>
                  )
                })}
                {messages.length === 0 && <div className="text-sm text-muted-foreground">No messages yet.</div>}
              </div>
              <div className="flex items-center gap-2 mt-4">
                <Input
                  placeholder={isNameSet ? "Type a message" : "Join to chat"}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") send()
                  }}
                  disabled={!isNameSet}
                />
                <Button onClick={send} disabled={!isNameSet || !text.trim()} className="bg-primary text-primary-foreground">Send</Button>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="participants">
            <div className="p-4 space-y-2 max-h-80 overflow-auto">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <span className={`${p.kicked ? "line-through text-muted-foreground" : "text-foreground"}`}>{p.name}</span>
                </div>
              ))}
              {participants.length === 0 && <div className="text-sm text-muted-foreground">No participants yet.</div>}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}