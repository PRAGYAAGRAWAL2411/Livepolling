"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { usePoll } from "@/contexts/poll-context"

export default function JoinPage() {
  const { dispatch } = usePoll()
  const router = useRouter()
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)

  const submit = async () => {
    if (!name.trim() || loading) return
    setLoading(true)
    try {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "register", name }),
      })
      const data = await res.json().catch(() => null)
      const participantId = data?.participant?.id as string | undefined
      if (participantId) {
        try {
          // Session-only persistence of display name for vote payloads
          sessionStorage.setItem("participantName", name)
        } catch {}
        dispatch({ type: "SET_USER_NAME", payload: participantId })
      }
      router.push("/student")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-2xl shadow-sm">
        <CardContent className="p-10">
          <div className="text-center space-y-8">
            <div>
              <Badge variant="secondary" className="bg-primary/90 text-primary-foreground px-4 py-2">✨ Intervue Poll</Badge>
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-foreground">Let’s <span className="text-primary">Get Started</span></h1>
              <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
                If you’re a student, you’ll be able to <span className="font-semibold text-foreground">submit your answers</span>, participate in live polls,
                and see how your responses compare with your classmates.
              </p>
            </div>
            <div className="max-w-xl mx-auto text-left space-y-3">
              <label className="text-sm font-medium text-foreground">Enter your Name</label>
              <Input
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
                className="h-12 text-base"
              />
            </div>
            <div>
              <Button
                onClick={submit}
                disabled={!name.trim() || loading}
                className="w-56 h-12 rounded-full text-base font-semibold text-primary-foreground"
                style={{ background: "linear-gradient(90deg, #8B6CF6 0%, #6D28D9 100%)" }}
              >
                {loading ? "Joining..." : "Continue"}
              </Button>
            </div>
            <div>
              <Button variant="ghost" onClick={() => router.push("/") }>
                Back to Poll
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


