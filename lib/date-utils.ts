const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MONTH_KEY_PATTERN = /^\d{4}-\d{2}$/
const TIME_KEY_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

export function padDatePart(value: number) {
  return String(value).padStart(2, "0")
}

export function toDateKey(date = new Date()) {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`
}

export function toMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}`
}

export function isDateKey(value: string) {
  return DATE_KEY_PATTERN.test(value) && !Number.isNaN(parseDateKey(value).getTime())
}

export function isMonthKey(value: string) {
  return MONTH_KEY_PATTERN.test(value) && !Number.isNaN(parseMonthKey(value).getTime())
}

export function isTimeKey(value: string) {
  return TIME_KEY_PATTERN.test(value)
}

export function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function parseMonthKey(value: string) {
  const [year, month] = value.split("-").map(Number)
  return new Date(year, month - 1, 1)
}

export function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function addMonths(date: Date, months: number) {
  const next = new Date(date)
  next.setMonth(next.getMonth() + months)
  return next
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

export function startOfWeek(date: Date) {
  const next = new Date(date)
  const mondayOffset = (next.getDay() + 6) % 7
  next.setDate(next.getDate() - mondayOffset)
  return next
}

export function endOfWeek(date: Date) {
  return addDays(startOfWeek(date), 6)
}

export function maxDate(...dates: Date[]) {
  return new Date(Math.max(...dates.map((date) => date.getTime())))
}

export function minDate(...dates: Date[]) {
  return new Date(Math.min(...dates.map((date) => date.getTime())))
}

export function eachDate(start: Date, end: Date) {
  const dates: Date[] = []
  let cursor = new Date(start)

  while (cursor <= end) {
    dates.push(new Date(cursor))
    cursor = addDays(cursor, 1)
  }

  return dates
}

export function formatDateLabel(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

export function formatShortDateLabel(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date)
}

export function formatDayName(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
  }).format(date)
}

export function getMonthLimit(monthKey: string, today = new Date()) {
  const monthStart = parseMonthKey(monthKey)
  const monthEnd = endOfMonth(monthStart)
  const todayStart = parseDateKey(toDateKey(today))

  if (monthStart > todayStart) {
    return {
      monthStart,
      monthEnd,
      limit: addDays(monthStart, -1),
    }
  }

  return {
    monthStart,
    monthEnd,
    limit: minDate(monthEnd, todayStart),
  }
}

export function getBrowserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local timezone"
}
