import {
  addDays,
  getBrowserTimezone,
  parseDateKey,
  startOfMonth,
  startOfWeek,
  toDateKey,
} from "@/lib/date-utils"
import type { Habit, HabitLog, UserSettings } from "@/lib/types"

export function createSampleData() {
  const today = parseDateKey(toDateKey(new Date()))
  const monthStart = startOfMonth(today)
  const weekStart = startOfWeek(today)

  const habits: Habit[] = [
    {
      id: "sample-morning-walk",
      name: "Morning walk",
      category: "Health",
      targetFrequency: "daily",
      startDate: toDateKey(addDays(monthStart, -8)),
      note: "At least 20 minutes outside.",
    },
    {
      id: "sample-reading",
      name: "Read 20 pages",
      category: "Learning",
      targetFrequency: "daily",
      startDate: toDateKey(addDays(monthStart, -4)),
      note: "Fiction or career reading both count.",
    },
    {
      id: "sample-water",
      name: "Drink 8 glasses of water",
      category: "Health",
      targetFrequency: "daily",
      startDate: toDateKey(monthStart),
    },
    {
      id: "sample-meal-prep",
      name: "Weekly meal prep",
      category: "Home",
      targetFrequency: "weekly",
      startDate: toDateKey(addDays(monthStart, -15)),
      note: "Prep lunches and snacks for the week.",
    },
    {
      id: "sample-budget",
      name: "Review budget",
      category: "Finance",
      targetFrequency: "weekly",
      startDate: toDateKey(addDays(monthStart, -10)),
      note: "Check spending and upcoming bills.",
    },
  ]

  const logs: HabitLog[] = []

  habits.forEach((habit) => {
    let cursor = parseDateKey(habit.startDate)

    while (cursor <= today) {
      const dateKey = toDateKey(cursor)
      const day = cursor.getDate()
      const isWeekly = habit.targetFrequency === "weekly"
      const weeklyCheckDay = dateKey === toDateKey(weekStart) || cursor.getDay() === 1
      const completed = isWeekly
        ? weeklyCheckDay && day % 3 !== 0
        : (day + habit.name.length) % 5 !== 0

      if (!isWeekly || weeklyCheckDay) {
        logs.push({
          id: `sample-log-${habit.id}-${dateKey}`,
          habitId: habit.id,
          date: dateKey,
          status: completed ? "completed" : "missed",
        })
      }

      cursor = addDays(cursor, 1)
    }
  })

  const user: UserSettings = {
    id: "sample-user",
    name: "Demo User",
    email: "demo@habitflow.local",
    timezone: getBrowserTimezone(),
  }

  return { habits, logs, user }
}
