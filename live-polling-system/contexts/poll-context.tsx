"use client"

import type React from "react"

import { createContext, useContext, useReducer, useEffect, type ReactNode } from "react"
import { io as clientIO, type Socket } from "socket.io-client"

interface PollOption {
  id: number
  text: string
  isCorrect?: boolean
  votes?: number
  percentage?: number
}

interface Poll {
  id: string
  question: string
  options: PollOption[]
  timeLimit: number
  timeRemaining: number
  isActive: boolean
  isCompleted: boolean
  totalVotes: number
}

interface Participant {
  id: string
  name: string
  hasAnswered: boolean
  selectedAnswer?: number
}

interface PollState {
  currentPoll: Poll | null
  participants: Participant[]
  userRole: "teacher" | "student" | null
  userName: string
  userAnswer: number | null
  hasSubmitted: boolean
}

type PollAction =
  | { type: "SET_ROLE"; payload: "teacher" | "student" }
  | { type: "SET_USER_NAME"; payload: string }
  | { type: "CREATE_POLL"; payload: { question: string; options: PollOption[]; timeLimit: number } }
  | { type: "START_POLL" }
  | { type: "TICK_TIMER" }
  | { type: "SUBMIT_ANSWER"; payload: number }
  | { type: "ADD_PARTICIPANT"; payload: Participant }
  | { type: "UPDATE_RESULTS"; payload: { votes: Record<number, number> } }
  | { type: "INCREMENT_VOTE"; payload: { optionId: number } }
  | { type: "END_POLL" }
  | { type: "RESET_POLL" }
  | { type: "SYNC_POLL"; payload: { poll: Poll | null } }

const initialState: PollState = {
  currentPoll: null,
  participants: [],
  userRole: null,
  userName: "",
  userAnswer: null,
  hasSubmitted: false,
}

function pollReducer(state: PollState, action: PollAction): PollState {
  switch (action.type) {
    case "SET_ROLE":
      return { ...state, userRole: action.payload }

    case "SET_USER_NAME":
      return { ...state, userName: action.payload }

    case "CREATE_POLL":
      // Prevent creating a new poll while an active or unfinished poll exists
      if (state.currentPoll && (state.currentPoll.isActive || !state.currentPoll.isCompleted)) {
        return state
      }
      return {
        ...state,
        currentPoll: {
          id: Date.now().toString(),
          question: action.payload.question,
          options: action.payload.options.map((opt) => ({ ...opt, votes: 0, percentage: 0 })),
          timeLimit: action.payload.timeLimit,
          timeRemaining: action.payload.timeLimit,
          isActive: false,
          isCompleted: false,
          totalVotes: 0,
        },
      }

    case "START_POLL":
      // Only allow starting if a poll exists and is not already active or completed
      if (!state.currentPoll || state.currentPoll.isActive || state.currentPoll.isCompleted) {
        return state
      }
      return {
        ...state,
        currentPoll: state.currentPoll ? { ...state.currentPoll, isActive: true } : null,
        hasSubmitted: false,
        userAnswer: null,
      }

    case "TICK_TIMER":
      // Client-side timer is disabled in favor of server sync
      return state

    case "SUBMIT_ANSWER":
      return {
        ...state,
        userAnswer: action.payload,
        hasSubmitted: true,
      }

    case "ADD_PARTICIPANT":
      return {
        ...state,
        participants: [...state.participants.filter((p) => p.id !== action.payload.id), action.payload],
      }

    case "UPDATE_RESULTS":
      if (!state.currentPoll) return state
      const totalVotes = Object.values(action.payload.votes).reduce((sum, count) => sum + count, 0)
      const updatedOptions = state.currentPoll.options.map((option) => {
        const votes = action.payload.votes[option.id] || 0
        const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0
        return { ...option, votes, percentage }
      })

      return {
        ...state,
        currentPoll: {
          ...state.currentPoll,
          options: updatedOptions,
          totalVotes,
        },
      }

    case "INCREMENT_VOTE":
      if (!state.currentPoll || !state.currentPoll.isActive) return state
      {
        const updatedVotes: Record<number, number> = {}
        state.currentPoll.options.forEach((opt) => {
          updatedVotes[opt.id] = opt.votes ? opt.votes : 0
        })
        const current = updatedVotes[action.payload.optionId] || 0
        updatedVotes[action.payload.optionId] = current + 1

        const total = Object.values(updatedVotes).reduce((sum, c) => sum + c, 0)
        const newOptions = state.currentPoll.options.map((opt) => {
          const votes = updatedVotes[opt.id] || 0
          const percentage = total > 0 ? Math.round((votes / total) * 100) : 0
          return { ...opt, votes, percentage }
        })

        return {
          ...state,
          currentPoll: {
            ...state.currentPoll,
            options: newOptions,
            totalVotes: total,
          },
        }
      }

    case "END_POLL":
      return {
        ...state,
        currentPoll: state.currentPoll ? { ...state.currentPoll, isActive: false, isCompleted: true } : null,
      }

    case "RESET_POLL":
      return {
        ...state,
        currentPoll: null,
        hasSubmitted: false,
        userAnswer: null,
      }

    case "SYNC_POLL":
      {
        const incoming = action.payload.poll
        if (!incoming) {
          return { ...state, currentPoll: null }
        }
        const isNew = state.currentPoll?.id !== incoming.id
        return {
          ...state,
          currentPoll: {
            id: incoming.id,
            question: incoming.question,
            options: incoming.options,
            timeLimit: incoming.timeLimit,
            timeRemaining: incoming.timeRemaining,
            isActive: incoming.isActive,
            isCompleted: incoming.isCompleted,
            totalVotes: incoming.totalVotes,
          },
          ...(isNew
            ? {
                hasSubmitted: false,
                userAnswer: null,
              }
            : {}),
        }
      }

    default:
      return state
  }
}

const PollContext = createContext<{
  state: PollState
  dispatch: React.Dispatch<PollAction>
} | null>(null)

export function PollProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(pollReducer, initialState)

  // Client no longer runs its own timer; server is authoritative

  // Auto-end is handled by server

  // Real-time sync via Socket.IO connecting to external backend
  useEffect(() => {
    let socket: Socket | null = null
    let fallbackTimer: number | null = null
    let bc: BroadcastChannel | null = null
    const connectSocket = () => {
      try {
        // Connect directly to external backend server
        socket = clientIO("http://localhost:5000")
        
        socket.on("connect", () => {
          console.log("Connected to backend server")
          // Request current poll status on connect
          socket?.emit("get_current_poll")
        })
        
        // Listen for poll started event
        socket.on("poll_started", (data: any) => {
          console.log("Poll started:", data)
          const poll = {
            id: Date.now().toString(),
            question: data.question,
            options: data.options.map((opt: any, index: number) => ({
              id: index + 1,
              text: opt.text,
              votes: 0,
              percentage: 0
            })),
            timeLimit: 60,
            timeRemaining: 60,
            isActive: true,
            isCompleted: false,
            totalVotes: 0
          }
          dispatch({ type: "SYNC_POLL", payload: { poll } })
        })
        
        // Listen for poll updates
        socket.on("poll_updated", (data: any) => {
          console.log("Poll updated:", data)
          if (state.currentPoll) {
            const updatedPoll = {
              ...state.currentPoll,
              totalVotes: data.totalVotes,
              options: state.currentPoll.options.map((opt: any, index: number) => {
                const optionKey = String.fromCharCode(65 + index) // A, B, C, D...
                const votes = data.results[optionKey] || 0
                const percentage = data.totalVotes > 0 ? Math.round((votes / data.totalVotes) * 100) : 0
                return { ...opt, votes, percentage }
              })
            }
            dispatch({ type: "SYNC_POLL", payload: { poll: updatedPoll } })
          }
        })
        
        // Listen for timer updates
        socket.on("timer_update", (timeLeft: number) => {
          console.log("Timer update:", timeLeft)
          if (state.currentPoll) {
            const updatedPoll = {
              ...state.currentPoll,
              timeRemaining: timeLeft
            }
            dispatch({ type: "SYNC_POLL", payload: { poll: updatedPoll } })
          }
        })
        
        // Listen for poll ended event
        socket.on("poll_ended", (data: any) => {
          console.log("Poll ended:", data)
          if (state.currentPoll) {
            const finalPoll = {
              ...state.currentPoll,
              isActive: false,
              isCompleted: true,
              timeRemaining: 0,
              totalVotes: data.totalVotes,
              options: state.currentPoll.options.map((opt: any, index: number) => {
                const optionKey = String.fromCharCode(65 + index) // A, B, C, D...
                const votes = data.finalResults[optionKey] || 0
                const percentage = data.totalVotes > 0 ? Math.round((votes / data.totalVotes) * 100) : 0
                return { ...opt, votes, percentage }
              })
            }
            dispatch({ type: "SYNC_POLL", payload: { poll: finalPoll } })
          }
        })
        
        // Listen for current poll status
        socket.on("current_poll_status", (data: any) => {
          console.log("Current poll status:", data)
          if (data.isActive && data.poll) {
            const poll = {
              id: Date.now().toString(),
              question: data.poll.question,
              options: data.poll.options.map((opt: any, index: number) => ({
                id: index + 1,
                text: opt.text,
                votes: 0,
                percentage: 0
              })),
              timeLimit: 60,
              timeRemaining: data.timeLeft || 60,
              isActive: true,
              isCompleted: false,
              totalVotes: 0
            }
          dispatch({ type: "SYNC_POLL", payload: { poll } })
          } else {
            dispatch({ type: "SYNC_POLL", payload: { poll: null } })
          }
        })
        
        socket.on("disconnect", () => {
          console.log("Disconnected from backend server")
          // Start fallback polling on disconnect
          if (!fallbackTimer) {
            const tick = async () => {
              try {
                const res = await fetch("/api/poll", { cache: "no-store" })
                const data = await res.json()
                const poll = data?.currentPoll || null
                dispatch({ type: "SYNC_POLL", payload: { poll } })
              } catch {}
            }
            fallbackTimer = window.setInterval(tick, 1000)
          }
        })
      } catch {
        // If socket init fails, use polling
        const tick = async () => {
          try {
            const res = await fetch("/api/poll", { cache: "no-store" })
            const data = await res.json()
            const poll = data?.currentPoll || null
            dispatch({ type: "SYNC_POLL", payload: { poll } })
          } catch {}
        }
        fallbackTimer = window.setInterval(tick, 1000)
      }
    }
    connectSocket()

    // Frontend-only sync: hydrate from localStorage and listen for BroadcastChannel + storage events
    try {
      const saved = typeof window !== "undefined" ? window.localStorage.getItem("currentPoll") : null
      if (saved) {
        const parsed = JSON.parse(saved)
        dispatch({ type: "SYNC_POLL", payload: { poll: parsed } })
      }
    } catch {}

    try {
      if (typeof BroadcastChannel !== "undefined") {
        bc = new BroadcastChannel("poll_channel")
        bc.onmessage = (ev: MessageEvent) => {
          const data = ev.data || {}
          if (data?.type === "poll:update" || data?.type === "poll:end") {
            const poll = data?.poll || null
            dispatch({ type: "SYNC_POLL", payload: { poll } })
          }
        }
      }
    } catch {}

    const onStorage = (e: StorageEvent) => {
      if (e.key === "currentPoll") {
        try {
          const poll = e.newValue ? JSON.parse(e.newValue) : null
          dispatch({ type: "SYNC_POLL", payload: { poll } })
        } catch {}
      }
    }
    try { window.addEventListener("storage", onStorage) } catch {}

    return () => {
      try { socket?.disconnect() } catch {}
      if (fallbackTimer) window.clearInterval(fallbackTimer)
      try { window.removeEventListener("storage", onStorage) } catch {}
      try { if (bc) bc.close() } catch {}
    }
  }, [])

  return <PollContext.Provider value={{ state, dispatch }}>{children}</PollContext.Provider>
}

export function usePoll() {
  const context = useContext(PollContext)
  if (!context) {
    throw new Error("usePoll must be used within a PollProvider")
  }
  return context
}
