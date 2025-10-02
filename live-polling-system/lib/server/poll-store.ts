// Simple in-memory poll store with timer and queue
import fs from "fs"
import path from "path"

export interface PollOption {
  id: number
  text: string
  isCorrect?: boolean
  votes: number
  percentage: number
}

export interface Poll {
  id: string
  question: string
  options: PollOption[]
  timeLimit: number
  timeRemaining: number
  isActive: boolean
  isCompleted: boolean
  totalVotes: number
}

interface StoreState {
  currentPoll: Poll | null
  queue: Omit<Poll, "isActive" | "isCompleted" | "timeRemaining" | "totalVotes" | "options"> & {
    options: Array<Pick<PollOption, "id" | "text" | "isCorrect">>
  }[]
  votedById: Record<string, boolean>
  timer: NodeJS.Timeout | null
  history: Poll[]
  participants: { id: string; name: string; kicked?: boolean; joinedAt: number }[]
  kicked: Set<string>
  pollStartAt: number | null
}

const store: StoreState = {
  currentPoll: null,
  queue: [],
  votedById: {},
  timer: null,
  history: [],
  participants: [],
  kicked: new Set<string>(),
  pollStartAt: null,
}

// Minimal file-based persistence for completed polls (history)
const DATA_DIR = path.join(process.cwd(), "data")
const HISTORY_FILE = path.join(DATA_DIR, "history.json")

function ensureHistoryFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR)
    if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, JSON.stringify([]))
  } catch {}
}

function readHistoryFromDisk(): any[] {
  try {
    const raw = fs.readFileSync(HISTORY_FILE, "utf-8")
    return JSON.parse(raw || "[]")
  } catch {
    return []
  }
}

function writeHistoryToDisk(history: any[]) {
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history))
  } catch {}
}

ensureHistoryFile()
// Load existing history at startup
try {
  const persisted = readHistoryFromDisk()
  if (Array.isArray(persisted)) {
    store.history = persisted
  }
} catch {}

function clearTimer() {
  if (store.timer) {
    clearInterval(store.timer)
    store.timer = null
  }
}

function startTimer() {
  clearTimer()
  if (!store.currentPoll) return
  store.timer = setInterval(() => {
    if (!store.currentPoll) return
    if (!store.currentPoll.isActive) return
    // Do not decrement timer until at least one participant has joined AFTER the poll started
    const activeAfterStart = store.participants.filter((p) => !store.kicked.has(p.name) && (!!store.pollStartAt && p.joinedAt >= store.pollStartAt))
    if (activeAfterStart.length === 0) {
      return
    }
    const next = Math.max(0, store.currentPoll.timeRemaining - 1)
    store.currentPoll.timeRemaining = next
    if (next === 0) {
      // Auto-end current poll and automatically start next from queue, if available
      clearTimer()
      try {
        endCurrentPoll()
      } catch {}
    }
    // broadcast timeRemaining tick
    try {
      const io = (global as any).io
      if (io && store.currentPoll) io.emit("poll:update", { poll: store.currentPoll })
    } catch {}
  }, 1000)
}

function haveAllAnswered(): boolean {
  const active = store.participants.filter((p) => !store.kicked.has(p.name))
  if (active.length === 0) return true
  return active.every((p) => !!store.votedById[p.id])
}

export function createOrQueuePoll(input: {
  question: string
  options: Array<{ id: number; text: string; isCorrect?: boolean }>
  timeLimit: number
}, queueOnly = false) {
  const { question, options, timeLimit } = input
  if (!queueOnly && (!store.currentPoll || (!store.currentPoll.isActive && store.currentPoll.isCompleted))) {
    // Start immediately
    const poll: Poll = {
      id: Date.now().toString(),
      question,
      options: options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, votes: 0, percentage: 0 })),
      timeLimit,
      timeRemaining: timeLimit,
      isActive: true,
      isCompleted: false,
      totalVotes: 0,
    }
    store.currentPoll = poll
    store.pollStartAt = Date.now()
    store.votedById = {}
    startTimer()
    try { const io = (global as any).io; if (io) io.emit("poll:update", { poll }) } catch {}
    return { queued: false, poll }
  }
  // Queue it
  store.queue.push({ id: Date.now().toString(), question, options, timeLimit })
  return { queued: true }
}

export function endCurrentPoll() {
  if (!store.currentPoll) return { ok: false }
  store.currentPoll.isActive = false
  store.currentPoll.isCompleted = true
  clearTimer()
  // push to history snapshot
  store.history.unshift(JSON.parse(JSON.stringify(store.currentPoll)))
  // persist history to disk
  writeHistoryToDisk(store.history)
  // Automatically start next from queue, if available
  const next = startNextPollInternal(true)
  try { const io = (global as any).io; if (io) io.emit("poll:end", { poll: store.currentPoll }) } catch {}
  return { ok: true, ...(next?.ok ? { nextStarted: true, poll: store.currentPoll } : { nextStarted: false }) }
}

function startNextPollInternal(ignoreAnswerCheck = false) {
  if (store.currentPoll && store.currentPoll.isActive) return { ok: false, reason: "active" }
  if (!ignoreAnswerCheck && store.currentPoll && !haveAllAnswered()) return { ok: false, reason: "not_all_answered" }
  const next = store.queue.shift()
  if (!next) return { ok: false, reason: "empty" }
  const poll: Poll = {
    id: next.id,
    question: next.question,
    options: next.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, votes: 0, percentage: 0 })),
    timeLimit: next.timeLimit,
    timeRemaining: next.timeLimit,
    isActive: true,
    isCompleted: false,
    totalVotes: 0,
  }
  store.currentPoll = poll
  store.pollStartAt = Date.now()
  store.votedById = {}
  startTimer()
  try { const io = (global as any).io; if (io) io.emit("poll:update", { poll }) } catch {}
  return { ok: true, poll }
}

export function startNextPoll() {
  return startNextPollInternal(false)
}

export function resetTimer(seconds: number) {
  if (!store.currentPoll) return { ok: false }
  store.currentPoll.timeLimit = seconds
  store.currentPoll.timeRemaining = seconds
  if (!store.currentPoll.isActive) store.currentPoll.isActive = true
  startTimer()
  try { const io = (global as any).io; if (io) io.emit("poll:update", { poll: store.currentPoll }) } catch {}
  return { ok: true, poll: store.currentPoll }
}

export function castVote(input: { optionId: number; name: string; participantId?: string }) {
  const { optionId, name, participantId } = input
  if (!store.currentPoll || !store.currentPoll.isActive) return { ok: false, reason: "inactive" }
  if (store.kicked.has(name)) return { ok: false, reason: "kicked" }
  const voterKey = participantId || name
  if (store.votedById[voterKey]) return { ok: false, reason: "already_voted" }
  const option = store.currentPoll.options.find((o) => o.id === optionId)
  if (!option) return { ok: false, reason: "bad_option" }
  store.votedById[voterKey] = true
  option.votes = (option.votes || 0) + 1
  const total = store.currentPoll.options.reduce((sum, o) => sum + (o.votes || 0), 0)
  store.currentPoll.totalVotes = total
  store.currentPoll.options = store.currentPoll.options.map((o) => ({
    ...o,
    percentage: total > 0 ? Math.round(((o.votes || 0) / total) * 100) : 0,
  }))
  try { const io = (global as any).io; if (io) io.emit("poll:update", { poll: store.currentPoll }) } catch {}
  return { ok: true, poll: store.currentPoll }
}

export function hasVoted(voterKey: string) {
  return !!store.votedById[voterKey]
}

export function getState() {
  return {
    currentPoll: store.currentPoll,
    queueLength: store.queue.length,
    participants: store.participants,
    allAnswered: haveAllAnswered(),
    queuePreview: store.queue.map((q) => ({ id: q.id, question: q.question, timeLimit: q.timeLimit })).slice(0, 10),
  }
}

export function getHistory(limit = 50) {
  return store.history.slice(0, limit)
}

export function registerParticipant(name: string) {
  if (!name) return { ok: false }
  // Always create a unique participant id to allow multiple users with the same display name
  const participant = { id: Date.now().toString() + Math.random().toString(36).slice(2), name, joinedAt: Date.now() }
  store.participants.push(participant)
  return { ok: true, participant }
}

export function clearQueue() {
  store.queue = []
  return { ok: true }
}

export function listParticipants() {
  return store.participants.map((p) => ({ ...p, kicked: store.kicked.has(p.name) }))
}

export function kickParticipant(name: string) {
  if (!name) return { ok: false }
  store.kicked.add(name)
  return { ok: true }
}


