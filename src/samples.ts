import { recipeFood, type Recipe } from './kitchen-model'
import { activeCalories, type ActivityDetails, type LoggedActivity } from './activity-model'
import { addDays, blankPlan, foods, dateKey, type Entry, type Meal, type Plan } from './model'

const menus: Record<Meal, [string, number][][]> = {
  breakfast: [
    [
      ['sangak', 60],
      ['cheese', 30],
      ['walnut', 10],
    ],
    [
      ['lentils', 220],
      ['lavash', 25],
    ],
    [
      ['omelette', 180],
      ['barbari', 70],
    ],
    [
      ['oats', 250],
      ['milk', 245],
    ],
  ],
  lunch: [
    [
      ['rice', 200],
      ['ghormeh', 180],
      ['shirazi', 120],
    ],
    [
      ['zereshk', 180],
      ['joojeh', 140],
    ],
    [
      ['loobia-polo', 240],
      ['yogurt', 150],
    ],
    [
      ['rice', 180],
      ['gheymeh', 180],
      ['doogh', 240],
    ],
  ],
  dinner: [
    [
      ['ash', 240],
      ['sangak', 30],
    ],
    [
      ['adass-polo', 200],
      ['salad', 180],
    ],
    [
      ['kotlet', 130],
      ['lavash', 50],
    ],
    [
      ['kookoo', 140],
      ['yogurt', 150],
    ],
  ],
  snack: [
    [
      ['apple', 180],
      ['dates', 16],
    ],
    [['banana', 118]],
    [
      ['orange', 130],
      ['pistachio', 25],
    ],
    [
      ['apple', 150],
      ['milk', 245],
    ],
  ],
}

const studio: Record<Meal, [string, number][]> = {
  breakfast: [['avo', 200]],
  lunch: [['bowl', 420]],
  snack: [['oats', 220]],
  dinner: [['pasta', 240]],
}

export const isSample = (id: string) => id.startsWith('sample-')

export function clearSamples(plan: Plan): Plan {
  return {
    ...plan,
    demo: false,
    sampleWater: {},
    entries: plan.entries.filter((entry) => !isSample(entry.id)),
    activities: plan.activities.filter(
      (entry) => !isSample(entry.id) && !(entry.routineId && isSample(entry.routineId)),
    ),
    routines: plan.routines.filter((routine) => !isSample(routine.id)),
  }
}

export function loadSamples(plan: Plan, today: Date): Plan {
  const clean = clearSamples(plan)
  const sampleWater: Record<string, number> = {}
  const entries: Entry[] = []
  const activities: LoggedActivity[] = []
  const routine: ActivityDetails = { type: 'walk', minutes: 30 }
  const sampleRoutine = {
    ...routine,
    kcal: activeCalories(routine, 70),
    id: 'sample-v3-walk',
    startsOn: dateKey(addDays(today, -7)),
  }

  for (let offset = -7; offset <= 2; offset++) {
    const date = dateKey(addDays(today, offset))
    if (offset <= 0) sampleWater[date] = [6, 8, 7, 6, 5, 7, 8, 5][offset + 7]
    const menu = (offset + 8) % 4
    for (const meal of Object.keys(menus) as Meal[]) {
      if (clean.entries.some((entry) => entry.date === date && entry.meal === meal)) continue
      const isEaten = offset < 0 || (offset === 0 && meal !== 'dinner')
      const items = offset === 0 ? studio[meal] : menus[meal][menu]
      items.forEach(([foodId, planned], index) => {
        entries.push({
          id: `sample-v3-${date}-${meal}-${index}`,
          date,
          meal,
          foodId,
          planned,
          eaten: isEaten ? planned : undefined,
        })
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
    sampleWater,
    entries: [...clean.entries, ...entries],
    activities: [...clean.activities, ...activities],
    routines: [...clean.routines, sampleRoutine],
  }
}

export function starterPlan(): Plan {
  return seedWeights(
    seedKitchen(loadSamples({ ...blankPlan, favoriteFoodIds: ['bowl', 'avo', 'oats', 'chicken'] }, new Date())),
  )
}

export function seedKitchen(plan: Plan): Plan {
  if (
    plan.kitchen.recipes.some((r) => r.id.startsWith('sample-')) ||
    plan.customFoods.some((food) => food.id === 'sample-package')
  )
    return plan
  const recipes: Recipe[] = [
    {
      id: 'sample-lentil-rice',
      name: 'عدس‌پلو خانگی',
      ingredients: [
        { foodId: 'raw-rice', grams: 360 },
        { foodId: 'dry-lentils', grams: 200 },
        { foodId: 'oil', grams: 35 },
      ],
      servings: 4,
      yieldGrams: 1500,
      minutes: 45,
      version: 1,
    },
    {
      id: 'sample-lentils',
      name: 'عدسی خانگی',
      ingredients: [
        { foodId: 'dry-lentils', grams: 300 },
        { foodId: 'oil', grams: 20 },
      ],
      servings: 4,
      yieldGrams: 1100,
      minutes: 35,
      version: 1,
    },
    {
      id: 'sample-herb-rice',
      name: 'کته با عدس و سبزیجات',
      ingredients: [
        { foodId: 'raw-rice', grams: 300 },
        { foodId: 'dry-lentils', grams: 150 },
        { foodId: 'oil', grams: 25 },
      ],
      servings: 4,
      yieldGrams: 1200,
      minutes: 40,
      version: 1,
    },
  ]
  const today = dateKey(new Date())
  const entries = plan.entries.some((e) => e.date === today && e.meal === 'dinner' && !isSample(e.id))
    ? plan.entries
    : [
        ...plan.entries.filter((e) => !(e.date === today && e.meal === 'dinner' && isSample(e.id))),
        {
          id: 'sample-recipe-dinner-' + today,
          date: today,
          meal: 'dinner' as const,
          foodId: recipes[0].id,
          planned: 375,
        },
      ]
  return {
    ...plan,
    entries,
    customFoods: [
      ...plan.customFoods,
      ...recipes.map((r) => recipeFood(r, foods)),
      {
        id: 'sample-package',
        name: 'عدس بسته‌بندی آزمایشی',
        barcode: '6260000000002',
        packGrams: 450,
        source: 'label',
        kcal: 352,
        protein: 24.6,
        carbs: 63,
        fat: 1.1,
        category: 'سفارشی',
        portions: [{ label: 'بسته', grams: 450 }],
      },
    ],
    kitchen: {
      ...plan.kitchen,
      recipes: [...plan.kitchen.recipes, ...recipes],
      prices: { 'raw-rice': 140000, 'dry-lentils': 115000, oil: 120000, ...plan.kitchen.prices },
    },
  }
}

export function seedWeights(plan: Plan, today = new Date()): Plan {
  if (plan.sampleWeightsSeeded) return plan
  return {
    ...plan,
    sampleWeightsSeeded: true,
    weights: {
      [dateKey(addDays(today, -8))]: 71.2,
      [dateKey(addDays(today, -6))]: 70.9,
      [dateKey(addDays(today, -4))]: 71.1,
      [dateKey(addDays(today, -2))]: 70.6,
      [dateKey(today)]: 70.8,
      ...plan.weights,
    },
  }
}
