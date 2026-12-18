import { useState } from 'react'
import { View } from 'react-native'
import { FoodImage } from './cards'
import { dateKey, dateText, newId, num, readNumber, type Entry, type Food, type Meal } from './model'
import { usePlan } from './store'
import { Button, Field, Sheet, Txt, useUI } from './ui'

export function QuickMeal({
  date,
  meal,
  label,
  previous,
  catalog,
  onClose,
  onSaved,
  template,
  review,
}: {
  date: Date
  meal: Meal
  label: string
  previous: Entry[]
  catalog: Food[]
  onClose: () => void
  onSaved: (text: string, ids?: string[]) => void
  template?: boolean
  review?: boolean
}) {
  const { ui, colors } = useUI()
  const { setPlan } = usePlan()
  const [amounts, setAmounts] = useState(() =>
    previous.map((entry) =>
      String((entry.eaten ?? 0) / (catalog.find((food) => food.id === entry.foodId)?.virtualPortions ? 100 : 1)),
    ),
  )
  const [removed, setRemoved] = useState<number[]>([])
  const [error, setError] = useState('')
  const day = dateKey(date)
  const parts = previous
    .map((entry, index) => ({
      food: catalog.find((food) => food.id === entry.foodId)!,
      grams:
        readNumber(amounts[index]) * (catalog.find((food) => food.id === entry.foodId)?.virtualPortions ? 100 : 1),
      index,
    }))
    .filter((item) => !removed.includes(item.index))
  const valid =
    parts.length > 0 && parts.every(({ grams }) => Number.isFinite(grams) && grams > 0 && grams <= 10000)
  const calories = valid ? parts.reduce((sum, { food, grams }) => sum + (food.kcal * grams) / 100, 0) : undefined

  function save() {
    if (!valid) {
      setError('برای هر غذا مقداری بیشتر از صفر و حداکثر ۱۰٬۰۰۰ گرم وارد کنید.')
      return
    }
    const items: Entry[] = parts.map(({ food, grams }) => ({
      id: newId(),
      date: day,
      meal,
      foodId: food.id,
      eaten: grams,
      nutrition: { kcal: food.kcal, protein: food.protein, fat: food.fat, carbs: food.carbs },
    }))
    setPlan((plan) => {
      if (template)
        return { ...plan, entries: [...plan.entries, ...items], reviewUses: plan.reviewUses + (review ? 1 : 0) }
      if (plan.entries.some((entry) => entry.date === day && entry.meal === meal && entry.eaten !== undefined))
        return plan
      const entries = [...plan.entries]
      for (const item of items) {
        const planned = entries.findIndex(
          (entry) =>
            entry.date === day && entry.meal === meal && entry.foodId === item.foodId && entry.eaten === undefined,
        )
        if (planned === -1) entries.push(item)
        else entries[planned] = { ...entries[planned], eaten: item.eaten }
      }
      return { ...plan, entries }
    })
    onClose()
    onSaved(`${label} ثبت شد.`, template ? items.map((item) => item.id) : undefined)
  }

  return (
    <Sheet title={template ? label : 'تکرار آخرین ' + label} onClose={onClose}>
      <Txt size={14} color={colors.muted}>
        ثبت برای {dateText(date, { weekday: 'long', day: 'numeric', month: 'long' })}
      </Txt>
      {parts.map(({ food, index }) => (
        <View key={previous[index].id} style={[ui.card, { padding: 10, gap: 8 }]}>
          <View style={[ui.row, { gap: 8 }]}>
            <FoodImage food={food} size={36} />
            <Txt weight="bold" style={{ flex: 1 }}>
              {food.name}
            </Txt>
          </View>
          {template && (
            <Button
              label={'حذف ' + food.name + ' از این ثبت'}
              variant="outline"
              onPress={() => setRemoved([...removed, index])}
            />
          )}
          <Field
            label={`مقدار ${food.name} (${food.virtualPortions ? 'سهم' : 'گرم'})`}
            inputMode="decimal"
            value={amounts[index]}
            onChangeText={(value) =>
              setAmounts((current) => current.map((amount, position) => (position === index ? value : amount)))
            }
          />
        </View>
      ))}
      {calories !== undefined && <Txt weight="bold">مجموع وعده · {num(Math.round(calories))} کیلوکالری</Txt>}
      {!!error && (
        <Txt accessibilityRole="alert" color={colors.error}>
          {error}
        </Txt>
      )}
      <Button label="ثبت این وعده" icon="check" onPress={save} />
    </Sheet>
  )
}
