import {
  addDays,
  eachDate,
  endOfMonth,
  endOfWeek,
  formatShortDateLabel,
  getMonthLimit,
  maxDate,
  minDate,
  parseDateKey,
  parseMonthKey,
  startOfMonth,
  startOfWeek,
  toDateKey,
  toMonthKey,
} from "@/lib/date-utils"
import type { Habit, HabitLog } from "@/lib/types"

type ExpectedPeriod = {
  key: string
  dates: string[]
  label: string
}

export type HabitMonthlyStat = {
  habit: Habit
  expected: number
  completed: number
  missed: number
  percentage: number
}

export type MonthlySummary = {
  totalHabits: number
  completedToday: number
  todayPercentage: number
  monthlyPercentage: number
  overallExpected: number
  overallCompleted: number
  overallMissed: number
  bestHabit: HabitMonthlyStat | null
  habitStats: HabitMonthlyStat[]
}

export function isHabitActiveOn(habit: Habit, dateKey: string) {
  return habit.startDate <= dateKey
}

export function getLogMap(logs: HabitLog[]) {
  return new Map(logs.map((log) => [`${log.habitId}:${log.date}`, log]))
}

export function getExpectedPeriods(
  habit: Habit,
  monthKey: string,
  today = new Date()
) {
  const { monthStart, limit } = getMonthLimit(monthKey, today)
  const startDate = parseDateKey(habit.startDate)

  if (limit < monthStart || limit < startDate) {
    return []
  }

  if (habit.targetFrequency === "daily") {
    return eachDate(maxDate(monthStart, startDate), limit).map((date) => {
      const dateKey = toDateKey(date)
      return {
        key: dateKey,
        dates: [dateKey],
        label: formatShortDateLabel(date),
      }
    })
  }

  const periods: ExpectedPeriod[] = []
  let cursor = startOfWeek(maxDate(monthStart, startDate))

  while (cursor <= limit) {
    const weekStart = maxDate(cursor, monthStart, startDate)
    const weekEnd = minDate(endOfWeek(cursor), limit)

    if (weekStart <= weekEnd) {
      const dates = eachDate(weekStart, weekEnd).map(toDateKey)
      periods.push({
        key: toDateKey(cursor),
        dates,
        label: `${formatShortDateLabel(weekStart)} - ${formatShortDateLabel(weekEnd)}`,
      })
    }

    cursor = addDays(cursor, 7)
  }

  return periods
}

export function getHabitMonthlyStat(
  habit: Habit,
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
): HabitMonthlyStat {
  const logMap = getLogMap(logs)
  const expectedPeriods = getExpectedPeriods(habit, monthKey, today)
  const completed = expectedPeriods.filter((period) =>
    period.dates.some(
      (date) => logMap.get(`${habit.id}:${date}`)?.status === "completed"
    )
  ).length
  const expected = expectedPeriods.length
  const missed = Math.max(expected - completed, 0)

  return {
    habit,
    expected,
    completed,
    missed,
    percentage: expected === 0 ? 0 : Math.round((completed / expected) * 100),
  }
}

export function getDayStats(habits: Habit[], logs: HabitLog[], date = new Date()) {
  const todayKey = toDateKey(date)
  const logMap = getLogMap(logs)
  const todaysHabits = habits.filter((habit) => isHabitActiveOn(habit, todayKey))
  const completedToday = todaysHabits.filter(
    (habit) => logMap.get(`${habit.id}:${todayKey}`)?.status === "completed"
  ).length

  return {
    todayKey,
    todaysHabits,
    completedToday,
    todayPercentage:
      todaysHabits.length === 0
        ? 0
        : Math.round((completedToday / todaysHabits.length) * 100),
  }
}

export function getTodayStats(habits: Habit[], logs: HabitLog[], today = new Date()) {
  return getDayStats(habits, logs, today)
}

export function getMonthlySummary(
  habits: Habit[],
  logs: HabitLog[],
  monthKey = toMonthKey(),
  today = new Date()
): MonthlySummary {
  const habitStats = habits.map((habit) =>
    getHabitMonthlyStat(habit, logs, monthKey, today)
  )
  const overallExpected = habitStats.reduce((total, item) => total + item.expected, 0)
  const overallCompleted = habitStats.reduce(
    (total, item) => total + item.completed,
    0
  )
  const overallMissed = Math.max(overallExpected - overallCompleted, 0)
  const bestHabit =
    habitStats
      .filter((item) => item.expected > 0)
      .sort((a, b) => b.percentage - a.percentage || b.completed - a.completed)[0] ??
    null
  const todayStats = getTodayStats(habits, logs, today)

  return {
    totalHabits: habits.length,
    completedToday: todayStats.completedToday,
    todayPercentage: todayStats.todayPercentage,
    monthlyPercentage:
      overallExpected === 0 ? 0 : Math.round((overallCompleted / overallExpected) * 100),
    overallExpected,
    overallCompleted,
    overallMissed,
    bestHabit,
    habitStats,
  }
}

export function getDailyProgressData(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  const { monthStart, limit } = getMonthLimit(monthKey, today)
  const logMap = getLogMap(logs)

  if (limit < monthStart) {
    return []
  }

  return eachDate(monthStart, limit).map((date) => {
    const dateKey = toDateKey(date)
    const expected = habits.filter((habit) => isHabitActiveOn(habit, dateKey)).length
    const completed = habits.filter(
      (habit) => logMap.get(`${habit.id}:${dateKey}`)?.status === "completed"
    ).length

    return {
      date: formatShortDateLabel(date),
      dateKey,
      completed,
      missed: Math.max(expected - completed, 0),
      percentage: expected === 0 ? 0 : Math.round((completed / expected) * 100),
    }
  })
}

export function getHabitBarData(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  return habits.map((habit) => {
    const stat = getHabitMonthlyStat(habit, logs, monthKey, today)

    return {
      habit: habit.name,
      percentage: stat.percentage,
      completed: stat.completed,
      missed: stat.missed,
    }
  })
}

export function getWeeklyProgressData(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  const { monthStart, limit } = getMonthLimit(monthKey, today)
  const logMap = getLogMap(logs)

  if (limit < monthStart) {
    return []
  }

  const weeks: {
    week: string
    completed: number
    missed: number
    expected: number
    percentage: number
  }[] = []
  let cursor = startOfWeek(monthStart)
  let index = 1

  while (cursor <= limit) {
    const weekStart = maxDate(cursor, monthStart)
    const weekEnd = minDate(endOfWeek(cursor), limit)
    let expected = 0
    let completed = 0

    habits.forEach((habit) => {
      const startDate = parseDateKey(habit.startDate)
      if (weekEnd < startDate) {
        return
      }

      if (habit.targetFrequency === "daily") {
        const expectedDates = eachDate(maxDate(weekStart, startDate), weekEnd).map(
          toDateKey
        )
        expected += expectedDates.length
        completed += expectedDates.filter(
          (date) => logMap.get(`${habit.id}:${date}`)?.status === "completed"
        ).length
        return
      }

      const expectedDates = eachDate(maxDate(weekStart, startDate), weekEnd).map(
        toDateKey
      )
      expected += expectedDates.length > 0 ? 1 : 0
      completed += expectedDates.some(
        (date) => logMap.get(`${habit.id}:${date}`)?.status === "completed"
      )
        ? 1
        : 0
    })

    weeks.push({
      week: `Week ${index}`,
      completed,
      missed: Math.max(expected - completed, 0),
      expected,
      percentage: expected === 0 ? 0 : Math.round((completed / expected) * 100),
    })

    cursor = addDays(cursor, 7)
    index += 1
  }

  return weeks
}

export function getCalendarHistory(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  const { monthStart, limit } = getMonthLimit(monthKey, today)
  const monthEnd = endOfMonth(parseMonthKey(monthKey))
  const logMap = getLogMap(logs)
  const visibleEnd = limit < monthStart ? monthEnd : limit

  return eachDate(monthStart, visibleEnd).map((date) => {
    const dateKey = toDateKey(date)
    const expected = habits.filter((habit) => isHabitActiveOn(habit, dateKey)).length
    const completed = habits.filter(
      (habit) => logMap.get(`${habit.id}:${dateKey}`)?.status === "completed"
    ).length

    return {
      date,
      dateKey,
      expected,
      completed,
      missed: Math.max(expected - completed, 0),
    }
  })
}

export function getCompletedHistoryDates(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  return getCalendarHistory(habits, logs, monthKey, today)
    .filter((day) => day.expected > 0 && day.completed === day.expected)
    .map((day) => day.date)
}

export function getPartialHistoryDates(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  return getCalendarHistory(habits, logs, monthKey, today)
    .filter((day) => day.completed > 0 && day.completed < day.expected)
    .map((day) => day.date)
}

export function getMissedHistoryDates(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  today = new Date()
) {
  return getCalendarHistory(habits, logs, monthKey, today)
    .filter((day) => day.expected > 0 && day.completed === 0)
    .map((day) => day.date)
}

export function getStreakCount(habit: Habit, logs: HabitLog[], today = new Date()) {
  const logMap = getLogMap(logs)
  const startDate = parseDateKey(habit.startDate)

  if (habit.targetFrequency === "daily") {
    let streak = 0
    let cursor = parseDateKey(toDateKey(today))

    while (cursor >= startDate) {
      const dateKey = toDateKey(cursor)
      if (logMap.get(`${habit.id}:${dateKey}`)?.status !== "completed") {
        break
      }
      streak += 1
      cursor = addDays(cursor, -1)
    }

    return streak
  }

  let streak = 0
  let cursor = startOfWeek(today)

  while (endOfWeek(cursor) >= startDate) {
    const dates = eachDate(maxDate(cursor, startDate), minDate(endOfWeek(cursor), today))
      .map(toDateKey)

    if (
      !dates.some(
        (date) => logMap.get(`${habit.id}:${date}`)?.status === "completed"
      )
    ) {
      break
    }

    streak += 1
    cursor = addDays(cursor, -7)
  }

  return streak
}

export function getTopStreak(habits: Habit[], logs: HabitLog[], today = new Date()) {
  return habits
    .map((habit) => ({
      habit,
      streak: getStreakCount(habit, logs, today),
    }))
    .sort((a, b) => b.streak - a.streak)[0]
}

export function getMonthName(monthKey: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(startOfMonth(parseMonthKey(monthKey)))
}
