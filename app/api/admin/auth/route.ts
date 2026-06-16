import { NextResponse } from "next/server"

import {
  createSessionToken,
  getAdminSessionUser,
  getSessionCookieOptions,
  loginAdminUser,
  SESSION_COOKIE,
} from "@/lib/server/auth-service"

export async function GET() {
  try {
    const admin = await getAdminSessionUser()

    if (!admin) {
      return NextResponse.json(
        { error: "Admin login required." },
        { status: 401 }
      )
    }

    return NextResponse.json({ user: admin })
  } catch {
    return NextResponse.json(
      { error: "Could not verify admin session." },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const result = await loginAdminUser(body)

    if (!("user" in result) || !result.user) {
      return NextResponse.json(
        { errors: result.errors, error: "Admin authentication failed." },
        { status: result.status }
      )
    }

    const response = NextResponse.json({ user: result.user }, { status: 200 })
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(result.user),
      getSessionCookieOptions()
    )

    return response
  } catch (error) {
    console.error("Admin authentication failed", error)
    return NextResponse.json(
      { error: "Could not authenticate admin right now." },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(SESSION_COOKIE, "", getSessionCookieOptions(0))

  return response
}
