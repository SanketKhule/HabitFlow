"use client"

import * as React from "react"
import {
  CalendarDaysIcon,
  CheckCircle2Icon,
  FlameIcon,
  GaugeIcon,
  ListChecksIcon,
  TrophyIcon,
} from "lucide-react"
import { toast } from "sonner"

import { LoadingState } from "@/components/app/loading-state"
import { StatCard } from "@/components/app/stat-card"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import {
  getLogMap,
  getMonthlySummary,
  getStreakCount,
  getTodayStats,
  getTopStreak,
} from "@/lib/habit-analytics"
import { formatDateLabel, toMonthKey } from "@/lib/date-utils"
import { useHabitData } from "@/hooks/use-habit-data"

export function DashboardView() {
  const {
    habits,
    logs,
    isLoading,
    isSaving,
    saveHabitLog,
  } = useHabitData()
  const today = React.useMemo(() => new Date(), [])
  const monthKey = toMonthKey(today)
  const summary = React.useMemo(
    () => getMonthlySummary(habits, logs, monthKey, today),
    [habits, logs, monthKey, today]
  )
  const todayStats = React.useMemo(
    () => getTodayStats(habits, logs, today),
    [habits, logs, today]
  )
  const logMap = React.useMemo(() => getLogMap(logs), [logs])
  const topStreak = React.useMemo(
    () => getTopStreak(habits, logs, today),
    [habits, logs, today]
  )

  async function handleToggle(habitId: string, checked: boolean) {
    try {
      await saveHabitLog({
        habitId,
        date: todayStats.todayKey,
        status: checked ? "completed" : "missed",
      })
      toast.success(checked ? "Habit marked complete." : "Habit marked missed.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save habit.")
    }
  }

  if (isLoading) {
    return <LoadingState />
  }

  return (
    <>
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <p className="text-sm text-muted-foreground">Today</p>
            <h2 className="text-2xl font-semibold tracking-tight">
              {formatDateLabel(today)}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{todayStats.todayKey}</Badge>
            <Badge variant="outline">Cookie storage</Badge>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total habits"
          value={String(summary.totalHabits)}
          description="Active routines in your tracker."
          icon={ListChecksIcon}
        />
        <StatCard
          title="Completed today"
          value={`${summary.completedToday}/${todayStats.todaysHabits.length}`}
          description="Marked complete for the current local day."
          icon={CheckCircle2Icon}
          progress={summary.todayPercentage}
        />
        <StatCard
          title="Daily completion"
          value={`${summary.todayPercentage}%`}
          description="Today's completion percentage."
          icon={GaugeIcon}
          progress={summary.todayPercentage}
        />
        <StatCard
          title="Monthly completion"
          value={`${summary.monthlyPercentage}%`}
          description="Completed habit days over expected habit days."
          icon={CalendarDaysIcon}
          progress={summary.monthlyPercentage}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Daily Tracking</CardTitle>
            <CardDescription>
              Check off every habit you complete today. Each habit/date pair is
              saved once and updated if changed.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {todayStats.todaysHabits.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ListChecksIcon />
                  </EmptyMedia>
                  <EmptyTitle>No habits yet</EmptyTitle>
                  <EmptyDescription>
                    Add your first routine from the Habits page to start tracking.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              todayStats.todaysHabits.map((habit) => {
                const log = logMap.get(`${habit.id}:${todayStats.todayKey}`)
                const checked = log?.status === "completed"
                const streak = getStreakCount(habit, logs, today)

                return (
                  <div
                    key={habit.id}
                    className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={checked}
                        disabled={isSaving}
                        onCheckedChange={(value) =>
                          void handleToggle(habit.id, value === true)
                        }
                        aria-label={`Mark ${habit.name} as complete`}
                      />
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{habit.name}</p>
                          <Badge variant="secondary">{habit.category}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {habit.targetFrequency === "daily"
                            ? "Daily target"
                            : "Weekly target"}{" "}
                          - {streak} day streak
                        </p>
                      </div>
                    </div>
                    <Badge variant={checked ? "default" : "outline"}>
                      {checked ? "Completed" : "Pending"}
                    </Badge>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Best Habit</CardTitle>
              <CardDescription>Highest completion rate this month.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {summary.bestHabit ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-muted p-2">
                      <TrophyIcon className="size-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {summary.bestHabit.habit.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {summary.bestHabit.completed} of{" "}
                        {summary.bestHabit.expected} expected completions
                      </p>
                    </div>
                  </div>
                  <Progress value={summary.bestHabit.percentage} />
                  <Badge variant="secondary" className="w-fit">
                    {summary.bestHabit.percentage}% complete
                  </Badge>
                </>
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No monthly data</EmptyTitle>
                    <EmptyDescription>
                      Complete a habit to see your strongest routine.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Streak Leader</CardTitle>
              <CardDescription>Current longest active streak.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {topStreak?.habit ? (
                <>
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-muted p-2">
                      <FlameIcon className="size-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{topStreak.habit.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {topStreak.streak} current{" "}
                        {topStreak.habit.targetFrequency === "weekly"
                          ? "week"
                          : "day"}{" "}
                        streak
                      </p>
                    </div>
                  </div>
                  <Separator />
                  <EmptyContent className="items-start">
                    <p className="text-sm text-muted-foreground">
                      Streaks use your local date and reset when an expected
                      completion is missed.
                    </p>
                  </EmptyContent>
                </>
              ) : (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No streak yet</EmptyTitle>
                    <EmptyDescription>
                      Complete habits today to start building momentum.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  )
}
