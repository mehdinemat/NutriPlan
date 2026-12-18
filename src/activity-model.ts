export const activityTypes = [
  { id: 'walk', label: 'پیاده‌روی', icon: 'map-pin', met: 3.8 },
  { id: 'swim', label: 'شنا', icon: 'droplet', met: 5.8 },
  { id: 'cycle', label: 'دوچرخه‌سواری', icon: 'navigation', met: 4 },
  { id: 'run', label: 'دویدن', icon: 'wind', met: 7.5 },
  { id: 'strength', label: 'تمرین قدرتی', icon: 'zap', met: 3.5 },
  { id: 'custom', label: 'فعالیت دیگر', icon: 'plus', met: undefined },
] as const

export type ActivityType = typeof activityTypes[number]['id']

export type ActivityDetails = {
  type: ActivityType
  minutes: number
  name?: string
  kcal?: number
}

export type LoggedActivity = ActivityDetails & {
  id: string
  date: string
  routineId?: string
  weightAtLog?: number | null
  startedAt?: number
  endedAt?: number
  source?: string
}

export type ActivityRoutine = ActivityDetails & {
  id: string
  startsOn: string
  stopsOn?: string
}

export function activityType(id: ActivityType) {
  return activityTypes.find(type => type.id === id) ?? activityTypes[5]
}

export function activityTitle(activity: ActivityDetails) {
  return activity.name ?? activityType(activity.type).label
}

export function activeCalories(details: ActivityDetails & {weightAtLog?:number|null}, weightKg?: number) {
  const weight = details.weightAtLog === undefined ? weightKg : details.weightAtLog ?? undefined
  if (details.type === 'custom') return details.kcal
  const met = activityType(details.type).met
  if (weight === undefined || met === undefined) return details.kcal

  // Subtract one MET so the estimate represents energy above rest.
  return Math.round((met - 1) * 3.5 * weight / 200 * details.minutes)
}

export function activityTotals(entries: LoggedActivity[], weightKg?: number) {
  return entries.reduce((result, entry) => {
    const kcal = activeCalories(entry, weightKg)
    result.minutes += entry.minutes
    result.kcal += kcal ?? 0
    result.unknown += kcal === undefined ? 1 : 0
    return result
  }, { minutes: 0, kcal: 0, unknown: 0 })
}

export function pendingRoutines(routines: ActivityRoutine[], entries: LoggedActivity[], date: string) {
  return routines.filter(routine => routine.startsOn <= date && (!routine.stopsOn || date < routine.stopsOn)
    && !entries.some(entry => entry.routineId === routine.id))
}
