import { getBrowserTimezone, isDateKey, isTimeKey } from "@/lib/date-utils"
import { createSampleData } from "@/lib/sample-data"
import {
  createCookieId,
  readCookieHabitStore,
  serializeStoredHabit,
  serializeStoredHabitLog,
  serializeStoredUser,
  writeCookieHabitStore,
  type CookieHabitStore,
  type StoredHabit,
  type StoredHabitLog,
  type StoredUser,
} from "@/lib/server/cookie-store"
import type { HabitLog, HabitLogStatus, HabitPayload, UserSettings } from "@/lib/types"

export class AuthenticationError extends Error {
  constructor(message = "Authentication required.") {
    super(message)
    this.name = "AuthenticationError"
  }
}

const DEFAULT_USER: UserSettings = {
  id: "local-user",
  name: "Demo User",
  email: "demo@habitflow.local",
  timezone: getBrowserTimezone(),
  role: "user",
}

export async function getCurrentUser() {
  const store = await readCookieHabitStore()
  const { store: storeWithUser, user } = ensureUserInStore(store, DEFAULT_USER)

  if (storeWithUser !== store) {
    await writeCookieHabitStore(storeWithUser)
  }

  return serializeUser(user)
}

export function serializeUser(user: StoredUser): UserSettings {
  return serializeStoredUser(user)
}

function ensureUserInStore(store: CookieHabitStore, user: UserSettings) {
  const existingUser = store.users.find(
    (item) => item.id === user.id || item.email === user.email
  )

  if (existingUser) {
    return {
      store,
      user: existingUser,
    }
  }

  const now = new Date().toISOString()
  const storedUser: StoredUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    timezone: user.timezone || getBrowserTimezone(),
    role: user.role ?? "user",
    createdAt: now,
    updatedAt: now,
  }

  return {
    store: {
      ...store,
      users: [...store.users, storedUser],
    },
    user: storedUser,
  }
}

function habitBelongsToUser(habit: StoredHabit, user: UserSettings) {
  return habit.userId === user.id
}

function logBelongsToUser(log: StoredHabitLog, user: UserSettings) {
  return log.userId === user.id
}

function sortByNewest<T extends { createdAt?: string }>(items: T[]) {
  return [...items].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
}

function sortLogsByDate(logs: StoredHabitLog[]) {
  return [...logs].sort((a, b) => a.date.localeCompare(b.date))
}

export function validateHabitPayload(input: Partial<HabitPayload>) {
  const name = input.name?.trim() ?? ""
  const category = input.category?.trim() ?? ""
  const note = input.note?.trim() ?? ""
  const reminderDate = input.reminderDate?.trim() ?? ""
  const reminderTime = input.reminderTime?.trim() ?? ""
  const targetFrequency = input.targetFrequency
  const startDate = input.startDate?.trim() ?? ""
  const errors: Record<string, string> = {}

  if (name.length < 2) {
    errors.name = "Habit name must be at least 2 characters."
  }

  if (name.length > 80) {
    errors.name = "Habit name must be 80 characters or less."
  }

  if (category.length < 2) {
    errors.category = "Category must be at least 2 characters."
  }

  if (category.length > 40) {
    errors.category = "Category must be 40 characters or less."
  }

  if (targetFrequency !== "daily" && targetFrequency !== "weekly") {
    errors.targetFrequency = "Choose daily or weekly."
  }

  if (!isDateKey(startDate)) {
    errors.startDate = "Use a valid start date."
  }

  if (note.length > 240) {
    errors.note = "Note must be 240 characters or less."
  }

  if (reminderDate && !isDateKey(reminderDate)) {
    errors.reminderDate = "Use a valid reminder date."
  }

  if (reminderTime && !isTimeKey(reminderTime)) {
    errors.reminderTime = "Use a valid reminder time."
  }

  if ((reminderDate && !reminderTime) || (!reminderDate && reminderTime)) {
    errors.reminderTime = "Choose both reminder date and time."
  }

  return {
    data: {
      name,
      category,
      targetFrequency: targetFrequency === "weekly" ? "weekly" : "daily",
      startDate,
      note,
      reminderDate,
      reminderTime,
    } satisfies HabitPayload,
    errors,
    valid: Object.keys(errors).length === 0,
  }
}

export function validateLogPayload(input: Partial<HabitLog>) {
  const habitId = input.habitId?.trim() ?? ""
  const date = input.date?.trim() ?? ""
  const status = input.status
  const note = input.note?.trim() ?? ""
  const errors: Record<string, string> = {}

  if (!habitId) {
    errors.habitId = "Choose a valid habit."
  }

  if (!isDateKey(date)) {
    errors.date = "Use a valid log date."
  }

  if (status !== "completed" && status !== "missed") {
    errors.status = "Use completed or missed."
  }

  if (note.length > 400) {
    errors.note = "Note must be 400 characters or less."
  }

  return {
    data: {
      habitId,
      date,
      status: (status === "completed" ? "completed" : "missed") as HabitLogStatus,
      note,
    },
    errors,
    valid: Object.keys(errors).length === 0,
  }
}

export async function listHabits() {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()

  return sortByNewest(store.habits.filter((habit) => habitBelongsToUser(habit, user)))
    .map(serializeStoredHabit)
}

export async function listLogs() {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()

  return sortLogsByDate(store.logs.filter((log) => logBelongsToUser(log, user))).map(
    serializeStoredHabitLog
  )
}

export async function createHabit(payload: HabitPayload) {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()
  const { store: storeWithUser } = ensureUserInStore(store, user)
  const duplicate = storeWithUser.habits.some(
    (habit) =>
      habitBelongsToUser(habit, user) &&
      habit.startDate === payload.startDate &&
      habit.name.trim().toLowerCase() === payload.name.trim().toLowerCase()
  )

  if (duplicate) {
    throw new Error("A task with this name already exists for this date.")
  }

  const now = new Date().toISOString()
  const habit: StoredHabit = {
    id: createCookieId("habit"),
    userId: user.id,
    ...payload,
    note: payload.note ?? "",
    reminderDate: payload.reminderDate ?? "",
    reminderTime: payload.reminderTime ?? "",
    createdAt: now,
    updatedAt: now,
  }

  await writeCookieHabitStore({
    ...storeWithUser,
    habits: [habit, ...storeWithUser.habits],
  })

  return serializeStoredHabit(habit)
}

export async function updateHabit(id: string, payload: Partial<HabitPayload>) {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()
  const habit = store.habits.find(
    (item) => item.id === id && habitBelongsToUser(item, user)
  )

  if (!habit) {
    return null
  }

  const nextName = payload.name
  const nextStartDate = payload.startDate

  if (nextName && nextStartDate) {
    const duplicate = store.habits.some(
      (item) =>
        item.id !== id &&
        habitBelongsToUser(item, user) &&
        item.startDate === nextStartDate &&
        item.name.trim().toLowerCase() === nextName.trim().toLowerCase()
    )

    if (duplicate) {
      throw new Error("A task with this name already exists for this date.")
    }
  }

  const updatedHabit: StoredHabit = {
    ...habit,
    ...payload,
    note: payload.note ?? habit.note ?? "",
    reminderDate: payload.reminderDate ?? habit.reminderDate ?? "",
    reminderTime: payload.reminderTime ?? habit.reminderTime ?? "",
    updatedAt: new Date().toISOString(),
  }

  await writeCookieHabitStore({
    ...store,
    habits: store.habits.map((item) => (item.id === id ? updatedHabit : item)),
  })

  return serializeStoredHabit(updatedHabit)
}

export async function deleteHabit(id: string) {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()
  const habit = store.habits.find(
    (item) => item.id === id && habitBelongsToUser(item, user)
  )

  if (!habit) {
    return false
  }

  await writeCookieHabitStore({
    ...store,
    habits: store.habits.filter((item) => item.id !== id),
    logs: store.logs.filter((log) => log.habitId !== id),
  })

  return true
}

export async function upsertHabitLog(payload: {
  habitId: string
  date: string
  status: HabitLogStatus
  note?: string
}) {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()
  const habit = store.habits.find(
    (item) => item.id === payload.habitId && habitBelongsToUser(item, user)
  )

  if (!habit) {
    return null
  }

  const now = new Date().toISOString()
  const existingLog = store.logs.find(
    (log) =>
      logBelongsToUser(log, user) &&
      log.habitId === payload.habitId &&
      log.date === payload.date
  )
  const log: StoredHabitLog = {
    id: existingLog?.id ?? createCookieId("log"),
    userId: user.id,
    habitId: habit.id,
    date: payload.date,
    status: payload.status,
    note: payload.note ?? existingLog?.note ?? "",
    createdAt: existingLog?.createdAt ?? now,
    updatedAt: now,
  }

  await writeCookieHabitStore({
    ...store,
    logs: existingLog
      ? store.logs.map((item) => (item.id === existingLog.id ? log : item))
      : [...store.logs, log],
  })

  return serializeStoredHabitLog(log)
}

export async function getUserSettings() {
  return getCurrentUser()
}

export async function updateUserSettings(input: Partial<UserSettings>) {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()
  const { store: storeWithUser, user: storedUser } = ensureUserInStore(store, user)
  const name = input.name?.trim() || storedUser.name || "Demo User"
  const timezone = input.timezone?.trim() || storedUser.timezone || getBrowserTimezone()
  const updatedUser: StoredUser = {
    ...storedUser,
    name,
    timezone,
    updatedAt: new Date().toISOString(),
  }

  await writeCookieHabitStore({
    ...storeWithUser,
    users: storeWithUser.users.map((item) =>
      item.id === updatedUser.id ? updatedUser : item
    ),
  })

  return serializeUser(updatedUser)
}

export async function resetSampleDataForCurrentUser() {
  const user = await getCurrentUser()
  const store = await readCookieHabitStore()
  const { store: storeWithUser } = ensureUserInStore(store, user)
  const sample = createSampleData()
  const now = new Date().toISOString()
  const habitIds = new Map(
    sample.habits.map((habit) => [habit.id, createCookieId("habit")])
  )
  const habits: StoredHabit[] = sample.habits.map((habit) => ({
    ...habit,
    id: habitIds.get(habit.id) ?? createCookieId("habit"),
    userId: user.id,
    createdAt: now,
    updatedAt: now,
  }))
  const logs: StoredHabitLog[] = []

  sample.logs.forEach((log) => {
    const habitId = habitIds.get(log.habitId)

    if (!habitId) {
      return
    }

    logs.push({
      ...log,
      id: createCookieId("log"),
      userId: user.id,
      habitId,
      createdAt: now,
      updatedAt: now,
    })
  })

  await writeCookieHabitStore({
    ...storeWithUser,
    habits: [
      ...habits,
      ...storeWithUser.habits.filter((habit) => !habitBelongsToUser(habit, user)),
    ],
    logs: [
      ...logs,
      ...storeWithUser.logs.filter((log) => !logBelongsToUser(log, user)),
    ],
  })

  return {
    habits: habits.map(serializeStoredHabit),
    logs: logs.map(serializeStoredHabitLog),
    user,
  }
}
