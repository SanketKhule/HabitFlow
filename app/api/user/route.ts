import { NextResponse } from "next/server"

import {
  AuthenticationError,
  getUserSettings,
  updateUserSettings,
} from "@/lib/server/habit-service"

export async function GET() {
  try {
    const user = await getUserSettings()
    return NextResponse.json({ user })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      {
        error: "Could not load profile right now.",
      },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const user = await updateUserSettings(body)
    return NextResponse.json({ user })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      { error: "Could not update settings right now." },
      { status: 500 }
    )
  }
}
