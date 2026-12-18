import { emptyKitchen, type Kitchen, type Template } from './kitchen-model'
import type { ImageSourcePropType } from 'react-native'
import type { ActivityRoutine, LoggedActivity } from './activity-model'
import { iranianFoods } from './iranian-foods'

export const meals = [
  { id: 'breakfast', label: 'صبحانه', icon: 'sunrise' },
  { id: 'lunch', label: 'ناهار', icon: 'sun' },
  { id: 'snack', label: 'میان‌وعده', icon: 'coffee' },
  { id: 'dinner', label: 'شام', icon: 'moon' },
] as const

export type Meal = (typeof meals)[number]['id']
export type Portion = { label: string; grams: number }
export type Food = {
  id: string
  name: string
  kcal: number
  protein: number
  fat?: number
  carbs?: number
  category: 'وعدهٔ اصلی' | 'میان‌وعده' | 'سفارشی'
  photo?: ImageSourcePropType
  portions?: Portion[]
  source?: 'recipe' | 'label'
  barcode?: string
  packGrams?: number
  virtualPortions?: boolean
}
export type Entry = {
  id: string
  date: string
  meal: Meal
  foodId: string
  planned?: number
  eaten?: number
  photoUri?: string
  nutrition?: Pick<Food, 'kcal' | 'protein' | 'fat' | 'carbs'>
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
  weights: Record<string, number>
  sampleWeightsSeeded?: boolean
  hideWeight: boolean
  widgetApplied: Record<string, number>
  quietHours: [number, number] | null
  reviewAccepted: Record<string, boolean>
  reviewUses: number
  weightKg?: number
  theme: 'system' | 'light' | 'dark'
  name: string
  water: Record<string, number>
  sampleWater: Record<string, number>
  reminders: number[]
  simple: boolean
  templates: Template[]
  kitchen: Kitchen
}

export const cover = require('../assets/foods/salad.jpg')
export const foods: Food[] = [
  {
    id: 'bowl',
    name: 'کاسه مرغ و سبزیجات',
    kcal: 140,
    protein: 12,
    category: 'وعدهٔ اصلی',
    photo: require('../assets/foods/bowl.jpg'),
    portions: [{ label: 'کاسه', grams: 300 }],
  },
  {
    id: 'avo',
    name: 'تست آووکادو و تخم‌مرغ',
    kcal: 210,
    protein: 10,
    category: 'وعدهٔ اصلی',
    photo: require('../assets/foods/avo.jpg'),
    portions: [{ label: 'برش', grams: 100 }],
  },
  {
    id: 'pasta',
    name: 'پاستا با سس پستو',
    kcal: 185,
    protein: 7,
    category: 'وعدهٔ اصلی',
    photo: require('../assets/foods/pasta.jpg'),
    portions: [{ label: 'بشقاب', grams: 240 }],
  },
  {
    id: 'oats',
    name: 'جو دوسر با میوه',
    kcal: 117,
    protein: 4,
    category: 'میان‌وعده',
    photo: require('../assets/foods/oats.jpg'),
  },
  {
    id: 'chicken',
    name: 'مرغ گریل‌شده',
    kcal: 165,
    protein: 31,
    category: 'وعدهٔ اصلی',
    photo: require('../assets/foods/chicken.jpg'),
  },
  { id: 'salad', name: 'سالاد سبزیجات', kcal: 42, protein: 2, category: 'وعدهٔ اصلی', photo: cover },
  {
    id: 'apple',
    name: 'سیب',
    kcal: 52,
    protein: 0.3,
    portions: [{ label: 'عدد متوسط', grams: 180 }],
    category: 'میان‌وعده',
    photo: require('../assets/foods/apple.jpg'),
  },
  {
    id: 'rice',
    name: 'برنج پخته',
    kcal: 130,
    protein: 2.7,
    portions: [
      { label: 'کفگیر', grams: 100 },
      { label: 'قاشق غذاخوری', grams: 15 },
    ],
    category: 'وعدهٔ اصلی',
  },
  {
    id: 'lentils',
    name: 'عدسی',
    kcal: 116,
    protein: 9,
    portions: [{ label: 'کاسه', grams: 220 }],
    category: 'وعدهٔ اصلی',
  },
  {
    id: 'yogurt',
    name: 'ماست ساده',
    kcal: 61,
    protein: 3.5,
    portions: [
      { label: 'پیاله', grams: 150 },
      { label: 'قاشق غذاخوری', grams: 15 },
    ],
    category: 'میان‌وعده',
  },
  {
    id: 'egg',
    name: 'تخم‌مرغ آب‌پز',
    kcal: 155,
    protein: 12.6,
    category: 'میان‌وعده',
    portions: [{ label: 'عدد', grams: 50 }],
  },
  ...iranianFoods,
  { id: 'raw-rice', name: 'برنج خام', kcal: 365, protein: 7.1, carbs: 80, fat: 0.7, category: 'وعدهٔ اصلی' },
  { id: 'dry-lentils', name: 'عدس خشک', kcal: 352, protein: 24.6, carbs: 63, fat: 1.1, category: 'وعدهٔ اصلی' },
  { id: 'oil', name: 'روغن مایع', kcal: 884, protein: 0, carbs: 0, fat: 100, category: 'وعدهٔ اصلی' },
]

// Illustrative grams of carbohydrate and fat per 100 g of prepared food.
const macros: Record<string, [number, number]> = {
  bowl: [12, 5],
  avo: [16, 12],
  pasta: [25, 7],
  oats: [18, 3],
  chicken: [0, 3.6],
  salad: [6, 1.1],
  apple: [14, 0.2],
  rice: [28, 0.3],
  lentils: [20, 0.4],
  yogurt: [4.7, 3.3],
  egg: [1.1, 10.6],
  sangak: [51, 1.3],
  barbari: [55, 2],
  lavash: [56, 2],
  cheese: [4, 21],
  omelette: [6, 8.3],
  halim: [20, 3.5],
  ghormeh: [6, 9],
  gheymeh: [10, 8],
  fesenjan: [12, 15],
  zereshk: [29, 3.5],
  'adass-polo': [26, 3],
  'loobia-polo': [24, 5.5],
  'baghali-polo': [29, 3.5],
  tahchin: [25, 7.5],
  joojeh: [2, 7],
  koobideh: [3, 19],
  kookoo: [7, 14],
  kotlet: [14, 14],
  ash: [17, 2.4],
  abgoosht: [11, 6],
  falafel: [30, 15],
  olivieh: [12, 14],
  shirazi: [5, 0.2],
  doogh: [2.5, 1.7],
  milk: [4.9, 1.5],
  dates: [75, 0.4],
  walnut: [14, 65],
  banana: [23, 0.3],
  orange: [12, 0.1],
  pistachio: [27, 45],
  sholezard: [36, 2],
  samanou: [35, 1],
  tuna: [0, 9.5],
  potato: [20, 0.1],
}
for (const food of foods) if (macros[food.id]) [food.carbs, food.fat] = macros[food.id]

export const waterFor = (plan: Plan, key: string) => plan.water[key] ?? plan.sampleWater[key] ?? 0

export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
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
  const normalized = raw
    .trim()
    .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace('٫', '.')
  return /^\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : NaN
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

export const blankPlan: Plan = {
  name: '',
  simple: false,
  weights: {},
  hideWeight: false,
  widgetApplied: {},
  quietHours: null,
  reviewAccepted: {},
  reviewUses: 0,
  templates: [],
  kitchen: emptyKitchen,
  theme: 'system',
  water: {},
  sampleWater: {},
  reminders: [-1, -1, -1, -1],
  entries: [],
  customFoods: [],
  favoriteFoodIds: [],
  shoppingChecks: {},
  kcalGoal: 2000,
  proteinGoal: 75,
  demo: false,
  activities: [],
  routines: [],
}

export function foodMatches(food: Food, query: string) {
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[يى]/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[\u064b-\u065f]/g, '')
      .replace(/[\s\u200c\u200d-]/g, '')
  return normalize(food.name).includes(normalize(query))
}

export function recentFoods(entries: Entry[], catalog: Food[], byDate: string) {
  const byId = new Map(catalog.map((food) => [food.id, food]))
  const ids = new Set(
    entries
      .filter((entry) => entry.date <= byDate && entry.eaten !== undefined)
      .slice()
      .reverse()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((entry) => entry.foodId),
  )
  return Array.from(ids)
    .flatMap((id) => byId.get(id) ?? [])
    .slice(0, 6)
}

export function lastMeal(entries: Entry[], meal: Meal, before: string) {
  const relevant = entries.filter(
    (entry) => entry.meal === meal && entry.date < before && entry.eaten !== undefined,
  )
  const latest = relevant.reduce((day, entry) => (entry.date > day ? entry.date : day), '')
  return relevant.filter((entry) => entry.date === latest)
}

export function totals(entries: Entry[], catalog: Food[]) {
  return entries.reduce(
    (result, entry) => {
      const food = entry.nutrition ?? catalog.find((item) => item.id === entry.foodId)
      if (food && entry.eaten !== undefined) {
        result.kcal += (food.kcal * entry.eaten) / 100
        result.protein += (food.protein * entry.eaten) / 100
        if (food.fat == null || food.carbs == null) result.incomplete = true
        result.fat += ((food.fat ?? 0) * entry.eaten) / 100
        result.carbs += ((food.carbs ?? 0) * entry.eaten) / 100
      }
      return result
    },
    { kcal: 0, protein: 0, fat: 0, carbs: 0, incomplete: false },
  )
}
