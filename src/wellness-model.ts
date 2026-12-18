import type { LoggedActivity } from './activity-model'
import { addDays, dateKey, meals, type Entry, type Plan } from './model'

export function weightOn(plan: Plan, day: string) {
  const nearest = Object.keys(plan.weights)
    .filter((d) => d <= day)
    .sort()
    .at(-1)
  return nearest ? plan.weights[nearest] : plan.weightKg
}

export function weightTrend(weights: Plan['weights'], end: Date) {
  const points = Object.entries(weights).sort(([a], [b]) => a.localeCompare(b))
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(end, i - 6)
    const day = dateKey(date),
      from = dateKey(addDays(date, -6))
    const values = points.filter(([d]) => d >= from && d <= day).map(([, n]) => n)
    return {
      date,
      day,
      value: weights[day],
      count: values.length,
      average: values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined,
    }
  })
}

export function weeklySuggestion(entries: Entry[], days: Set<string>) {
  const groups = new Map<string, { meal: Entry['meal']; items: Entry[]; count: number }>()
  for (const date of days)
    for (const { id: meal } of meals) {
      const items = entries.filter((e) => e.date === date && e.meal === meal && e.eaten !== undefined)
      if (!items.length) continue
      const key =
        meal +
        ':' +
        items
          .map((e) => e.foodId + '@' + e.eaten)
          .sort()
          .join(',')
      const previous = groups.get(key)
      groups.set(key, { meal, items, count: (previous?.count ?? 0) + 1 })
    }
  return [...groups.entries()].filter(([, group]) => group.count >= 2).sort(([, a], [, b]) => b.count - a.count)[0]
}

export function activityConflicts(entries: LoggedActivity[], session: LoggedActivity) {
  return entries.filter((item) => {
    if (item.id === session.id || item.date !== session.date) return false
    if (item.startedAt !== undefined && session.startedAt !== undefined) {
      return (
        item.startedAt < (session.endedAt ?? session.startedAt + session.minutes * 60_000) &&
        session.startedAt < (item.endedAt ?? item.startedAt + item.minutes * 60_000)
      )
    }
    return item.type === session.type || (!item.source && (item.type === 'custom' || session.type === 'custom'))
  })
}
