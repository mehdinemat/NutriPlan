import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { dateKey, dateText, num, readNumber, totals, waterFor, weekOf, type Food, type Plan } from './model'
import { usePlan } from './store'
import { pulse } from './device'
import { Button, Field, Hint, Icon, SectionTitle, Segments, Sheet, Txt, useUI, type IconName } from './ui'

function weekData(plan: Plan, date: Date, catalog: Food[]) {
  return weekOf(date).map((day) => {
    const key = dateKey(day)
    const entries = plan.entries.filter((e) => e.date === key && e.eaten !== undefined)
    const data = totals(entries, catalog)
    const activity = plan.activities.filter((e) => e.date === key).reduce((n, e) => n + e.minutes, 0)
    return {
      day,
      key,
      values: [
        entries.length ? Math.round(data.kcal) : undefined,
        activity || undefined,
        waterFor(plan, key) || undefined,
        entries.length ? data.protein : undefined,
      ],
    }
  })
}
const labels = ['کالری', 'فعالیت', 'آب', 'پروتئین']
const units = ['کیلوکالری', 'دقیقه', 'لیوان', 'گرم']
const icons: IconName[] = ['zap', 'activity', 'droplet', 'coffee']
const when = (date: Date) => dateText(date, { weekday: 'long', day: 'numeric', month: 'long' })
function format(value: number | undefined, i: number) {
  return value == null ? 'بدون داده' : num(value) + ' ' + units[i]
}
export function weekText(plan: Plan, date: Date, catalog: Food[]) {
  return weekData(plan, date, catalog)
    .map(({ day, values }) => when(day) + ' · ' + values.map(format).join(' · '))
    .join('\n')
}
export function WeeklyReport({
  date,
  catalog,
  plan,
  onChange,
  showDay,
}: {
  date: Date
  catalog: Food[]
  plan: Plan
  onChange: (day: Date) => void
  showDay: () => void
}) {
  const [index, setIndex] = useState(0)
  const { ui, colors } = useUI()
  const week = weekData(plan, date, catalog)
  const recorded = week.flatMap((x) => x.values[index] ?? [])
  const sum = recorded.reduce((n, x) => n + x, 0)
  const max = Math.max(1, ...recorded)
  const selected = week.find((d) => d.key === dateKey(date))!
  return (
    <>
      <Segments labels={labels} value={index} select={setIndex} />
      <View style={[ui.card, { padding: 16 }]}>
        <View style={ui.between}>
          <Hint>میانگین روزانه</Hint>
          <Hint>{num(recorded.length)} روز ثبت شده</Hint>
        </View>
        <View style={[ui.row, { gap: 10 }]}>
          <Txt weight="extra" size={40}>
            {recorded.length ? num(Math.round(sum / recorded.length)) : '—'}
          </Txt>
          <Hint>{units[index]}</Hint>
        </View>
        <View style={[ui.row, { alignItems: 'flex-end', marginTop: 8 }]}>
          {week.map(({ key, day, values }, i) => {
            const active = key === selected.key
            const v = values[index]
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={when(day) + '، ' + format(v, index)}
                onPress={() => onChange(day)}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: 208, gap: 8 }}
              >
                <Txt size={11} numberOfLines={1} adjustsFontSizeToFit>
                  {v === undefined ? '—' : num(Math.round(v))}
                </Txt>
                <View
                  style={{
                    width: '64%',
                    borderRadius: 9,
                    height: v ? Math.max(4, (148 * v) / max) : 4,
                    backgroundColor: active ? colors.green : v ? '#a1debe' : colors.line,
                  }}
                />
                <Txt size={13} weight={active ? 'extra' : 'medium'} color={active ? colors.green : colors.ink}>
                  {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'][i]}
                </Txt>
              </Pressable>
            )
          })}
        </View>
        {index === 1 && <Hint>مجموع فعالیت این هفته · {num(sum)} دقیقه</Hint>}
      </View>
      <SectionTitle title={when(date)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="نمایش روز"
          style={[ui.row, { minHeight: 44 }]}
          onPress={showDay}
        >
          <Txt weight="bold" size={13} color={colors.green}>
            نمایش روز
          </Txt>
          <Icon name="chevron-left" size={16} />
        </Pressable>
      </SectionTitle>
      <View style={[ui.card, { paddingHorizontal: 14 }]}>
        {labels.map((label, i) => (
          <View key={label} style={[ui.line, { minHeight: 67 }]}>
            <Icon name={icons[i]} />
            <Txt style={{ flex: 1 }}>{i === 0 ? 'کالری دریافتی' : label}</Txt>
            <Txt weight="bold">{format(selected.values[i], i)}</Txt>
          </View>
        ))}
      </View>
    </>
  )
}

export function shoppingItems(plan: Plan, date: Date, catalog: Food[]) {
  const days = weekOf(date).map(dateKey)
  const dates = new Set(days)
  const weekKey = days[0]
  const quantities = new Map<string, { food: Food; required: number; ingredient: boolean }>()
  const byId = new Map(catalog.map((food) => [food.id, food]))
  function add(id: string, grams: number, ingredient: boolean) {
    const food = byId.get(id)
    if (!food) return
    const key = ingredient ? 'ingredient:' + id : id
    const previous = quantities.get(key)
    quantities.set(key, { food: { ...food, id: key }, required: (previous?.required ?? 0) + grams, ingredient })
  }
  for (const entry of plan.entries) {
    if (!dates.has(entry.date) || entry.planned === undefined) continue
    const recipe = plan.kitchen.recipes.find((item) => item.id === entry.foodId)
    if (!recipe) {
      add(entry.foodId, entry.planned, false)
      continue
    }
    const fraction = entry.planned / (recipe.yieldGrams ?? recipe.servings * 100)
    for (const ingredient of recipe.ingredients) add(ingredient.foodId, ingredient.grams * fraction, true)
  }
  const items = Array.from(quantities.values())
    .map((item) => {
      const owned = item.ingredient ? (plan.kitchen.pantry[item.food.id.slice('ingredient:'.length)] ?? 0) : 0
      return { ...item, owned, grams: Math.max(0, Math.round((item.required - owned) * 100) / 100) }
    })
    .sort((a, b) => Number(b.ingredient) - Number(a.ingredient) || a.food.name.localeCompare(b.food.name, 'fa'))
  return { weekKey, items, checks: plan.shoppingChecks[weekKey] ?? {} }
}
export function ShoppingList({ date, catalog }: { date: Date; catalog: Food[] }) {
  const { plan, setPlan } = usePlan()
  const { colors, ui } = useUI()
  const { items, weekKey, checks } = shoppingItems(plan, date, catalog)
  const count = items.filter(({ food, grams }) => grams === 0 || checks[food.id] === grams).length
  const [inventory, setInventory] = useState<{ id: string; name: string }>()
  const [stock, setStock] = useState('')
  const [error, setError] = useState(false)
  function toggle(foodId: string, grams: number) {
    pulse()
    setPlan((previous) => {
      const week = { ...previous.shoppingChecks[weekKey] }
      if (week[foodId] === grams) delete week[foodId]
      else week[foodId] = grams
      return { ...previous, shoppingChecks: { ...previous.shoppingChecks, [weekKey]: week } }
    })
  }
  if (!items.length) return <Hint>با افزودن غذا به برنامهٔ این هفته، لیست خرید ساخته می‌شود.</Hint>
  return (
    <>
      <View style={{ padding: 19, gap: 12, borderRadius: 26, backgroundColor: colors.pine }}>
        <View style={ui.between}>
          <Txt color="white" weight="extra" size={19}>
            خرید این هفته
          </Txt>
          <Icon name="shopping-bag" color="white" size={26} />
        </View>
        <Txt color="white">
          {num(count)} از {num(items.length)} مورد تهیه شده
        </Txt>
        <View style={{ height: 6, borderRadius: 6, backgroundColor: '#386257', alignItems: 'flex-end' }}>
          <View
            style={{
              height: 6,
              borderRadius: 6,
              backgroundColor: colors.lime,
              width: `${(count * 100) / items.length}%`,
            }}
          />
        </View>
      </View>
      <SectionTitle title="مواد اولیه و غذاهای آماده" />
      {inventory && (
        <Sheet title={'موجودی ' + inventory.name} onClose={() => setInventory(undefined)}>
          <Field label="در خانه دارم (گرم)" inputMode="decimal" value={stock} onChangeText={setStock} />
          {error && <Hint>مقدار موجودی را به گرم وارد کنید.</Hint>}
          <Button
            label="ذخیرهٔ موجودی"
            onPress={() => {
              const grams = readNumber(stock)
              if (!Number.isFinite(grams) || grams < 0) {
                setError(true)
                return
              }
              setPlan((p) => ({
                ...p,
                kitchen: { ...p.kitchen, pantry: { ...p.kitchen.pantry, [inventory.id]: grams } },
              }))
              setInventory(undefined)
            }}
          />
        </Sheet>
      )}
      <View style={[ui.card, { paddingHorizontal: 14 }]}>
        {items.map(({ food, grams, ingredient, required, owned }) => {
          const checked = grams === 0 || checks[food.id] === grams
          return (
            <View key={food.id}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={food.name + '، ' + num(grams) + ' گرم'}
                accessibilityState={{ checked }}
                key={food.id}
                disabled={grams === 0}
                onPress={() => toggle(food.id, grams)}
                style={[ui.line, { minHeight: 66 }]}
              >
                <Icon name={checked ? 'check-square' : 'square'} size={23} />
                <Txt
                  color={checked ? colors.muted : colors.ink}
                  style={{ flex: 1, textDecorationLine: checked ? 'line-through' : 'none' }}
                >
                  {food.name}
                  {' · ' + (ingredient ? 'مواد اولیه' : 'غذای آماده')}
                </Txt>
                <Hint>{num(grams)} گرم</Hint>
              </Pressable>
              {ingredient && (
                <>
                  <Hint>
                    نیاز هفته {num(required)} گرم · موجودی {num(owned)} گرم
                  </Hint>
                  <Button
                    label={'موجودی ' + food.name}
                    variant="light"
                    onPress={() => {
                      setStock(String(owned))
                      setError(false)
                      setInventory({ id: food.id.slice('ingredient:'.length), name: food.name })
                    }}
                  />
                </>
              )}
            </View>
          )
        })}
      </View>
    </>
  )
}
