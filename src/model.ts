import type { ImageSourcePropType } from 'react-native'
import type { ActivityRoutine, LoggedActivity } from './activity-model'

export const meals = [
  { id: 'breakfast', label: 'صبحانه', icon: 'sunrise' },
  { id: 'lunch', label: 'ناهار', icon: 'sun' },
  { id: 'dinner', label: 'شام', icon: 'moon' },
  { id: 'snack', label: 'میان‌وعده', icon: 'coffee' },
] as const

export type Meal = typeof meals[number]['id']
export type Food = {
  id: string
  name: string
  kcal: number
  protein: number
  category: 'وعدهٔ اصلی' | 'میان‌وعده' | 'سفارشی'
  photo?: ImageSourcePropType
}
export type Entry = {
  id: string
  date: string
  meal: Meal
  foodId: string
  planned?: number
  eaten?: number
}
export type Plan = {
  entries: Entry[]
  customFoods: Food[]
  kcalGoal: number
  proteinGoal: number
  demo: boolean
  activities: LoggedActivity[]
  routines: ActivityRoutine[]
  weightKg?: number
}

export const cover = require('../assets/foods/salad.jpg')
export const foods: Food[] = [
  { id: 'oats', name: 'جو دوسر با میوه', kcal: 117, protein: 4, category: 'میان‌وعده', photo: require('../assets/foods/oats.jpg') },
  { id: 'chicken', name: 'مرغ گریل‌شده', kcal: 165, protein: 31, category: 'وعدهٔ اصلی', photo: require('../assets/foods/chicken.jpg') },
  { id: 'salad', name: 'سالاد سبزیجات', kcal: 42, protein: 2, category: 'وعدهٔ اصلی', photo: cover },
  { id: 'apple', name: 'سیب', kcal: 52, protein: 0.3, category: 'میان‌وعده', photo: require('../assets/foods/apple.jpg') },
  { id: 'rice', name: 'برنج پخته', kcal: 130, protein: 2.7, category: 'وعدهٔ اصلی' },
  { id: 'lentils', name: 'عدسی', kcal: 116, protein: 9, category: 'وعدهٔ اصلی' },
  { id: 'yogurt', name: 'ماست ساده', kcal: 61, protein: 3.5, category: 'میان‌وعده' },
  { id: 'egg', name: 'تخم‌مرغ آب‌پز', kcal: 155, protein: 12.6, category: 'میان‌وعده' },
]

export function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export function addDays(date: Date, amount: number) {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}

export function weekOf(date: Date) {
  const first = addDays(date, -((date.getDay() + 1) % 7))
  return Array.from({ length: 7 }, (_, index) => addDays(first, index))
}

export const num = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format
export function dateText(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', options).format(date)
}

export function readNumber(raw: string) {
  const normalized = raw.trim().replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15)).replace('٫', '.')
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

export const blankPlan: Plan = { entries: [], customFoods: [], kcalGoal: 2000, proteinGoal: 75, demo: false, activities: [], routines: [] }

export function starterPlan(): Plan {
  const date = dateKey(new Date())
  return {
    ...blankPlan,
    demo: true,
    entries: [
      { id: 'sample-1', date, meal: 'breakfast', foodId: 'oats', planned: 250, eaten: 250 },
      { id: 'sample-2', date, meal: 'lunch', foodId: 'chicken', planned: 180, eaten: 150 },
      { id: 'sample-3', date, meal: 'dinner', foodId: 'salad', planned: 240 },
      { id: 'sample-4', date, meal: 'snack', foodId: 'apple', planned: 150 },
    ],
  }
}

export function totals(entries: Entry[], catalog: Food[]) {
  return entries.reduce((result, entry) => {
    const food = catalog.find(item => item.id === entry.foodId)
    if (food && entry.eaten !== undefined) {
      result.kcal += food.kcal * entry.eaten / 100
      result.protein += food.protein * entry.eaten / 100
    }
    return result
  }, { kcal: 0, protein: 0 })
}
