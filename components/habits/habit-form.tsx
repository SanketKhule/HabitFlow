"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { isDateKey, isTimeKey, toDateKey } from "@/lib/date-utils"
import type { Habit, HabitFrequency, HabitPayload } from "@/lib/types"

const frequencyItems = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
]

type HabitFormProps = {
  habit?: Habit | null
  isSaving?: boolean
  submitLabel: string
  onCancel?: () => void
  onSubmit: (payload: HabitPayload) => Promise<void>
}

type HabitFormErrors = Partial<Record<keyof HabitPayload, string>>

function getInitialForm(habit?: Habit | null): HabitPayload {
  return {
    name: habit?.name ?? "",
    category: habit?.category ?? "",
    targetFrequency: habit?.targetFrequency ?? "daily",
    startDate: habit?.startDate ?? toDateKey(),
    note: habit?.note ?? "",
    reminderDate: habit?.reminderDate ?? "",
    reminderTime: habit?.reminderTime ?? "",
  }
}

function validateForm(form: HabitPayload) {
  const errors: HabitFormErrors = {}

  if (form.name.trim().length < 2) {
    errors.name = "Enter at least 2 characters."
  }

  if (form.category.trim().length < 2) {
    errors.category = "Enter a category."
  }

  if (!form.startDate) {
    errors.startDate = "Choose a start date."
  }

  if (form.reminderDate && !isDateKey(form.reminderDate)) {
    errors.reminderDate = "Choose a valid reminder date."
  }

  if (form.reminderTime && !isTimeKey(form.reminderTime)) {
    errors.reminderTime = "Choose a valid reminder time."
  }

  if (
    (form.reminderDate && !form.reminderTime) ||
    (!form.reminderDate && form.reminderTime)
  ) {
    errors.reminderTime = "Choose both reminder date and time."
  }

  if (form.note && form.note.length > 240) {
    errors.note = "Keep the note under 240 characters."
  }

  return errors
}

export function HabitForm({
  habit,
  isSaving = false,
  submitLabel,
  onCancel,
  onSubmit,
}: HabitFormProps) {
  const [form, setForm] = React.useState<HabitPayload>(() => getInitialForm(habit))
  const [errors, setErrors] = React.useState<HabitFormErrors>({})

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateForm(form)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    await onSubmit({
      ...form,
      name: form.name.trim(),
      category: form.category.trim(),
      note: form.note?.trim(),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <FieldGroup>
        <Field data-invalid={errors.name ? true : undefined}>
          <FieldLabel htmlFor="habit-name">Habit name</FieldLabel>
          <Input
            id="habit-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Morning walk"
            aria-invalid={errors.name ? true : undefined}
          />
          <FieldError>{errors.name}</FieldError>
        </Field>

        <Field data-invalid={errors.category ? true : undefined}>
          <FieldLabel htmlFor="habit-category">Category</FieldLabel>
          <Input
            id="habit-category"
            value={form.category}
            onChange={(event) =>
              setForm((current) => ({ ...current, category: event.target.value }))
            }
            placeholder="Health"
            aria-invalid={errors.category ? true : undefined}
          />
          <FieldError>{errors.category}</FieldError>
        </Field>

        <Field data-invalid={errors.targetFrequency ? true : undefined}>
          <FieldLabel id="habit-frequency">Target frequency</FieldLabel>
          <Select
            items={frequencyItems}
            value={form.targetFrequency}
            onValueChange={(value) =>
              setForm((current) => ({
                ...current,
                targetFrequency: value as HabitFrequency,
              }))
            }
          >
            <SelectTrigger
              className="w-full"
              aria-labelledby="habit-frequency"
              aria-invalid={errors.targetFrequency ? true : undefined}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {frequencyItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Daily habits are expected every day. Weekly habits count once per week.
          </FieldDescription>
          <FieldError>{errors.targetFrequency}</FieldError>
        </Field>

        <Field data-invalid={errors.startDate ? true : undefined}>
          <FieldLabel htmlFor="habit-start-date">Start date</FieldLabel>
          <Input
            id="habit-start-date"
            type="date"
            value={form.startDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, startDate: event.target.value }))
            }
            aria-invalid={errors.startDate ? true : undefined}
          />
          <FieldError>{errors.startDate}</FieldError>
        </Field>

        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={errors.reminderDate ? true : undefined}>
            <FieldLabel htmlFor="habit-reminder-date">Reminder date</FieldLabel>
            <Input
              id="habit-reminder-date"
              type="date"
              value={form.reminderDate}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  reminderDate: event.target.value,
                }))
              }
              aria-invalid={errors.reminderDate ? true : undefined}
            />
            <FieldError>{errors.reminderDate}</FieldError>
          </Field>

          <Field data-invalid={errors.reminderTime ? true : undefined}>
            <FieldLabel htmlFor="habit-reminder-time">Reminder time</FieldLabel>
            <Input
              id="habit-reminder-time"
              type="time"
              value={form.reminderTime}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  reminderTime: event.target.value,
                }))
              }
              aria-invalid={errors.reminderTime ? true : undefined}
            />
            <FieldError>{errors.reminderTime}</FieldError>
          </Field>
        </FieldGroup>

        <Field data-invalid={errors.note ? true : undefined}>
          <FieldLabel htmlFor="habit-note">Optional note</FieldLabel>
          <Textarea
            id="habit-note"
            value={form.note}
            onChange={(event) =>
              setForm((current) => ({ ...current, note: event.target.value }))
            }
            placeholder="Add context, target details, or reminders."
            aria-invalid={errors.note ? true : undefined}
          />
          <FieldError>{errors.note}</FieldError>
        </Field>
      </FieldGroup>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  )
}
