import { NextResponse } from "next/server"

import {
  createSessionToken,
  getSessionCookieOptions,
  getSessionUser,
  loginUser,
  registerUser,
  SESSION_COOKIE,
} from "@/lib/server/auth-service"

export async function GET() {
  try {
    const user = await getSessionUser()

    if (!user) {
      return NextResponse.json({ error: "Login required." }, { status: 401 })
    }

    return NextResponse.json({ user })
  } catch {
    return NextResponse.json(
      { error: "Could not verify your session right now." },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const mode = body.mode === "signup" ? "signup" : "login"
    const result = mode === "signup" ? await registerUser(body) : await loginUser(body)

    if (!("user" in result) || !result.user) {
      return NextResponse.json(
        { errors: result.errors, error: "Authentication failed." },
        { status: result.status }
      )
    }

    const user = result.user
    const response = NextResponse.json({ user }, { status: result.status })
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user),
      getSessionCookieOptions()
    )

    return response
  } catch {
    return NextResponse.json(
      { error: "Could not authenticate right now." },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, "", getSessionCookieOptions(0))

  return response
}
