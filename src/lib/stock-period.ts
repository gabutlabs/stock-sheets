import type { StockMovement } from '@/types/stock'

export type StockPeriod = 'day' | 'week' | 'month' | 'custom'

export interface DateRange {
  start: Date
  end: Date
}

const startOfDay = (date: Date) => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

const endOfDay = (date: Date) => {
  const result = new Date(date)
  result.setHours(23, 59, 59, 999)
  return result
}

const parseLocalDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

export const toLocalDateInput = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getStockPeriodRange = (
  period: StockPeriod,
  customStart: string,
  customEnd: string,
  now = new Date(),
): DateRange | null => {
  const end = endOfDay(now)

  if (period === 'day') return { start: startOfDay(now), end }
  if (period === 'week') {
    const start = startOfDay(now)
    const daysSinceMonday = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - daysSinceMonday)
    return { start, end }
  }
  if (period === 'month') {
    const start = startOfDay(now)
    start.setDate(1)
    return { start, end }
  }

  const parsedStart = parseLocalDate(customStart)
  const parsedEnd = parseLocalDate(customEnd)
  if (!parsedStart || !parsedEnd || parsedStart > parsedEnd) return null
  return { start: startOfDay(parsedStart), end: endOfDay(parsedEnd) }
}

export const filterStockMovementsByRange = (
  movements: StockMovement[],
  range: DateRange | null,
) => {
  if (!range) return []
  const startTime = range.start.getTime()
  const endTime = range.end.getTime()
  return movements.filter((movement) => {
    const time = new Date(movement.createdAt).getTime()
    return Number.isFinite(time) && time >= startTime && time <= endTime
  })
}
