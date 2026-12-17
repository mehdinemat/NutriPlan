import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { dateKey, dateText, num, totals, weekOf, type Food, type Plan } from './model'
import { usePlan } from './store'
import { Button, colors, Icon, SectionTitle, Txt, ui } from './ui'

export function WeeklyReport({ date, catalog, plan }: { date: Date; catalog: Food[]; plan: Plan }) {
  const [detail, setDetail] = useState(false)
  const days = weekOf(date)
  const knownFoods = new Set(catalog.map(food => food.id))
  const daily = days.map(day => {
    const key = dateKey(day)
    const entries = plan.entries.filter(entry => entry.date === key && entry.eaten !== undefined && knownFoods.has(entry.foodId))
    const nutrition = entries.length ? totals(entries, catalog) : undefined
    const activeMinutes = plan.activities.filter(entry => entry.date === key).reduce((sum, entry) => sum + entry.minutes, 0)
    return { day, nutrition, activeMinutes }
  })
  const logged = daily.flatMap(day => day.nutrition ?? [])
  const average = (field: 'kcal' | 'protein') =>
    logged.length ? num(Math.round(logged.reduce((sum, day) => sum + day[field], 0) / logged.length)) : '—'
  const minutes = daily.reduce((sum, day) => sum + day.activeMinutes, 0)
  return <View style={{ gap: 12 }}>
    <SectionTitle title="خلاصهٔ هفتگی" />
    <View style={[ui.card, styles.panel]}>
      <View style={[ui.row, styles.metricRow]}>
        <Metric label="میانگین کالری" value={average('kcal')} unit="کیلوکالری" />
        <Metric label="میانگین پروتئین" value={average('protein')} unit="گرم" />
        <Metric label="فعالیت ثبت‌شده" value={num(minutes)} unit="دقیقه" />
      </View>
      <Txt size={14} color={colors.muted}>{logged.length > 0
        ? `میانگین بر اساس ${num(logged.length)} روز با ثبت غذا از ۷ روز هفته.`
        : 'هنوز غذایی در این هفته ثبت نشده است.'}</Txt>
      <Button label={detail ? 'بستن جزئیات روزها' : 'جزئیات روزها'} icon={detail ? 'chevron-up' : 'chevron-down'}
        variant="outline" onPress={() => setDetail(value => !value)} />
      {detail && daily.map(({ day, nutrition, activeMinutes }) => <View key={dateKey(day)} style={styles.detailRow}>
        <Txt size={15} weight="bold">{dateText(day, { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>
        <Txt size={13} color={colors.muted}>{nutrition
          ? `${num(Math.round(nutrition.kcal))} کیلوکالری · ${num(nutrition.protein)} گرم پروتئین`
          : 'غذایی ثبت نشده'}</Txt>
        <Txt size={13} color={colors.muted}>{activeMinutes ? `${num(activeMinutes)} دقیقه فعالیت` : 'فعالیتی ثبت نشده'}</Txt>
      </View>)}
    </View>
  </View>
}

function Metric({ label, value, unit }: { label: string; value: string; unit: string }) {
  return <View style={styles.metric}>
    <Txt size={12} color={colors.muted}>{label}</Txt>
    <Txt size={20} weight="extra">{value}</Txt>
    <Txt size={12} color={colors.muted}>{unit}</Txt>
  </View>
}

export function ShoppingList({ date, catalog }: { date: Date; catalog: Food[] }) {
  const { plan, setPlan } = usePlan()
  const days = weekOf(date).map(dateKey)
  const dates = new Set(days)
  const weekKey = days[0]
  const quantities = new Map<string, number>()
  for (const entry of plan.entries) {
    if (dates.has(entry.date) && entry.planned !== undefined) {
      quantities.set(entry.foodId, (quantities.get(entry.foodId) ?? 0) + entry.planned)
    }
  }
  const items = catalog.filter(food => quantities.has(food.id))
    .map(food => ({ food, grams: Math.round(quantities.get(food.id)! * 100) / 100 }))
    .sort((a, b) => a.food.name.localeCompare(b.food.name, 'fa'))
  const checks = plan.shoppingChecks[weekKey] ?? {}
  const count = items.filter(({ food, grams }) => checks[food.id] === grams).length

  function toggle(foodId: string, grams: number) {
    setPlan(previous => {
      const week = { ...previous.shoppingChecks[weekKey] }
      if (week[foodId] === grams) delete week[foodId]
      else week[foodId] = grams
      return { ...previous, shoppingChecks: { ...previous.shoppingChecks, [weekKey]: week } }
    })
  }

  return <View style={{ gap: 12 }}>
    <SectionTitle title="لیست خرید هفته" />
    <View style={[ui.card, styles.panel]}>
      {items.length > 0 ? <>
        <View style={[ui.row, styles.shoppingSummary]}>
          <Icon name="shopping-bag" />
          <View style={{ flex: 1 }}>
            <Txt weight="bold">{num(count)} از {num(items.length)} مورد تهیه شده</Txt>
            <Txt size={13} color={colors.muted}>مقادیر از وعده‌های برنامهٔ این هفته جمع شده‌اند.</Txt>
          </View>
        </View>
        {items.map(({ food, grams }) => {
          const checked = checks[food.id] === grams
          return <Pressable accessibilityRole="checkbox" accessibilityLabel={`${food.name}، ${num(grams)} گرم`}
            aria-checked={checked} key={food.id} onPress={() => toggle(food.id, grams)}
            style={({ pressed }) => [ui.row, styles.shoppingRow, (checked || pressed) && { backgroundColor: colors.tint }]}>
            <Icon name={checked ? 'check-square' : 'square'} size={21} />
            <Txt weight="bold" style={{ flex: 1 }}>{food.name}</Txt>
            <Txt size={13} color={colors.muted}>{num(grams)} گرم</Txt>
          </Pressable>
        })}
      </> : <Txt color={colors.muted}>با افزودن غذا به برنامهٔ این هفته، لیست خرید ساخته می‌شود.</Txt>}
    </View>
  </View>
}

const styles = StyleSheet.create({
  panel: { padding: 14, gap: 11 },
  metricRow: { gap: 6, alignItems: 'stretch' },
  metric: { flex: 1, paddingHorizontal: 7, paddingVertical: 9, backgroundColor: colors.tint, borderRadius: 10 },
  detailRow: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8, gap: 3 },
  shoppingSummary: { padding: 10, gap: 9, backgroundColor: colors.tint, borderRadius: 10 },
  shoppingRow: { paddingHorizontal: 8, paddingVertical: 8, minHeight: 50, gap: 9, borderRadius: 10 },
})
