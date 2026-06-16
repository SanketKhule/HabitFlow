import { NextResponse } from "next/server"

import {
  AuthenticationError,
  listLogs,
  upsertHabitLog,
  validateLogPayload,
} from "@/lib/server/habit-service"

export async function GET() {
  try {
    const logs = await listLogs()
    return NextResponse.json({ logs })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      {
        error: "Could not load task history right now.",
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validation = validateLogPayload(body)

    if (!validation.valid) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 })
    }

    const log = await upsertHabitLog(validation.data)

    if (!log) {
      return NextResponse.json({ error: "Habit not found." }, { status: 404 })
    }

    return NextResponse.json({ log })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      { error: "Could not save habit completion right now." },
      { status: 500 }
    )
  }
}
