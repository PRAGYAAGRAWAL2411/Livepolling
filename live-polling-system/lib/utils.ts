import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Safe localStorage helpers with SSR guard and JSON serialization
export const storage = {
  get<T = unknown>(key: string, fallback: T | null = null): T | null {
    try {
      if (typeof window === "undefined") return fallback
      const v = window.localStorage.getItem(key)
      if (v == null) return fallback
      return JSON.parse(v) as T
    } catch {
      return fallback
    }
  },
  set(key: string, value: unknown): void {
    try {
      if (typeof window === "undefined") return
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {}
  },
  remove(key: string): void {
    try {
      if (typeof window === "undefined") return
      window.localStorage.removeItem(key)
    } catch {}
  },
}
