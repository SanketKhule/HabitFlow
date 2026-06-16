export type HabitFrequency = "daily" | "weekly"

export type HabitLogStatus = "completed" | "missed"

export type Habit = {
  id: string
  name: string
  category: string
  targetFrequency: HabitFrequency
  startDate: string
  note?: string
  reminderDate?: string
  reminderTime?: string
  createdAt?: string
  updatedAt?: string
}

export type HabitLog = {
  id: string
  habitId: string
  date: string
  status: HabitLogStatus
  note?: string
  createdAt?: string
  updatedAt?: string
}

export type UserSettings = {
  id: string
  name: string
  email: string
  timezone: string
  role?: "user" | "admin"
}

export type HabitPayload = {
  name: string
  category: string
  targetFrequency: HabitFrequency
  startDate: string
  note?: string
  reminderDate?: string
  reminderTime?: string
}

export type HabitLogPayload = {
  habitId: string
  date: string
  status: HabitLogStatus
  note?: string
}
