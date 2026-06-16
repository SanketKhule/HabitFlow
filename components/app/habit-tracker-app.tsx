"use client"

import * as React from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  BarChart3Icon,
  BellIcon,
  CalendarCheck2Icon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  ClockIcon,
  FlameIcon,
  HistoryIcon,
  PencilIcon,
  PlusIcon,
  StickyNoteIcon,
  Trash2Icon,
  UserCircleIcon,
  XCircleIcon,
} from "lucide-react"
import { PolarAngleAxis, RadialBar, RadialBarChart } from "recharts"
import { toast } from "sonner"

import { HabitForm } from "@/components/habits/habit-form"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useHabitData } from "@/hooks/use-habit-data"
import {
  addDays,
  formatDateLabel,
  formatDayName,
  formatShortDateLabel,
  parseDateKey,
  toDateKey,
  toMonthKey,
} from "@/lib/date-utils"
import {
  getCalendarHistory,
  getDayStats,
  getHabitMonthlyStat,
  getLogMap,
  getMonthlySummary,
  getStreakCount,
  getTopStreak,
} from "@/lib/habit-analytics"
import type { Habit, HabitLog, HabitLogPayload, HabitPayload } from "@/lib/types"
import { cn } from "@/lib/utils"

type HabitData = ReturnType<typeof useHabitData>

export function HabitTrackerApp() {
  const data = useHabitData()

  if (data.isLoading) {
    return <TrackerLoading />
  }

  return <TrackerWorkspace data={data} />
}

function TrackerWorkspace({ data }: { data: HabitData }) {
  const {
    habits,
    logs,
    user,
    isSaving,
    createHabit,
    updateHabit,
    deleteHabit,
    saveHabitLog,
  } = data
  const [activeDate, setActiveDate] = React.useState(() => parseDateKey(toDateKey()))
  const [isAddOpen, setIsAddOpen] = React.useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = React.useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [editingHabit, setEditingHabit] = React.useState<Habit | null>(null)
  const [deletingHabit, setDeletingHabit] = React.useState<Habit | null>(null)
  const autoAdvancedDateRef = React.useRef<string | null>(null)
  const reminder = useReminderNotifications(habits)

  const activeDateKey = toDateKey(activeDate)
  const activeMonthKey = toMonthKey(activeDate)
  const dayStats = React.useMemo(
    () => getDayStats(habits, logs, activeDate),
    [habits, logs, activeDate]
  )
  const logMap = React.useMemo(() => getLogMap(logs), [logs])
  const monthlySummary = React.useMemo(
    () => getMonthlySummary(habits, logs, activeMonthKey, activeDate),
    [habits, logs, activeMonthKey, activeDate]
  )
  const topStreak = React.useMemo(
    () => getTopStreak(habits, logs, activeDate),
    [habits, logs, activeDate]
  )
  const isToday = activeDateKey === toDateKey()
  const dayComplete =
    dayStats.todaysHabits.length > 0 &&
    dayStats.completedToday === dayStats.todaysHabits.length

  React.useEffect(() => {
    if (!isToday || !dayComplete || autoAdvancedDateRef.current === activeDateKey) {
      return
    }

    autoAdvancedDateRef.current = activeDateKey
    const nextDate = addDays(activeDate, 1)
    setActiveDate(nextDate)
    toast.success("Today's routine is complete.", {
      description: `${formatDayName(nextDate)} is open now.`,
    })
  }, [activeDate, activeDateKey, dayComplete, isToday])

  async function handleCreate(payload: HabitPayload) {
    try {
      await createHabit(payload)
      setIsAddOpen(false)
      toast.success("Task added.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add task.")
    }
  }

  async function handleUpdate(payload: HabitPayload) {
    if (!editingHabit) {
      return
    }

    try {
      await updateHabit(editingHabit.id, payload)
      setEditingHabit(null)
      toast.success("Task updated.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update task.")
    }
  }

  async function handleDelete(habit: Habit | null) {
    if (!habit) {
      return
    }

    try {
      await deleteHabit(habit.id)
      setDeletingHabit(null)
      setIsDeleteOpen(false)
      toast.success("Task deleted.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete task.")
    }
  }

  async function handleSaveLog(payload: HabitLogPayload) {
    await saveHabitLog(payload)
  }

  async function handleToggle(habit: Habit, checked: boolean, note: string) {
    try {
      await handleSaveLog({
        habitId: habit.id,
        date: activeDateKey,
        status: checked ? "completed" : "missed",
        note,
      })
      toast.success(checked ? "Task completed." : "Task marked incomplete.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save task.")
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <TrackerNavbar
        userName={user?.name ?? "Profile"}
        onAdd={() => setIsAddOpen(true)}
        onDelete={() => setIsDeleteOpen(true)}
        onHistory={() => setIsHistoryOpen(true)}
        onNotify={reminder.requestPermission}
        notificationPermission={reminder.permission}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]"
        >
          <DailyTaskList
            dateKey={activeDateKey}
            habits={dayStats.todaysHabits}
            logs={logs}
            logMap={logMap}
            isSaving={isSaving}
            onToggle={handleToggle}
            onSaveNote={handleSaveLog}
            onEdit={setEditingHabit}
            onDelete={setDeletingHabit}
            onAdd={() => setIsAddOpen(true)}
          />

          <DatePanel
            activeDate={activeDate}
            setActiveDate={setActiveDate}
            dayStats={dayStats}
            topStreak={topStreak}
          />
        </motion.section>

        <MonthlyProgressPanel
          summary={monthlySummary}
          habits={habits}
          logs={logs}
          monthKey={activeMonthKey}
        />
      </main>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add task</DialogTitle>
            <DialogDescription>
              Create a date-wise routine item with optional notes and reminders.
            </DialogDescription>
          </DialogHeader>
          <HabitForm
            submitLabel="Add task"
            isSaving={isSaving}
            onCancel={() => setIsAddOpen(false)}
            onSubmit={handleCreate}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingHabit} onOpenChange={(open) => !open && setEditingHabit(null)}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit task</DialogTitle>
            <DialogDescription>
              Update the task without changing its saved history.
            </DialogDescription>
          </DialogHeader>
          <HabitForm
            key={editingHabit?.id ?? "edit-task"}
            habit={editingHabit}
            submitLabel="Save task"
            isSaving={isSaving}
            onCancel={() => setEditingHabit(null)}
            onSubmit={handleUpdate}
          />
        </DialogContent>
      </Dialog>

      <DeleteTaskDialog
        open={isDeleteOpen}
        habits={habits}
        isSaving={isSaving}
        onOpenChange={setIsDeleteOpen}
        onDelete={(habit) => void handleDelete(habit)}
      />

      <AlertDialog
        open={!!deletingHabit}
        onOpenChange={(open) => !open && setDeletingHabit(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>
              The task and its saved history will be removed permanently.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isSaving}
              onClick={() => void handleDelete(deletingHabit)}
            >
              Delete task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <HistorySheet
        key={activeDateKey}
        open={isHistoryOpen}
        onOpenChange={setIsHistoryOpen}
        habits={habits}
        logs={logs}
        activeDate={activeDate}
        setActiveDate={setActiveDate}
      />
    </div>
  )
}

function TrackerNavbar({
  userName,
  notificationPermission,
  onAdd,
  onDelete,
  onHistory,
  onNotify,
}: {
  userName: string
  notificationPermission: NotificationPermission | "unsupported"
  onAdd: () => void
  onDelete: () => void
  onHistory: () => void
  onNotify: () => void
}) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <CalendarCheck2Icon />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">Habit Tracker</p>
              <p className="truncate text-sm text-muted-foreground">
                Daily routine workspace
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
          <NavAction label="Add Task" icon={PlusIcon} onClick={onAdd} />
          <NavAction
            label="Delete Task"
            icon={Trash2Icon}
            variant="outline"
            onClick={onDelete}
          />
          <NavAction
            label="History"
            icon={HistoryIcon}
            variant="outline"
            onClick={onHistory}
          />
          <NavAction
            label={
              notificationPermission === "granted"
                ? "Notifications On"
                : "Notifications"
            }
            icon={BellIcon}
            variant="outline"
            onClick={onNotify}
          />
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="min-w-0 justify-start"
                  aria-label="Profile"
                >
                  <UserCircleIcon data-icon="inline-start" />
                  <span className="hidden max-w-28 truncate xl:inline">{userName}</span>
                </Button>
              }
            />
            <TooltipContent>Local profile</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </header>
  )
}

function NavAction({
  label,
  icon: Icon,
  variant = "default",
  onClick,
}: {
  label: string
  icon: typeof PlusIcon
  variant?: "default" | "outline" | "ghost"
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={variant}
            className="w-full sm:w-auto"
            onClick={onClick}
            aria-label={label}
          >
            <Icon data-icon="inline-start" />
            <span className="hidden lg:inline">{label}</span>
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function DailyTaskList({
  dateKey,
  habits,
  logs,
  logMap,
  isSaving,
  onToggle,
  onSaveNote,
  onEdit,
  onDelete,
  onAdd,
}: {
  dateKey: string
  habits: Habit[]
  logs: HabitLog[]
  logMap: Map<string, HabitLog>
  isSaving: boolean
  onToggle: (habit: Habit, checked: boolean, note: string) => Promise<void>
  onSaveNote: (payload: HabitLogPayload) => Promise<void>
  onEdit: (habit: Habit) => void
  onDelete: (habit: Habit) => void
  onAdd: () => void
}) {
  return (
    <Card className="min-h-[34rem]">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle>Daily Tasks</CardTitle>
            <CardDescription>{dateKey}</CardDescription>
          </div>
          <Badge variant="secondary">{habits.length} active</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {habits.length === 0 ? (
          <Empty className="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarDaysIcon />
              </EmptyMedia>
              <EmptyTitle>No tasks for this date</EmptyTitle>
              <EmptyDescription>
                Add a task to start tracking this routine.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={onAdd}>
                <PlusIcon data-icon="inline-start" />
                Add Task
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <AnimatePresence initial={false}>
            {habits.map((habit) => {
              const log = logMap.get(`${habit.id}:${dateKey}`)

              return (
                <motion.div
                  key={`${habit.id}-${dateKey}`}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                >
                  <DailyTaskCard
                    habit={habit}
                    log={log}
                    dateKey={dateKey}
                    logs={logs}
                    isSaving={isSaving}
                    onToggle={onToggle}
                    onSaveNote={onSaveNote}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
      </CardContent>
    </Card>
  )
}

function DailyTaskCard({
  habit,
  log,
  dateKey,
  logs,
  isSaving,
  onToggle,
  onSaveNote,
  onEdit,
  onDelete,
}: {
  habit: Habit
  log?: HabitLog
  dateKey: string
  logs: HabitLog[]
  isSaving: boolean
  onToggle: (habit: Habit, checked: boolean, note: string) => Promise<void>
  onSaveNote: (payload: HabitLogPayload) => Promise<void>
  onEdit: (habit: Habit) => void
  onDelete: (habit: Habit) => void
}) {
  const savedNote = log?.note ?? ""
  const [note, setNote] = React.useState(savedNote)
  const [isNoteSaving, setIsNoteSaving] = React.useState(false)
  const savedNoteRef = React.useRef(savedNote)
  const checked = log?.status === "completed"
  const streak = getStreakCount(habit, logs)

  React.useEffect(() => {
    if (note === savedNoteRef.current) {
      return
    }

    const timer = window.setTimeout(() => {
      setIsNoteSaving(true)
      void onSaveNote({
        habitId: habit.id,
        date: dateKey,
        status: log?.status ?? "missed",
        note,
      })
        .then(() => {
          savedNoteRef.current = note
        })
        .catch((error) => {
          toast.error(
            error instanceof Error ? error.message : "Could not auto-save note."
          )
        })
        .finally(() => setIsNoteSaving(false))
    }, 700)

    return () => window.clearTimeout(timer)
  }, [dateKey, habit.id, log?.status, note, onSaveNote])

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-lg border p-4 transition-colors",
        checked && "bg-secondary/40"
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <Checkbox
            checked={checked}
            disabled={isSaving}
            onCheckedChange={(value) => void onToggle(habit, value === true, note)}
            aria-label={`Mark ${habit.name} complete`}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-medium">{habit.name}</p>
              <Badge variant={checked ? "default" : "outline"}>
                {checked ? "Completed" : "Pending"}
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CircleIcon className="size-3" />
                {habit.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <FlameIcon className="size-3" />
                {streak} streak
              </span>
              {habit.reminderDate && habit.reminderTime ? (
                <span className="inline-flex items-center gap-1">
                  <ClockIcon className="size-3" />
                  {habit.reminderDate} {habit.reminderTime}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => onEdit(habit)}
            aria-label={`Edit ${habit.name}`}
          >
            <PencilIcon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => onDelete(habit)}
            aria-label={`Delete ${habit.name}`}
          >
            <Trash2Icon />
          </Button>
        </div>
      </div>

      {habit.note ? (
        <div className="flex gap-2 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          <StickyNoteIcon className="mt-0.5 size-4" />
          <p>{habit.note}</p>
        </div>
      ) : null}

      <Field>
        <FieldLabel htmlFor={`note-${habit.id}-${dateKey}`}>Day note</FieldLabel>
        <Textarea
          id={`note-${habit.id}-${dateKey}`}
          value={note}
          maxLength={400}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Notes for this date"
        />
        <p className="text-xs text-muted-foreground">
          {isNoteSaving ? "Saving..." : `${note.length}/400`}
        </p>
      </Field>
    </div>
  )
}

function DatePanel({
  activeDate,
  setActiveDate,
  dayStats,
  topStreak,
}: {
  activeDate: Date
  setActiveDate: (date: Date) => void
  dayStats: ReturnType<typeof getDayStats>
  topStreak?: ReturnType<typeof getTopStreak>
}) {
  const missed = Math.max(dayStats.todaysHabits.length - dayStats.completedToday, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Date & Day</CardTitle>
        <CardDescription>{formatDateLabel(activeDate)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => setActiveDate(addDays(activeDate, -1))}
            aria-label="Previous day"
          >
            <ChevronLeftIcon />
          </Button>
          <div className="min-w-0 text-center">
            <p className="text-3xl font-semibold">{formatDayName(activeDate)}</p>
            <p className="text-sm text-muted-foreground">
              {formatShortDateLabel(activeDate)}
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => setActiveDate(addDays(activeDate, 1))}
            aria-label="Next day"
          >
            <ChevronRightIcon />
          </Button>
        </div>

        <Field>
          <FieldLabel htmlFor="active-date">Selected date</FieldLabel>
          <Input
            id="active-date"
            type="date"
            value={toDateKey(activeDate)}
            onChange={(event) => {
              if (event.target.value) {
                setActiveDate(parseDateKey(event.target.value))
              }
            }}
          />
        </Field>

        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Daily completion</p>
              <p className="text-3xl font-semibold">{dayStats.todayPercentage}%</p>
            </div>
            <Badge variant="secondary">
              {dayStats.completedToday}/{dayStats.todaysHabits.length}
            </Badge>
          </div>
          <Progress value={dayStats.todayPercentage} className="mt-4" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <MiniStat
            icon={CheckCircle2Icon}
            label="Completed"
            value={String(dayStats.completedToday)}
          />
          <MiniStat icon={XCircleIcon} label="Missed" value={String(missed)} />
          <MiniStat
            icon={FlameIcon}
            label="Top streak"
            value={String(topStreak?.streak ?? 0)}
          />
          <MiniStat
            icon={CalendarDaysIcon}
            label="Tasks"
            value={String(dayStats.todaysHabits.length)}
          />
        </div>
      </CardContent>
    </Card>
  )
}

function MiniStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CheckCircle2Icon
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <div className="rounded-lg bg-muted p-2">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-muted-foreground">{label}</p>
        <p className="truncate text-lg font-semibold">{value}</p>
      </div>
    </div>
  )
}

function MonthlyProgressPanel({
  summary,
  habits,
  logs,
  monthKey,
}: {
  summary: ReturnType<typeof getMonthlySummary>
  habits: Habit[]
  logs: HabitLog[]
  monthKey: string
}) {
  const chartData = React.useMemo(
    () => [{ name: "Completed", value: summary.monthlyPercentage }],
    [summary.monthlyPercentage]
  )

  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card>
        <CardHeader>
          <CardTitle>Monthly Progress</CardTitle>
          <CardDescription>{monthKey}</CardDescription>
          <CardAction>
            <Badge variant="secondary">
              {summary.overallCompleted}/{summary.overallExpected}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="relative size-56">
              <RadialBarChart
                width={224}
                height={224}
                innerRadius="72%"
                outerRadius="100%"
                data={chartData}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis
                  type="number"
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <RadialBar
                  dataKey="value"
                  background
                  cornerRadius={10}
                  fill="var(--chart-1)"
                />
              </RadialBarChart>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-4xl font-semibold">
                  {summary.monthlyPercentage}%
                </p>
                <p className="text-sm text-muted-foreground">complete</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Badge>
                <CheckCircle2Icon data-icon="inline-start" />
                {summary.overallCompleted} completed
              </Badge>
              <Badge variant="outline">
                <XCircleIcon data-icon="inline-start" />
                {summary.overallMissed} missed
              </Badge>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {habits.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <BarChart3Icon />
                  </EmptyMedia>
                  <EmptyTitle>No monthly data</EmptyTitle>
                  <EmptyDescription>
                    Add tasks to build monthly progress.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              habits.map((habit) => {
                const stat = getHabitMonthlyStat(habit, logs, monthKey)

                return (
                  <div key={habit.id} className="rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{habit.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {stat.completed} completed, {stat.missed} missed
                        </p>
                      </div>
                      <Badge variant="secondary">{stat.percentage}%</Badge>
                    </div>
                    <Progress value={stat.percentage} className="mt-3" />
                  </div>
                )
              })
            )}
          </div>
        </CardContent>
      </Card>
    </motion.section>
  )
}

function HistorySheet({
  open,
  onOpenChange,
  habits,
  logs,
  activeDate,
  setActiveDate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  habits: Habit[]
  logs: HabitLog[]
  activeDate: Date
  setActiveDate: (date: Date) => void
}) {
  const [historyDate, setHistoryDate] = React.useState(activeDate)
  const monthKey = toMonthKey(historyDate)
  const selectedStats = React.useMemo(
    () => getDayStats(habits, logs, historyDate),
    [habits, logs, historyDate]
  )
  const logMap = React.useMemo(() => getLogMap(logs), [logs])
  const calendarHistory = React.useMemo(
    () => getCalendarHistory(habits, logs, monthKey),
    [habits, logs, monthKey]
  )
  const completedDates = calendarHistory
    .filter((day) => day.expected > 0 && day.completed === day.expected)
    .map((day) => day.date)
  const partialDates = calendarHistory
    .filter((day) => day.completed > 0 && day.completed < day.expected)
    .map((day) => day.date)
  const missedDates = calendarHistory
    .filter((day) => day.expected > 0 && day.completed === 0)
    .map((day) => day.date)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>History</SheetTitle>
          <SheetDescription>
            Calendar view, task-wise history, and completed versus missed counts.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-4 px-4 pb-6">
          <Card>
            <CardHeader>
              <CardTitle>Calendar</CardTitle>
              <CardDescription>{monthKey}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <Calendar
                mode="single"
                selected={historyDate}
                month={historyDate}
                onSelect={(date) => date && setHistoryDate(date)}
                onMonthChange={setHistoryDate}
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
            <CardFooter className="justify-end">
              <Button
                type="button"
                onClick={() => {
                  setActiveDate(historyDate)
                  onOpenChange(false)
                }}
              >
                <CalendarDaysIcon data-icon="inline-start" />
                Open Date
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{formatDateLabel(historyDate)}</CardTitle>
              <CardDescription>
                {selectedStats.todayPercentage}% daily completion
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {selectedStats.todaysHabits.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No tasks tracked</EmptyTitle>
                    <EmptyDescription>No saved routine for this date.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                selectedStats.todaysHabits.map((habit) => {
                  const log = logMap.get(`${habit.id}:${toDateKey(historyDate)}`)
                  const completed = log?.status === "completed"

                  return (
                    <div key={habit.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{habit.name}</p>
                          {log?.note ? (
                            <p className="truncate text-sm text-muted-foreground">
                              {log.note}
                            </p>
                          ) : null}
                        </div>
                        <Badge variant={completed ? "default" : "outline"}>
                          {completed ? "Completed" : "Missed"}
                        </Badge>
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Task-wise History</CardTitle>
              <CardDescription>{monthKey}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {habits.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No task history</EmptyTitle>
                    <EmptyDescription>Add tasks to collect history.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                habits.map((habit) => {
                  const stat = getHabitMonthlyStat(habit, logs, monthKey)

                  return (
                    <div key={habit.id} className="rounded-lg border p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{habit.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {stat.completed} completed, {stat.missed} missed
                          </p>
                        </div>
                        <Badge variant="secondary">{stat.percentage}%</Badge>
                      </div>
                      <Progress value={stat.percentage} className="mt-3" />
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </div>
      </SheetContent>
    </Sheet>
  )
}

function DeleteTaskDialog({
  open,
  habits,
  isSaving,
  onOpenChange,
  onDelete,
}: {
  open: boolean
  habits: Habit[]
  isSaving: boolean
  onOpenChange: (open: boolean) => void
  onDelete: (habit: Habit) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Delete task</DialogTitle>
          <DialogDescription>Select a task to remove from the tracker.</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-96 flex-col gap-2 overflow-y-auto">
          {habits.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No tasks</EmptyTitle>
                <EmptyDescription>There are no tasks to delete.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            habits.map((habit) => (
              <div
                key={habit.id}
                className="flex items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{habit.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {habit.category} - {habit.startDate}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => onDelete(habit)}
                >
                  <Trash2Icon data-icon="inline-start" />
                  Delete
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function useReminderNotifications(habits: Habit[]) {
  const [permission, setPermission] = React.useState<
    NotificationPermission | "unsupported"
  >(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported"
    }

    return Notification.permission
  })

  const requestPermission = React.useCallback(() => {
    if (!("Notification" in window)) {
      setPermission("unsupported")
      toast.error("Browser notifications are not supported here.")
      return
    }

    void Notification.requestPermission().then((nextPermission) => {
      setPermission(nextPermission)

      if (nextPermission === "granted") {
        toast.success("Browser notifications enabled.")
      } else {
        toast.info("In-app reminders will still appear.")
      }
    })
  }, [])

  React.useEffect(() => {
    const checkReminders = () => {
      const now = new Date()
      const dateKey = toDateKey(now)
      const timeKey = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`

      habits.forEach((habit) => {
        if (habit.reminderDate !== dateKey || habit.reminderTime !== timeKey) {
          return
        }

        const sentKey = `habitflow-reminder-${habit.id}-${dateKey}-${timeKey}`

        if (window.localStorage.getItem(sentKey)) {
          return
        }

        window.localStorage.setItem(sentKey, "sent")
        toast.info(`Reminder: ${habit.name}`, {
          description: habit.note || "Scheduled task reminder.",
        })

        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Habit Tracker Reminder", {
            body: habit.name,
          })
        }
      })
    }

    checkReminders()
    const interval = window.setInterval(checkReminders, 30_000)

    return () => window.clearInterval(interval)
  }, [habits])

  return {
    permission,
    requestPermission,
  }
}

function TrackerLoading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-lg" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full" />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-28" />
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
