"use client"

import * as React from "react"
import {
  CalendarIcon,
  FlameIcon,
  ListChecksIcon,
  PencilIcon,
  PlusIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { HabitForm } from "@/components/habits/habit-form"
import { LoadingState } from "@/components/app/loading-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
import { Progress } from "@/components/ui/progress"
import {
  getHabitMonthlyStat,
  getStreakCount,
} from "@/lib/habit-analytics"
import { toMonthKey } from "@/lib/date-utils"
import type { Habit, HabitPayload } from "@/lib/types"
import { useHabitData } from "@/hooks/use-habit-data"

export function HabitsView() {
  const {
    habits,
    logs,
    isLoading,
    isSaving,
    createHabit,
    updateHabit,
    deleteHabit,
  } = useHabitData()
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [editingHabit, setEditingHabit] = React.useState<Habit | null>(null)
  const [deletingHabit, setDeletingHabit] = React.useState<Habit | null>(null)
  const monthKey = toMonthKey()

  async function handleCreate(payload: HabitPayload) {
    try {
      await createHabit(payload)
      setIsCreateOpen(false)
      toast.success("Habit added.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add habit.")
    }
  }

  async function handleUpdate(payload: HabitPayload) {
    if (!editingHabit) {
      return
    }

    try {
      await updateHabit(editingHabit.id, payload)
      setEditingHabit(null)
      toast.success("Habit updated.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update habit.")
    }
  }

  async function handleDelete() {
    if (!deletingHabit) {
      return
    }

    try {
      await deleteHabit(deletingHabit.id)
      setDeletingHabit(null)
      toast.success("Habit deleted.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete habit.")
    }
  }

  if (isLoading) {
    return <LoadingState />
  }

  return (
    <>
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Habit Management</p>
          <h2 className="text-2xl font-semibold tracking-tight">
            Build routines that can survive a normal week
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Add daily or weekly habits, keep notes, and review current month
            performance for each habit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setIsCreateOpen(true)}>
            <PlusIcon data-icon="inline-start" />
            Add habit
          </Button>
        </div>
      </section>

      {habits.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ListChecksIcon />
                </EmptyMedia>
                <EmptyTitle>No habits yet</EmptyTitle>
                <EmptyDescription>
                  Create your first habit and it will appear on the daily tracker.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button onClick={() => setIsCreateOpen(true)}>
                  <PlusIcon data-icon="inline-start" />
                  Add habit
                </Button>
              </EmptyContent>
            </Empty>
          </CardContent>
        </Card>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {habits.map((habit) => {
            const stat = getHabitMonthlyStat(habit, logs, monthKey)
            const streak = getStreakCount(habit, logs)

            return (
              <Card key={habit.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="truncate">{habit.name}</CardTitle>
                      <CardDescription>{habit.category}</CardDescription>
                    </div>
                    <Badge variant="secondary">
                      {habit.targetFrequency === "daily" ? "Daily" : "Weekly"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <MiniMetric
                      icon={CalendarIcon}
                      label="Start"
                      value={habit.startDate}
                    />
                    <MiniMetric
                      icon={RepeatIcon}
                      label="Missed"
                      value={String(stat.missed)}
                    />
                    <MiniMetric
                      icon={FlameIcon}
                      label="Streak"
                      value={String(streak)}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">
                        Current month
                      </span>
                      <span className="font-medium">{stat.percentage}%</span>
                    </div>
                    <Progress value={stat.percentage} />
                    <p className="text-sm text-muted-foreground">
                      {stat.completed} completed of {stat.expected} expected
                      habit periods.
                    </p>
                  </div>
                  {habit.note ? (
                    <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                      {habit.note}
                    </p>
                  ) : null}
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditingHabit(habit)}
                  >
                    <PencilIcon data-icon="inline-start" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeletingHabit(habit)}
                  >
                    <Trash2Icon data-icon="inline-start" />
                    Delete
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </section>
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add new habit</DialogTitle>
            <DialogDescription>
              Define the routine, frequency, start date, and optional context.
            </DialogDescription>
          </DialogHeader>
          <HabitForm
            key="create-habit"
            submitLabel="Create habit"
            isSaving={isSaving}
            onCancel={() => setIsCreateOpen(false)}
            onSubmit={handleCreate}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingHabit} onOpenChange={(open) => !open && setEditingHabit(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit habit</DialogTitle>
            <DialogDescription>
              Update the details without losing existing completion history.
            </DialogDescription>
          </DialogHeader>
          <HabitForm
            key={editingHabit?.id ?? "edit-habit"}
            habit={editingHabit}
            submitLabel="Save changes"
            isSaving={isSaving}
            onCancel={() => setEditingHabit(null)}
            onSubmit={handleUpdate}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingHabit}
        onOpenChange={(open) => !open && setDeletingHabit(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this habit?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the habit and its saved completion history. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSaving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isSaving}
              onClick={() => void handleDelete()}
            >
              {isSaving ? "Deleting..." : "Delete habit"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function MiniMetric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarIcon
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border p-2">
      <Icon className="size-4 text-muted-foreground" />
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  )
}
