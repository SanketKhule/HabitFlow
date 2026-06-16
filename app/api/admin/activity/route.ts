import { NextResponse } from "next/server"

import {
  AdminAuthorizationError,
  getAdminActivityOverview,
} from "@/lib/server/admin-service"

export async function GET() {
  try {
    const overview = await getAdminActivityOverview()
    return NextResponse.json(overview)
  } catch (error) {
    if (error instanceof AdminAuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    return NextResponse.json(
      { error: "Could not load admin activity." },
      { status: 500 }
    )
  }
}
