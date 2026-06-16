import { readCookieHabitStore } from "@/lib/server/cookie-store"

export class AdminAuthorizationError extends Error {
  constructor(message = "Admin login required.") {
    super(message)
    this.name = "AdminAuthorizationError"
  }
}

const LOCAL_ADMIN_USER = {
  id: "local-admin",
  name: "Local Admin",
  email: "admin@habitflow.local",
}

function createEmptyOverview(admin: typeof LOCAL_ADMIN_USER) {
  return {
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
    },
    dataUnavailable: false,
    warning: "",
    metrics: {
      users: 0,
      tasks: 0,
      logs: 0,
      completed: 0,
      missed: 0,
    },
    users: [],
    timeline: [],
  }
}

export async function getAdminActivityOverview() {
  const admin = LOCAL_ADMIN_USER
  const store = await readCookieHabitStore()
  const users = [...store.users].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  )
  const habits = [...store.habits].sort((a, b) =>
    (b.createdAt ?? "").localeCompare(a.createdAt ?? "")
  )
  const logs = [...store.logs].sort((a, b) =>
    (b.updatedAt ?? b.createdAt ?? "").localeCompare(a.updatedAt ?? a.createdAt ?? "")
  )

  if (users.length === 0 && habits.length === 0 && logs.length === 0) {
    return createEmptyOverview(admin)
  }

  const usersById = new Map(users.map((user) => [user.id, user]))
  const habitsById = new Map(habits.map((habit) => [habit.id, habit]))
  const completedLogs = logs.filter((log) => log.status === "completed")
  const missedLogs = logs.filter((log) => log.status === "missed")

  const userSummaries = users.map((user) => {
    const userHabits = habits.filter((habit) => habit.userId === user.id)
    const userLogs = logs.filter((log) => log.userId === user.id)
    const completed = userLogs.filter((log) => log.status === "completed").length
    const missed = userLogs.filter((log) => log.status === "missed").length

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role ?? "user",
      timezone: user.timezone,
      taskCount: userHabits.length,
      logCount: userLogs.length,
      completed,
      missed,
      joinedAt: user.createdAt,
      lastActiveAt:
        userLogs
          .map((log) => log.updatedAt ?? log.createdAt)
          .filter((date): date is string => Boolean(date))
          .sort((a, b) => b.localeCompare(a))[0] ?? "",
    }
  })

  const timeline = [
    ...users.map((user) => ({
      id: `user-${user.id}`,
      type: "user" as const,
      title: `${user.name} joined`,
      description: user.email,
      userName: user.name,
      userEmail: user.email,
      date: user.createdAt,
      status: user.role ?? "user",
    })),
    ...habits.map((habit) => {
      const owner = usersById.get(habit.userId)

      return {
        id: `habit-${habit.id}`,
        type: "task" as const,
        title: `${habit.name} created`,
        description: `${habit.category} task starting ${habit.startDate}`,
        userName: owner?.name ?? "Unknown user",
        userEmail: owner?.email ?? "",
        date: habit.createdAt ?? "",
        status: habit.targetFrequency,
      }
    }),
    ...logs.map((log) => {
      const habit = habitsById.get(log.habitId)
      const owner = usersById.get(log.userId)

      return {
        id: `log-${log.id}`,
        type: "log" as const,
        title: `${habit?.name ?? "Task"} ${log.status}`,
        description: `${log.date}${log.note ? ` - ${log.note}` : ""}`,
        userName: owner?.name ?? "Unknown user",
        userEmail: owner?.email ?? "",
        date: log.updatedAt ?? log.createdAt ?? "",
        status: log.status,
      }
    }),
  ]
    .filter((item) => item.date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 80)

  return {
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
    },
    dataUnavailable: false,
    warning: "",
    metrics: {
      users: users.length,
      tasks: habits.length,
      logs: logs.length,
      completed: completedLogs.length,
      missed: missedLogs.length,
    },
    users: userSummaries,
    timeline,
  }
}
