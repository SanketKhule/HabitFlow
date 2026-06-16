import { NextResponse } from "next/server"

import {
  AuthenticationError,
  resetSampleDataForCurrentUser,
} from "@/lib/server/habit-service"

export async function POST() {
  try {
    const data = await resetSampleDataForCurrentUser()
    return NextResponse.json(data)
  } catch (error) {
    if (error instanceof AuthenticationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      { error: "Could not reset sample data right now." },
      { status: 500 }
    )
  }
}
