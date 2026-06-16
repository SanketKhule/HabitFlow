import { NextResponse } from "next/server"

import {
  AuthenticationError,
  createHabit,
  listHabits,
  validateHabitPayload,
} from "@/lib/server/habit-service"

export async function GET() {
  try {
    const habits = await listHabits()
    return NextResponse.json({ habits })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      {
        error: "Could not load tasks right now.",
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validation = validateHabitPayload(body)

    if (!validation.valid) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 })
    }

    const habit = await createHabit(validation.data)
    return NextResponse.json({ habit }, { status: 201 })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    if (error instanceof Error && error.message.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }

    return NextResponse.json(
      { error: "Could not create habit right now." },
      { status: 500 }
    )
  }
}
