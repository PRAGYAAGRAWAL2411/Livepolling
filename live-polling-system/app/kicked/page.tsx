"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export default function KickedPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-xl">
        <CardContent className="p-10 text-center space-y-6">
          <Badge variant="secondary" className="bg-primary text-primary-foreground px-4 py-2">
            ✨ Intervue Poll
          </Badge>
          <h1 className="text-3xl font-bold text-foreground">You’ve been Kicked out !</h1>
          <p className="text-muted-foreground">
            Looks like the teacher has removed you from the poll system. Please try again sometime.
          </p>
          <div>
            <Button className="bg-primary text-primary-foreground" onClick={() => (window.location.href = "/student")}>Back to Student</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}




