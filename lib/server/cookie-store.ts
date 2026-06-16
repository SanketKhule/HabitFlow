import crypto from "crypto"
import { cookies } from "next/headers"

import type { Habit, HabitLog, UserSettings } from "@/lib/types"

const STORE_COOKIE_PREFIX = "habitflow_store"
const STORE_PARTS_COOKIE = `${STORE_COOKIE_PREFIX}_parts`
const STORE_CHUNK_SIZE = 3000
const STORE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

export type StoredUser = UserSettings & {
  passwordHash?: string
  createdAt: string
  updatedAt: string
}

export type StoredHabit = Habit & {
  userId: string
}

export type StoredHabitLog = HabitLog & {
  userId: string
}

export type CookieHabitStore = {
  version: 1
  users: StoredUser[]
  habits: StoredHabit[]
  logs: StoredHabitLog[]
}

const cookieOptions = {
  httpOnly: true,
  maxAge: STORE_MAX_AGE_SECONDS,
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
}

function emptyStore(): CookieHabitStore {
  return {
    version: 1,
    users: [],
    habits: [],
    logs: [],
  }
}

function chunkCookieName(index: number) {
  return `${STORE_COOKIE_PREFIX}_${index}`
}

function encodeStore(store: CookieHabitStore) {
  return Buffer.from(JSON.stringify(store), "utf8").toString("base64url")
}

function decodeStore(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as unknown
}

function normalizeStore(value: unknown): CookieHabitStore {
  if (!value || typeof value !== "object") {
    return emptyStore()
  }

  const store = value as Partial<CookieHabitStore>

  return {
    version: 1,
    users: Array.isArray(store.users) ? store.users : [],
    habits: Array.isArray(store.habits) ? store.habits : [],
    logs: Array.isArray(store.logs) ? store.logs : [],
  }
}

export function createCookieId(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`
}

export function serializeStoredUser(user: StoredUser): UserSettings {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    role: user.role === "admin" ? "admin" : "user",
  }
}

export function serializeStoredHabit(habit: StoredHabit): Habit {
  return {
    id: habit.id,
    name: habit.name,
    category: habit.category,
    targetFrequency: habit.targetFrequency,
    startDate: habit.startDate,
    note: habit.note ?? "",
    reminderDate: habit.reminderDate ?? "",
    reminderTime: habit.reminderTime ?? "",
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
  }
}

export function serializeStoredHabitLog(log: StoredHabitLog): HabitLog {
  return {
    id: log.id,
    habitId: log.habitId,
    date: log.date,
    status: log.status,
    note: log.note ?? "",
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  }
}

export async function readCookieHabitStore() {
  const cookieStore = await cookies()
  const chunkCount = Number.parseInt(
    cookieStore.get(STORE_PARTS_COOKIE)?.value ?? "0",
    10
  )

  if (!Number.isFinite(chunkCount) || chunkCount <= 0) {
    return emptyStore()
  }

  const encoded = Array.from({ length: chunkCount }, (_, index) => {
    return cookieStore.get(chunkCookieName(index))?.value ?? ""
  }).join("")

  if (!encoded) {
    return emptyStore()
  }

  try {
    return normalizeStore(decodeStore(encoded))
  } catch {
    return emptyStore()
  }
}

export async function writeCookieHabitStore(store: CookieHabitStore) {
  const cookieStore = await cookies()
  const previousChunkCount = Number.parseInt(
    cookieStore.get(STORE_PARTS_COOKIE)?.value ?? "0",
    10
  )
  const normalizedStore = normalizeStore(store)
  const encoded = encodeStore(normalizedStore)
  const chunks = encoded.match(new RegExp(`.{1,${STORE_CHUNK_SIZE}}`, "g")) ?? [""]

  cookieStore.set(STORE_PARTS_COOKIE, String(chunks.length), cookieOptions)

  chunks.forEach((chunk, index) => {
    cookieStore.set(chunkCookieName(index), chunk, cookieOptions)
  })

  if (Number.isFinite(previousChunkCount)) {
    for (let index = chunks.length; index < previousChunkCount; index += 1) {
      cookieStore.set(chunkCookieName(index), "", {
        ...cookieOptions,
        maxAge: 0,
      })
    }
  }

  return normalizedStore
}

export async function updateCookieHabitStore(
  updater: (store: CookieHabitStore) => CookieHabitStore
) {
  const store = await readCookieHabitStore()
  const nextStore = updater(store)

  return writeCookieHabitStore(nextStore)
}
