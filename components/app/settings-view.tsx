"use client"

import * as React from "react"
import {
  CalendarDaysIcon,
  CookieIcon,
  RefreshCcwIcon,
  ShieldCheckIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { LoadingState } from "@/components/app/loading-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { getBrowserTimezone } from "@/lib/date-utils"
import { useHabitData } from "@/hooks/use-habit-data"

export function SettingsView() {
  const {
    user,
    habits,
    logs,
    isLoading,
    isSaving,
    updateUser,
    resetSampleData,
  } = useHabitData()
  const [name, setName] = React.useState<string | null>(null)
  const timezone = React.useMemo(() => getBrowserTimezone(), [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await updateUser({
        name: name ?? user?.name ?? "Demo User",
        timezone,
      })
      toast.success("Settings saved.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save settings.")
    }
  }

  async function handleResetLocalData() {
    try {
      await resetSampleData()
      toast.success("Cookie sample data reset.")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not reset sample data."
      )
    }
  }

  if (isLoading) {
    return <LoadingState />
  }

  return (
    <>
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Settings</p>
          <h2 className="text-2xl font-semibold tracking-tight">
            App preferences and storage
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Manage the demo profile, confirm timezone behavior, and see how the
            app is storing habit data.
          </p>
        </div>
        <Badge variant="secondary">Cookie mode</Badge>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>
              This demo app uses one default user so the full habit flow works
              without authentication setup.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="settings-name">Display name</FieldLabel>
                  <Input
                    id="settings-name"
                    value={name ?? user?.name ?? ""}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Demo User"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="settings-email">Email</FieldLabel>
                  <Input
                    id="settings-email"
                    value={user?.email ?? "demo@habitflow.local"}
                    disabled
                  />
                  <FieldDescription>
                    Email is fixed for the seeded demo user.
                  </FieldDescription>
                </Field>
                <Field orientation="horizontal">
                  <Switch id="settings-timezone" checked disabled />
                  <FieldContent>
                    <FieldTitle>Use local timezone</FieldTitle>
                    <FieldDescription>
                      Dates are created with your browser timezone: {timezone}.
                    </FieldDescription>
                  </FieldContent>
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save settings"}
              </Button>
            </CardFooter>
          </form>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Storage Status</CardTitle>
              <CardDescription>
                The app stores account, task, and history data in browser
                cookies through the API route handlers.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-3 rounded-lg border p-4">
                <div className="rounded-lg bg-muted p-2">
                  <CookieIcon className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium">Cookie storage</p>
                  <p className="text-sm text-muted-foreground">
                    {habits.length} habits and {logs.length} logs loaded.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => void handleResetLocalData()}
              >
                <RefreshCcwIcon data-icon="inline-start" />
                Reset cookie sample data
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Validation</CardTitle>
              <CardDescription>
                Habit creation and updates validate names, categories,
                frequency, dates, and note length before saving.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-3">
              <div className="rounded-lg bg-muted p-2">
                <ShieldCheckIcon className="size-4 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">
                Duplicate HabitLog records are prevented by updating the same
                habitId/date cookie record.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Cookie Data Model</CardTitle>
          <CardDescription>
            The full-stack data shape saved by the API route handlers.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <SchemaCard
            icon={UserIcon}
            title="User"
            fields="name, email, timezone"
          />
          <SchemaCard
            icon={CookieIcon}
            title="Habit"
            fields="name, category, targetFrequency, startDate, note"
          />
          <SchemaCard
            icon={CalendarDaysIcon}
            title="HabitLog"
            fields="habitId, date, status completed/missed"
          />
        </CardContent>
      </Card>
    </>
  )
}

function SchemaCard({
  icon: Icon,
  title,
  fields,
}: {
  icon: LucideIcon
  title: string
  fields: string
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <div className="rounded-lg bg-muted p-2">
          <Icon className="size-4 text-muted-foreground" />
        </div>
        <p className="font-medium">{title}</p>
      </div>
      <Separator />
      <p className="text-sm text-muted-foreground">{fields}</p>
    </div>
  )
}
