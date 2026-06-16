import crypto from "crypto"
import { cookies } from "next/headers"
import bcrypt from "bcryptjs"

import {
  createCookieId,
  readCookieHabitStore,
  serializeStoredUser,
  writeCookieHabitStore,
  type StoredUser,
} from "@/lib/server/cookie-store"
import type { UserSettings } from "@/lib/types"

export const SESSION_COOKIE = "habitflow_session"
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30
const BCRYPT_ROUNDS = 12
export const ADMIN_EMAIL = "sanketkhule@gmail.com"
export const ADMIN_LOGIN_ID = "admin"
const ADMIN_PASSWORD_HASH =
  "$2b$12$D.TEA0C9SZbHi9JkKUiiFuxPZvwxg3iyNeMXfMwyXJ1ToP23XVwa."
const LOCAL_ADMIN_USER: UserSettings = {
  id: "local-admin",
  name: "Sanket Khule",
  email: ADMIN_EMAIL,
  timezone: "UTC",
  role: "admin",
}

type SessionPayload = {
  userId: string
  email: string
  name?: string
  timezone?: string
  role?: UserSettings["role"]
  expiresAt: number
}

export type AuthInput = {
  name?: string
  email?: string
  password?: string
}

export type AuthValidation = {
  data: {
    name: string
    email: string
    password: string
  }
  errors: Record<string, string>
  valid: boolean
}

function base64Url(input: Buffer | string) {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "")
}

function fromBase64Url(input: string) {
  const base64 = input.replaceAll("-", "+").replaceAll("_", "/")
  return Buffer.from(base64, "base64")
}

function getSessionSecret() {
  const secret = process.env.JWT_KEY ?? process.env.SESSION_SECRET

  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("Missing JWT_KEY or SESSION_SECRET environment variable.")
  }

  return secret ?? "habitflow-development-session-secret"
}

function sign(value: string) {
  return base64Url(
    crypto.createHmac("sha256", getSessionSecret()).update(value).digest()
  )
}

export function createSessionToken(user: UserSettings) {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    timezone: user.timezone,
    role: user.role ?? "user",
    expiresAt: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  }
  const encodedPayload = base64Url(JSON.stringify(payload))

  return `${encodedPayload}.${sign(encodedPayload)}`
}

export function verifySessionToken(token?: string) {
  if (!token) {
    return null
  }

  const [encodedPayload, signature] = token.split(".")

  if (!encodedPayload || !signature) {
    return null
  }

  const expected = sign(encodedPayload)
  const expectedBuffer = Buffer.from(expected)
  const signatureBuffer = Buffer.from(signature)

  if (
    expectedBuffer.length !== signatureBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, signatureBuffer)
  ) {
    return null
  }

  try {
    const payload = JSON.parse(
      fromBase64Url(encodedPayload).toString("utf8")
    ) as SessionPayload

    if (!payload.userId || !payload.email || payload.expiresAt < Date.now()) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    maxAge,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  }
}

export function serializeAuthUser(user: StoredUser): UserSettings {
  return serializeStoredUser(user)
}

async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

function isAdminSession(session: SessionPayload) {
  return session.email === ADMIN_EMAIL && session.role === "admin"
}

function getAdminUserFromSession(session?: SessionPayload): UserSettings {
  return {
    ...LOCAL_ADMIN_USER,
    id: session?.userId ?? LOCAL_ADMIN_USER.id,
    name: session?.name ?? LOCAL_ADMIN_USER.name,
    timezone: session?.timezone ?? LOCAL_ADMIN_USER.timezone,
  }
}

async function getSessionPayloadFromCookie() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value

  return verifySessionToken(token)
}

function verifyLegacyScryptPassword(password: string, storedHash: string) {
  const [method, salt, hash] = storedHash.split("$")

  if (method !== "scrypt" || !salt || !hash) {
    return false
  }

  const expected = Buffer.from(hash, "hex")
  const actual = crypto.scryptSync(password, salt, 64)

  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

async function verifyPassword(password: string, storedHash: string) {
  if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$")) {
    return bcrypt.compare(password, storedHash)
  }

  return verifyLegacyScryptPassword(password, storedHash)
}

export function validateAuthInput(input: AuthInput, mode: "login" | "signup") {
  const name = input.name?.trim() ?? ""
  const email = input.email?.trim().toLowerCase() ?? ""
  const password = input.password ?? ""
  const errors: Record<string, string> = {}

  if (mode === "signup" && name.length < 2) {
    errors.name = "Enter at least 2 characters."
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address."
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters."
  }

  return {
    data: {
      name: name || email.split("@")[0] || "Habit Tracker User",
      email,
      password,
    },
    errors,
    valid: Object.keys(errors).length === 0,
  } satisfies AuthValidation
}

function normalizeAdminIdentifier(identifier?: string) {
  const value = identifier?.trim().toLowerCase() ?? ""

  return value === ADMIN_LOGIN_ID ? ADMIN_EMAIL : value
}

function validateAdminAuthInput(input: AuthInput) {
  const identifier = input.email?.trim().toLowerCase() ?? ""
  const email = normalizeAdminIdentifier(identifier)
  const password = input.password ?? ""
  const errors: Record<string, string> = {}

  if (!identifier) {
    errors.email = "Enter admin ID or email."
  } else if (email !== ADMIN_EMAIL && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid admin ID or email."
  }

  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters."
  }

  return {
    data: {
      name: "Sanket Khule",
      email,
      password,
    },
    errors,
    valid: Object.keys(errors).length === 0,
  } satisfies AuthValidation
}

export async function registerUser(input: AuthInput) {
  const validation = validateAuthInput(input, "signup")

  if (!validation.valid) {
    return { errors: validation.errors, status: 400 as const }
  }

  const store = await readCookieHabitStore()
  const existingUser = store.users.find(
    (user) => user.email.toLowerCase() === validation.data.email
  )

  if (existingUser) {
    return {
      errors: { email: "An account already exists for this email." },
      status: 409 as const,
    }
  }

  const now = new Date().toISOString()
  const user: StoredUser = {
    id: createCookieId("user"),
    name: validation.data.name,
    email: validation.data.email,
    timezone: "UTC",
    role: "user",
    passwordHash: await hashPassword(validation.data.password),
    createdAt: now,
    updatedAt: now,
  }

  await writeCookieHabitStore({
    ...store,
    users: [...store.users, user],
  })

  return { user: serializeAuthUser(user), status: 201 as const }
}

export async function ensureAdminUser() {
  const store = await readCookieHabitStore()
  const now = new Date().toISOString()
  const existingAdmin = store.users.find((user) => user.email === ADMIN_EMAIL)
  const admin: StoredUser = {
    id: existingAdmin?.id ?? LOCAL_ADMIN_USER.id,
    name: existingAdmin?.name ?? LOCAL_ADMIN_USER.name,
    email: ADMIN_EMAIL,
    timezone: existingAdmin?.timezone ?? LOCAL_ADMIN_USER.timezone,
    role: "admin",
    passwordHash: ADMIN_PASSWORD_HASH,
    createdAt: existingAdmin?.createdAt ?? now,
    updatedAt: now,
  }

  await writeCookieHabitStore({
    ...store,
    users: existingAdmin
      ? store.users.map((user) => (user.id === existingAdmin.id ? admin : user))
      : [...store.users, admin],
  })

  return admin
}

export async function loginUser(input: AuthInput) {
  const validation = validateAuthInput(input, "login")

  if (!validation.valid) {
    return { errors: validation.errors, status: 400 as const }
  }

  if (validation.data.email === ADMIN_EMAIL) {
    await ensureAdminUser()
  }

  const store = await readCookieHabitStore()
  const user = store.users.find(
    (item) => item.email.toLowerCase() === validation.data.email
  )

  if (
    !user?.passwordHash ||
    !(await verifyPassword(validation.data.password, user.passwordHash))
  ) {
    return {
      errors: { email: "Email or password is incorrect." },
      status: 401 as const,
    }
  }

  if (!user.passwordHash.startsWith("$2")) {
    const updatedUser = {
      ...user,
      passwordHash: await hashPassword(validation.data.password),
      updatedAt: new Date().toISOString(),
    }

    await writeCookieHabitStore({
      ...store,
      users: store.users.map((item) =>
        item.id === updatedUser.id ? updatedUser : item
      ),
    })

    return { user: serializeAuthUser(updatedUser), status: 200 as const }
  }

  return { user: serializeAuthUser(user), status: 200 as const }
}

export async function loginAdminUser(input: AuthInput) {
  const validation = validateAdminAuthInput(input)

  if (!validation.valid) {
    return { errors: validation.errors, status: 400 as const }
  }

  if (validation.data.email === ADMIN_EMAIL) {
    const passwordMatches = await bcrypt.compare(
      validation.data.password,
      ADMIN_PASSWORD_HASH
    )

    if (!passwordMatches) {
      return {
        errors: { email: "Email or password is incorrect." },
        status: 401 as const,
      }
    }

    const admin = await ensureAdminUser()
    return { user: serializeAuthUser(admin), status: 200 as const }
  }

  const result = await loginUser({
    ...input,
    email: validation.data.email,
  })

  if (!("user" in result) || !result.user) {
    return result
  }

  if (result.user.role !== "admin") {
    return {
      errors: { email: "Admin access is required." },
      status: 403 as const,
    }
  }

  return result
}

export async function getSessionUser() {
  const session = await getSessionPayloadFromCookie()

  if (!session) {
    return null
  }

  const store = await readCookieHabitStore()
  const storedUser = store.users.find(
    (user) => user.id === session.userId || user.email === session.email
  )

  if (storedUser) {
    return serializeAuthUser(storedUser)
  }

  if (isAdminSession(session)) {
    return getAdminUserFromSession(session)
  }

  return {
    id: session.userId,
    name: session.name ?? session.email.split("@")[0] ?? "Habit Tracker User",
    email: session.email,
    timezone: session.timezone ?? "UTC",
    role: session.role ?? "user",
  } satisfies UserSettings
}

export async function getAdminSessionUser() {
  const session = await getSessionPayloadFromCookie()

  if (!session) {
    return null
  }

  if (isAdminSession(session)) {
    return getAdminUserFromSession(session)
  }

  const store = await readCookieHabitStore()
  const user = store.users.find(
    (item) => item.id === session.userId || item.email === session.email
  )

  if (!user || user.role !== "admin") {
    return null
  }

  return serializeAuthUser(user)
}
