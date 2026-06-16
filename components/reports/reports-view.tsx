"use client"

import * as React from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts"
import {
  BarChart3Icon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  TrophyIcon,
  XCircleIcon,
} from "lucide-react"

import { LoadingState } from "@/components/app/loading-state"
import { StatCard } from "@/components/app/stat-card"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  getCompletedHistoryDates,
  getDailyProgressData,
  getHabitBarData,
  getMissedHistoryDates,
  getMonthName,
  getMonthlySummary,
  getPartialHistoryDates,
  getWeeklyProgressData,
} from "@/lib/habit-analytics"
import { parseMonthKey, toMonthKey } from "@/lib/date-utils"
import { useHabitData } from "@/hooks/use-habit-data"

const monthlyLineConfig = {
  percentage: {
    label: "Completion",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

const habitBarConfig = {
  percentage: {
    label: "Habit completion",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

const weeklyConfig = {
  completed: {
    label: "Completed",
    color: "var(--chart-1)",
  },
  missed: {
    label: "Missed",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig

export function ReportsView() {
  const { habits, logs, isLoading } = useHabitData()
  const [month, setMonth] = React.useState(() => toMonthKey())
  const summary = React.useMemo(
    () => getMonthlySummary(habits, logs, month),
    [habits, logs, month]
  )
  const dailyProgress = React.useMemo(
    () => getDailyProgressData(habits, logs, month),
    [habits, logs, month]
  )
  const habitBars = React.useMemo(
    () => getHabitBarData(habits, logs, month),
    [habits, logs, month]
  )
  const weeklyProgress = React.useMemo(
    () => getWeeklyProgressData(habits, logs, month),
    [habits, logs, month]
  )
  const completedDates = React.useMemo(
    () => getCompletedHistoryDates(habits, logs, month),
    [habits, logs, month]
  )
  const partialDates = React.useMemo(
    () => getPartialHistoryDates(habits, logs, month),
    [habits, logs, month]
  )
  const missedDates = React.useMemo(
    () => getMissedHistoryDates(habits, logs, month),
    [habits, logs, month]
  )
  if (isLoading) {
    return <LoadingState />
  }

  return (
    <>
      <section className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Reports</p>
          <h2 className="text-2xl font-semibold tracking-tight">
            {getMonthName(month)} performance
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Review monthly completion, habit-wise percentages, weekly progress,
            and the days you completed or missed.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value || toMonthKey())}
            className="w-full sm:w-44"
            aria-label="Filter reports by month"
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Overall monthly"
          value={`${summary.monthlyPercentage}%`}
          description="Completed habit periods over expected periods."
          icon={BarChart3Icon}
          progress={summary.monthlyPercentage}
        />
        <StatCard
          title="Completed"
          value={String(summary.overallCompleted)}
          description="All completed expected habit periods."
          icon={CheckCircle2Icon}
        />
        <StatCard
          title="Missed"
          value={String(summary.overallMissed)}
          description="Expected periods without completion."
          icon={XCircleIcon}
        />
        <StatCard
          title="Best habit"
          value={summary.bestHabit?.habit.name ?? "None yet"}
          description={
            summary.bestHabit
              ? `${summary.bestHabit.percentage}% completion this month.`
              : "Complete a habit to select a leader."
          }
          icon={TrophyIcon}
          progress={summary.bestHabit?.percentage}
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <ChartCard
          title="Monthly Progress"
          description="Daily completion percentage for the selected month."
          empty={dailyProgress.length === 0}
        >
          <ChartContainer config={monthlyLineConfig} className="h-72 w-full">
            <LineChart data={dailyProgress} margin={{ left: 8, right: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                width={32}
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value}%`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey="percentage"
                type="monotone"
                stroke="var(--color-percentage)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard
          title="Habit-wise Percentage"
          description="Each habit's monthly completion percentage."
          empty={habitBars.length === 0}
        >
          <ChartContainer config={habitBarConfig} className="h-72 w-full">
            <BarChart data={habitBars} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value}%`}
              />
              <YAxis
                dataKey="habit"
                type="category"
                tickLine={false}
                axisLine={false}
                width={92}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="percentage"
                fill="var(--color-percentage)"
                radius={4}
              />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <ChartCard
          title="Weekly Completion"
          description="Completed versus missed habit periods by week."
          empty={weeklyProgress.length === 0}
        >
          <ChartContainer config={weeklyConfig} className="h-72 w-full">
            <BarChart data={weeklyProgress}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="week" tickLine={false} axisLine={false} />
              <YAxis width={32} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="completed"
                stackId="week"
                fill="var(--color-completed)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="missed"
                stackId="week"
                fill="var(--color-missed)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </ChartCard>

        <Card>
          <CardHeader>
            <CardTitle>Completed vs Missed</CardTitle>
            <CardDescription>
              Month-to-date balance of all expected habit periods.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">Completion ratio</p>
                <p className="text-3xl font-semibold">
                  {summary.monthlyPercentage}%
                </p>
              </div>
              <Badge variant="secondary">
                {summary.overallCompleted}/{summary.overallExpected} completed
              </Badge>
            </div>
            <Progress value={summary.monthlyPercentage} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-semibold">
                  {summary.overallCompleted}
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm text-muted-foreground">Missed</p>
                <p className="text-2xl font-semibold">{summary.overallMissed}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Calendar History</CardTitle>
            <CardDescription>
              Filled days completed every expected habit. Muted days missed all
              expected habits.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <Calendar
              mode="single"
              month={parseMonthKey(month)}
              onMonthChange={(date) => setMonth(toMonthKey(date))}
              modifiers={{
                completed: completedDates,
                partial: partialDates,
                missed: missedDates,
              }}
              modifiersClassNames={{
                completed:
                  "[&>button]:bg-primary [&>button]:text-primary-foreground",
                partial:
                  "[&>button]:bg-secondary [&>button]:text-secondary-foreground",
                missed: "[&>button]:bg-muted [&>button]:text-muted-foreground",
              }}
            />
            <div className="flex flex-wrap justify-center gap-2">
              <Badge>Complete</Badge>
              <Badge variant="secondary">Partial</Badge>
              <Badge variant="outline">Missed</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Habit-wise Results</CardTitle>
            <CardDescription>
              Detailed completion, missed count, and percentage for each habit.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {summary.habitStats.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CalendarDaysIcon />
                  </EmptyMedia>
                  <EmptyTitle>No report rows</EmptyTitle>
                  <EmptyDescription>
                    Add habits and complete them to populate this table.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              summary.habitStats.map((item) => (
                <div key={item.habit.id} className="rounded-lg border p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.habit.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.completed} completed, {item.missed} missed,{" "}
                        {item.expected} expected
                      </p>
                    </div>
                    <Badge variant="secondary">{item.percentage}%</Badge>
                  </div>
                  <Progress value={item.percentage} className="mt-3" />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </>
  )
}

function ChartCard({
  title,
  description,
  empty,
  children,
}: {
  title: string
  description: string
  empty: boolean
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {empty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BarChart3Icon />
              </EmptyMedia>
              <EmptyTitle>No chart data</EmptyTitle>
              <EmptyDescription>
                This month does not have expected habit periods yet.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  )
}
