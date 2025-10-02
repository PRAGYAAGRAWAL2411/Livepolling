"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { usePoll } from "@/contexts/poll-context"
import { useRouter } from "next/navigation"

export default function HomePage() {
  const [selectedRole, setSelectedRole] = useState<"student" | "teacher" | null>(null)
  const { dispatch } = usePoll()
  const router = useRouter()

  const handleRoleSelect = (role: "student" | "teacher") => {
    setSelectedRole(role)
  }

  const handleContinue = () => {
    if (selectedRole) {
      dispatch({ type: "SET_ROLE", payload: selectedRole })
      router.push(`/${selectedRole}`)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl mx-auto text-center space-y-8">
        {/* Header Badge */}
        <Badge variant="secondary" className="bg-primary text-primary-foreground px-4 py-2 text-sm font-medium">
          ✨ Intervue Poll
        </Badge>

        {/* Main Title */}
        <div className="space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            Welcome to the <span className="text-primary">Live Polling System</span>
          </h1>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Please select the role that best describes you to begin using the live polling system
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="grid md:grid-cols-2 gap-6 mt-12">
          <Card
            className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
              selectedRole === "student"
                ? "ring-2 ring-primary border-primary"
                : "border-border hover:border-primary/50"
            }`}
            onClick={() => handleRoleSelect("student")}
          >
            <CardContent className="p-8 text-left">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-semibold">1</span>
                </div>
                <h2 className="text-xl font-semibold text-foreground">I'm a Student</h2>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Join live polls, submit answers, and view results in real-time with your classmates.
              </p>
            </CardContent>
          </Card>

          <Card
            className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
              selectedRole === "teacher"
                ? "ring-2 ring-primary border-primary"
                : "border-border hover:border-primary/50"
            }`}
            onClick={() => handleRoleSelect("teacher")}
          >
            <CardContent className="p-8 text-left">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-primary font-semibold">2</span>
                </div>
                <h2 className="text-xl font-semibold text-foreground">I'm a Teacher</h2>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Create polls, manage questions, and monitor student responses in real-time.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Continue Button */}
        <div className="pt-8">
          <Button
            onClick={handleContinue}
            disabled={!selectedRole}
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-12 py-3 text-lg font-medium rounded-full"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  )
}
