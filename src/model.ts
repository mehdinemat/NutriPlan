import type { ImageSourcePropType } from 'react-native'
import type { ActivityRoutine, LoggedActivity } from './activity-model'
import { iranianFoods } from './iranian-foods'

export const meals = [
  { id: 'breakfast', label: 'صبحانه', icon: 'sunrise' },
  { id: 'lunch', label: 'ناهار', icon: 'sun' },
  { id: 'dinner', label: 'شام', icon: 'moon' },
  { id: 'snack', label: 'میان‌وعده', icon: 'coffee' },
] as const

export type Meal = typeof meals[number]['id']
export type Portion = { label: string; grams: number }
export type Food = {
  id: string
  name: string
  kcal: number
  protein: number
  category: 'وعدهٔ اصلی' | 'میان‌وعده' | 'سفارشی'
  photo?: ImageSourcePropType
  portions?: Portion[]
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
  favoriteFoodIds: string[]
  shoppingChecks: Record<string, Record<string, number>>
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
  { id: 'apple', name: 'سیب', kcal: 52, protein: 0.3, portions: [{ label: 'عدد متوسط', grams: 180 }], category: 'میان‌وعده', photo: require('../assets/foods/apple.jpg') },
  { id: 'rice', name: 'برنج پخته', kcal: 130, protein: 2.7, portions: [{ label: 'کفگیر', grams: 100 }, { label: 'قاشق غذاخوری', grams: 15 }], category: 'وعدهٔ اصلی' },
  { id: 'lentils', name: 'عدسی', kcal: 116, protein: 9, portions: [{ label: 'کاسه', grams: 220 }], category: 'وعدهٔ اصلی' },
  { id: 'yogurt', name: 'ماست ساده', kcal: 61, protein: 3.5, portions: [{ label: 'پیاله', grams: 150 }, { label: 'قاشق غذاخوری', grams: 15 }], category: 'میان‌وعده' },
  { id: 'egg', name: 'تخم‌مرغ آب‌پز', kcal: 155, protein: 12.6, category: 'میان‌وعده', portions: [{ label: 'عدد', grams: 50 }] },
  ...iranianFoods,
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

export const blankPlan: Plan = {
  entries: [], customFoods: [], favoriteFoodIds: [], shoppingChecks: {}, kcalGoal: 2000, proteinGoal: 75, demo: false, activities: [], routines: [],
}

export function foodMatches(food: Food, query: string) {
  const normalize = (value: string) => value.toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f]/g, '').replace(/[\s\u200c\u200d-]/g, '')
  return normalize(food.name).includes(normalize(query))
}

export function recentFoods(entries: Entry[], catalog: Food[], byDate: string) {
  const byId = new Map(catalog.map(food => [food.id, food]))
  const ids = new Set(entries.filter(entry => entry.date <= byDate && entry.eaten !== undefined)
    .slice().reverse().sort((a, b) => b.date.localeCompare(a.date)).map(entry => entry.foodId))
  return Array.from(ids).flatMap(id => byId.get(id) ?? []).slice(0, 6)
}

export function lastMeal(entries: Entry[], meal: Meal, before: string) {
  const relevant = entries.filter(entry => entry.meal === meal && entry.date < before && entry.eaten !== undefined)
  const latest = relevant.reduce((day, entry) => entry.date > day ? entry.date : day, '')
  return relevant.filter(entry => entry.date === latest)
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
