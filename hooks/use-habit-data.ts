"use client"

import * as React from "react"

import type {
  Habit,
  HabitLog,
  HabitLogPayload,
  HabitPayload,
  UserSettings,
} from "@/lib/types"

async function parseResponse<T>(response: Response) {
  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    const fieldError =
      body.errors && typeof body.errors === "object"
        ? Object.values(body.errors).find(Boolean)
        : null
    const error = body.error ?? fieldError ?? "Request failed."
    throw new Error(error)
  }

  return body as T
}

export function useHabitData() {
  const [habits, setHabits] = React.useState<Habit[]>([])
  const [logs, setLogs] = React.useState<HabitLog[]>([])
  const [user, setUser] = React.useState<UserSettings | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)

  const load = React.useCallback(async () => {
    setIsLoading(true)

    try {
      const [userResponse, habitsResponse, logsResponse] = await Promise.all([
        fetch("/api/user", { cache: "no-store" }),
        fetch("/api/habits", { cache: "no-store" }),
        fetch("/api/logs", { cache: "no-store" }),
      ])

      const [userBody, habitsBody, logsBody] = await Promise.all([
        parseResponse<{ user: UserSettings }>(userResponse),
        parseResponse<{ habits: Habit[] }>(habitsResponse),
        parseResponse<{ logs: HabitLog[] }>(logsResponse),
      ])

      setHabits(habitsBody.habits)
      setLogs(logsBody.logs)
      setUser(userBody.user)
    } catch {
      setHabits([])
      setLogs([])
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    let isActive = true

    queueMicrotask(() => {
      if (isActive) {
        void load()
      }
    })

    return () => {
      isActive = false
    }
  }, [load])

  const createHabit = React.useCallback(async (payload: HabitPayload) => {
    setIsSaving(true)

    try {
      const response = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const body = await parseResponse<{ habit: Habit }>(response)
      setHabits((current) => [body.habit, ...current])
      return body.habit
    } finally {
      setIsSaving(false)
    }
  }, [])

  const updateHabit = React.useCallback(
    async (id: string, payload: HabitPayload) => {
      setIsSaving(true)

      try {
        const response = await fetch(`/api/habits/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
        const body = await parseResponse<{ habit: Habit }>(response)
        setHabits((current) =>
          current.map((habit) => (habit.id === id ? body.habit : habit))
        )
        return body.habit
      } finally {
        setIsSaving(false)
      }
    },
    []
  )

  const deleteHabit = React.useCallback(async (id: string) => {
    setIsSaving(true)

    try {
      const response = await fetch(`/api/habits/${id}`, {
        method: "DELETE",
      })
      await parseResponse<{ ok: true }>(response)
      setHabits((current) => current.filter((habit) => habit.id !== id))
      setLogs((current) => current.filter((log) => log.habitId !== id))
    } finally {
      setIsSaving(false)
    }
  }, [])

  const saveHabitLog = React.useCallback(async (payload: HabitLogPayload) => {
    setIsSaving(true)

    try {
      const response = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const body = await parseResponse<{ log: HabitLog }>(response)
      setLogs((current) => {
        const exists = current.some((log) => log.id === body.log.id)

        if (exists) {
          return current.map((log) => (log.id === body.log.id ? body.log : log))
        }

        return [
          ...current.filter(
            (log) =>
              !(log.habitId === body.log.habitId && log.date === body.log.date)
          ),
          body.log,
        ]
      })
      return body.log
    } finally {
      setIsSaving(false)
    }
  }, [])

  const updateUser = React.useCallback(async (payload: Partial<UserSettings>) => {
    setIsSaving(true)

    try {
      const response = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const body = await parseResponse<{ user: UserSettings }>(response)
      setUser(body.user)
      return body.user
    } finally {
      setIsSaving(false)
    }
  }, [])

  const resetSampleData = React.useCallback(async () => {
    setIsSaving(true)

    try {
      const response = await fetch("/api/sample", { method: "POST" })
      const body = await parseResponse<{
        habits: Habit[]
        logs: HabitLog[]
        user: UserSettings
      }>(response)
      setHabits(body.habits)
      setLogs(body.logs)
      setUser(body.user)
      return body
    } finally {
      setIsSaving(false)
    }
  }, [])

  return {
    habits,
    logs,
    user,
    isLoading,
    isSaving,
    refresh: load,
    createHabit,
    updateHabit,
    deleteHabit,
    saveHabitLog,
    updateUser,
    resetSampleData,
  }
}
