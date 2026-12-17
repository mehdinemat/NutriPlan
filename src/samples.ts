import { activeCalories, type ActivityDetails, type LoggedActivity } from './activity-model'
import { addDays, blankPlan, dateKey, type Entry, type Meal, type Plan } from './model'

const menus: Record<Meal, [string, number][][]> = {
  breakfast: [
    [['sangak', 60], ['cheese', 30], ['walnut', 10]],
    [['lentils', 220], ['lavash', 25]],
    [['omelette', 180], ['barbari', 70]],
    [['oats', 250], ['milk', 245]],
  ],
  lunch: [
    [['rice', 200], ['ghormeh', 180], ['shirazi', 120]],
    [['zereshk', 180], ['joojeh', 140]],
    [['loobia-polo', 240], ['yogurt', 150]],
    [['rice', 180], ['gheymeh', 180], ['doogh', 240]],
  ],
  dinner: [
    [['ash', 240], ['sangak', 30]],
    [['adass-polo', 200], ['salad', 180]],
    [['kotlet', 130], ['lavash', 50]],
    [['kookoo', 140], ['yogurt', 150]],
  ],
  snack: [
    [['apple', 180], ['dates', 16]],
    [['banana', 118]],
    [['orange', 130], ['pistachio', 25]],
    [['apple', 150], ['milk', 245]],
  ],
}

export const isSample = (id: string) => id.startsWith('sample-')

export function clearSamples(plan: Plan): Plan {
  return {
    ...plan,
    demo: false,
    entries: plan.entries.filter(entry => !isSample(entry.id)),
    activities: plan.activities.filter(entry => !isSample(entry.id) && !(entry.routineId && isSample(entry.routineId))),
    routines: plan.routines.filter(routine => !isSample(routine.id)),
  }
}

export function loadSamples(plan: Plan, today: Date): Plan {
  const clean = clearSamples(plan)
  const entries: Entry[] = []
  const activities: LoggedActivity[] = []
  const routine: ActivityDetails = { type: 'walk', minutes: 30 }
  const sampleRoutine = { ...routine, kcal: activeCalories(routine, 70), id: 'sample-v3-walk', startsOn: dateKey(addDays(today, -7)) }

  for (let offset = -7; offset <= 2; offset++) {
    const date = dateKey(addDays(today, offset))
    const menu = (offset + 8) % 4
    for (const meal of Object.keys(menus) as Meal[]) {
      if (clean.entries.some(entry => entry.date === date && entry.meal === meal)) continue
      const isEaten = offset < 0 || (offset === 0 && (meal === 'breakfast' || meal === 'lunch'))
      menus[meal][menu].forEach(([foodId, planned], index) => {
        entries.push({ id: `sample-v3-${date}-${meal}-${index}`, date, meal, foodId, planned, eaten: isEaten ? planned : undefined })
      })
    }
    if (offset < 0 && offset % 2 === 0) {
      activities.push({ ...sampleRoutine, id: `sample-v3-walk-${date}`, date, routineId: sampleRoutine.id })
    }
    if (offset === 0 || offset === -2 || offset === -5) {
      const swim: ActivityDetails = { type: 'swim', minutes: 20 }
      activities.push({ ...swim, kcal: activeCalories(swim, 70), id: `sample-v3-swim-${date}`, date })
    }
  }

  return {
    ...clean,
    demo: true,
    entries: [...clean.entries, ...entries],
    activities: [...clean.activities, ...activities],
    routines: [...clean.routines, sampleRoutine],
  }
}

export function starterPlan(): Plan {
  return loadSamples(blankPlan, new Date())
}
