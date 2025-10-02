"use client"

import { useState, useEffect, useCallback } from "react"

export function useTimer(initialTime: number, onComplete?: () => void) {
  const [timeRemaining, setTimeRemaining] = useState(initialTime)
  const [isActive, setIsActive] = useState(false)

  const start = useCallback(() => {
    setIsActive(true)
  }, [])

  const pause = useCallback(() => {
    setIsActive(false)
  }, [])

  const reset = useCallback(
    (newTime?: number) => {
      setTimeRemaining(newTime ?? initialTime)
      setIsActive(false)
    },
    [initialTime],
  )

  const stop = useCallback(() => {
    setTimeRemaining(0)
    setIsActive(false)
  }, [])

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    if (isActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((time) => {
          if (time <= 1) {
            setIsActive(false)
            onComplete?.()
            return 0
          }
          return time - 1
        })
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isActive, timeRemaining, onComplete])

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }, [])

  return {
    timeRemaining,
    isActive,
    formattedTime: formatTime(timeRemaining),
    start,
    pause,
    reset,
    stop,
  }
}
