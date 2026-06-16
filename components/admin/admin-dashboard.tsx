"use client"

import * as React from "react"
import { motion } from "framer-motion"
import {
  ActivityIcon,
  CheckCircle2Icon,
  ClockIcon,
  ListChecksIcon,
  ShieldCheckIcon,
  UserIcon,
  UsersIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"

type AdminMetric = {
  users: number
  tasks: number
  logs: number
  completed: number
  missed: number
}

type AdminUserSummary = {
  id: string
  name: string
  email: string
  role: "user" | "admin"
  timezone: string
  taskCount: number
  logCount: number
  completed: number
  missed: number
  joinedAt: string
  lastActiveAt: string
}

type AdminTimelineItem = {
  id: string
  type: "user" | "task" | "log"
  title: string
  description: string
  userName: string
  userEmail: string
  date: string
  status: string
}

type AdminOverview = {
  admin: {
    id: string
    name: string
    email: string
  }
  dataUnavailable?: boolean
  warning?: string
  metrics: AdminMetric
  users: AdminUserSummary[]
  timeline: AdminTimelineItem[]
}

export function AdminDashboard() {
  const [overview, setOverview] = React.useState<AdminOverview | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState("")

  React.useEffect(() => {
    let isActive = true

    async function loadOverview() {
      try {
        const response = await fetch("/api/admin/activity", {
          cache: "no-store",
        })

        const body = await response.json()

        if (!response.ok) {
          throw new Error(body.error ?? "Could not load admin dashboard.")
        }

        if (isActive) {
          setOverview(body)
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not load admin dashboard."

        if (isActive) {
          setLoadError(message)
        }

        toast.error(message)
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadOverview()

    return () => {
      isActive = false
    }
  }, [])

  if (isLoading) {
    return <AdminDashboardLoading />
  }

  if (!overview) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <Empty className="rounded-lg border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldCheckIcon />
            </EmptyMedia>
            <EmptyTitle>Admin data unavailable</EmptyTitle>
            <EmptyDescription>
              {loadError || "Try logging in again."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </main>
    )
  }

  const completionTotal = overview.metrics.completed + overview.metrics.missed
  const completionRate =
    completionTotal === 0
      ? 0
      : Math.round((overview.metrics.completed / completionTotal) * 100)

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheckIcon />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">Admin Dashboard</p>
              <p className="truncate text-sm text-muted-foreground">
                {overview.admin.email}
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="w-fit">
            No login required
          </Badge>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"
        >
          <MetricCard icon={UsersIcon} label="Users" value={overview.metrics.users} />
          <MetricCard
            icon={ListChecksIcon}
            label="Tasks"
            value={overview.metrics.tasks}
          />
          <MetricCard icon={ActivityIcon} label="Logs" value={overview.metrics.logs} />
          <MetricCard
            icon={CheckCircle2Icon}
            label="Completed"
            value={overview.metrics.completed}
          />
          <MetricCard
            icon={XCircleIcon}
            label="Missed"
            value={overview.metrics.missed}
          />
        </motion.section>

        {overview.dataUnavailable ? (
          <Card>
            <CardHeader>
              <CardTitle>Logged in as admin</CardTitle>
              <CardDescription>
                {overview.warning ??
                  "Live activity data is unavailable right now."}
              </CardDescription>
              <CardAction>
                <Badge variant="secondary">Session active</Badge>
              </CardAction>
            </CardHeader>
          </Card>
        ) : null}

        <section className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <Card>
            <CardHeader>
              <CardTitle>All Users</CardTitle>
              <CardDescription>
                Every account with task and activity totals.
              </CardDescription>
              <CardAction>
                <Badge variant="secondary">{overview.users.length} accounts</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {overview.users.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No users</EmptyTitle>
                    <EmptyDescription>No activity has been created yet.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                overview.users.map((user) => (
                  <UserActivityRow key={user.id} user={user} />
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Completion Health</CardTitle>
              <CardDescription>
                Completed versus missed task logs across the whole app.
              </CardDescription>
              <CardAction>
                <Badge>{completionRate}%</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Completion rate</p>
                    <p className="text-3xl font-semibold">{completionRate}%</p>
                  </div>
                  <Badge variant="secondary">
                    {overview.metrics.completed}/{completionTotal}
                  </Badge>
                </div>
                <Progress value={completionRate} className="mt-4" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <MiniAdminStat
                  icon={CheckCircle2Icon}
                  label="Completed logs"
                  value={overview.metrics.completed}
                />
                <MiniAdminStat
                  icon={XCircleIcon}
                  label="Missed logs"
                  value={overview.metrics.missed}
                />
              </div>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>All Activity</CardTitle>
            <CardDescription>
              Latest profiles, task creation, and date-wise completion logs.
            </CardDescription>
            <CardAction>
              <Badge variant="outline">{overview.timeline.length} latest</Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {overview.timeline.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ActivityIcon />
                  </EmptyMedia>
                  <EmptyTitle>No activity yet</EmptyTitle>
                  <EmptyDescription>
                    User actions will appear here as they happen.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              overview.timeline.map((item) => (
                <ActivityTimelineRow key={item.id} item={item} />
              ))
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UsersIcon
  label: string
  value: number
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardDescription>{label}</CardDescription>
          <CardTitle className="text-2xl">{value}</CardTitle>
        </div>
        <div className="rounded-lg bg-muted p-2">
          <Icon className="size-4 text-muted-foreground" />
        </div>
      </CardHeader>
    </Card>
  )
}

function UserActivityRow({ user }: { user: AdminUserSummary }) {
  const total = user.completed + user.missed
  const percentage = total === 0 ? 0 : Math.round((user.completed / total) * 100)

  return (
    <div className="rounded-lg border p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-medium">{user.name}</p>
            <Badge variant={user.role === "admin" ? "default" : "secondary"}>
              {user.role}
            </Badge>
          </div>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <p className="truncate text-sm text-muted-foreground">{user.timezone}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{user.taskCount} tasks</Badge>
          <Badge variant="outline">{user.logCount} logs</Badge>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">User completion</span>
          <span className="font-medium">{percentage}%</span>
        </div>
        <Progress value={percentage} />
      </div>
    </div>
  )
}

function MiniAdminStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CheckCircle2Icon
  label: string
  value: number
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-4">
      <div className="rounded-lg bg-muted p-2">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
      </div>
    </div>
  )
}

function ActivityTimelineRow({ item }: { item: AdminTimelineItem }) {
  const Icon =
    item.type === "user" ? UserIcon : item.type === "task" ? ListChecksIcon : ClockIcon

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 gap-3">
        <div className="rounded-lg bg-muted p-2">
          <Icon className="size-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-medium">{item.title}</p>
            <Badge variant={item.status === "completed" ? "default" : "outline"}>
              {item.status}
            </Badge>
          </div>
          <p className="truncate text-sm text-muted-foreground">
            {item.userName} {item.userEmail ? `- ${item.userEmail}` : ""}
          </p>
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {item.description}
          </p>
        </div>
      </div>
      <p className="shrink-0 text-sm text-muted-foreground">
        {new Intl.DateTimeFormat(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(item.date))}
      </p>
    </div>
  )
}

function AdminDashboardLoading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-lg" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-8 w-12" />
            </CardHeader>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    </main>
  )
}
