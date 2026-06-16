import { NextResponse } from "next/server"

import {
  AuthenticationError,
  deleteHabit,
  updateHabit,
  validateHabitPayload,
} from "@/lib/server/habit-service"

type HabitRouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(request: Request, context: HabitRouteContext) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const validation = validateHabitPayload(body)

    if (!validation.valid) {
      return NextResponse.json({ errors: validation.errors }, { status: 400 })
    }

    const habit = await updateHabit(id, validation.data)

    if (!habit) {
      return NextResponse.json({ error: "Habit not found." }, { status: 404 })
    }

    return NextResponse.json({ habit })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    if (error instanceof Error && error.message.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }

    return NextResponse.json(
      { error: "Could not update habit right now." },
      { status: 500 }
    )
  }
}

export async function DELETE(_request: Request, context: HabitRouteContext) {
  try {
    const { id } = await context.params
    const deleted = await deleteHabit(id)

    if (!deleted) {
      return NextResponse.json({ error: "Habit not found." }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      { error: "Could not delete habit right now." },
      { status: 500 }
    )
  }
}
