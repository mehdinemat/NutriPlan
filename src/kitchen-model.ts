import type { Food, Meal } from './model'

export type Ingredient = { foodId: string; grams: number }
export type Recipe = {
  id: string
  name: string
  ingredients: Ingredient[]
  yieldGrams?: number
  servings: number
  minutes: number
  version: number
  previous?: string
}
export type Template = { review?: boolean; id: string; name: string; meal: Meal; items: Ingredient[] }
export type Kitchen = {
  recipes: Recipe[]
  measures: Record<string, { label: string; grams: number }[]>
  pantry: Record<string, number>
  prices: Record<string, number>
  locked: string[]
}
export const emptyKitchen: Kitchen = { recipes: [], measures: {}, pantry: {}, prices: {}, locked: [] }

export function recipeFood(recipe: Recipe, catalog: Food[]): Food {
  const scale = 100 / (recipe.yieldGrams ?? recipe.servings * 100)
  const sum = (field: 'kcal' | 'protein' | 'fat' | 'carbs') => {
    let value = 0
    for (const ingredient of recipe.ingredients) {
      const amount = catalog.find((food) => food.id === ingredient.foodId)?.[field]
      if (amount === undefined) return undefined
      value += (amount * ingredient.grams) / 100
    }
    return value * scale
  }
  return {
    id: recipe.id,
    name: recipe.name,
    category: 'سفارشی',
    source: 'recipe',
    virtualPortions: !recipe.yieldGrams,
    kcal: sum('kcal') ?? 0,
    protein: sum('protein') ?? 0,
    carbs: sum('carbs'),
    fat: sum('fat'),
    portions: [{ label: 'سهم', grams: (recipe.yieldGrams ?? recipe.servings * 100) / recipe.servings }],
  }
}
export function recipeCost(recipe: Recipe, prices: Kitchen['prices'], people: number) {
  if (recipe.ingredients.some((item) => prices[item.foodId] === undefined)) return undefined
  return (
    (recipe.ingredients.reduce((sum, item) => sum + (prices[item.foodId] * item.grams) / 1000, 0) * people) /
    recipe.servings
  )
}
export function barcodeDigits(text: string) {
  return text.trim().replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15))
}
export function validBarcode(text: string) {
  if (!/^(\d{8}|\d{12,14})$/.test(text)) return false
  const digits = [...text].reverse().map(Number)
  return digits.reduce((sum, digit, index) => sum + digit * (index % 2 ? 3 : 1), 0) % 10 === 0
}
