import { LinearGradient } from 'expo-linear-gradient'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { cover, dateKey, dateText, num, weekOf, type Entry, type Food, type Plan } from './model'
import { Button, colors, Icon, IconButton, Txt, ui } from './ui'

export function FoodImage({ food, size = 56 }: { food: Food; size?: number }) {
  const dimensions = { width: size, height: size, borderRadius: 13 }
  if (food.photo) return <Image source={food.photo} style={dimensions} accessibilityIgnoresInvertColors />
  return <View style={[dimensions, { backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' }]}><Icon name="coffee" /></View>
}

export function Summary({ kcal, protein, netKcal, plan, wide }: { kcal: number; protein: number; netKcal?: number; plan: Plan; wide: boolean }) {
  return <View style={[styles.hero, wide && styles.heroWide]}>
    {wide && <Image source={cover} style={styles.heroImage} accessibilityIgnoresInvertColors />}
    {wide && <LinearGradient colors={['#203f3000', '#203f30']} locations={[0, 0.92]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.heroFade} />}
    <View style={[styles.summary, wide && styles.summaryWide]}>
      <View style={[ui.row, { gap: 10 }]}>
        <View style={styles.heroIcon}><Icon name="activity" color={colors.lime} size={19} /></View>
        <Txt accessibilityRole="header" size={22} weight="bold" color={colors.white}>خلاصهٔ تغذیه</Txt>
      </View>
      <View style={{ gap: 13 }}>
        <Progress name="کالری" value={Math.round(kcal)} goal={plan.kcalGoal} unit="کیلوکالری" />
        <Progress name="پروتئین" value={protein} goal={plan.proteinGoal} unit="گرم" />
      </View>
      {netKcal !== undefined && <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between', gap: 6,
        borderTopWidth: 1, borderTopColor: '#ffffff32', paddingTop: 10 }]}>
        <Txt color={colors.white} size={13}>کالری غذا پس از کسر فعالیت</Txt>
        <Txt color={colors.lime} weight="bold" size={14}>حدود {num(netKcal)} کیلوکالری</Txt>
      </View>}
    </View>
  </View>
}

function Progress({ name, value, goal, unit }: { name: string; value: number; goal: number; unit: string }) {
  return <View style={{ gap: 7 }}>
    <View style={[ui.row, { justifyContent: 'space-between', gap: 4, flexWrap: 'wrap' }]}>
      <Txt size={14} weight="bold" color={colors.white}>{name}</Txt>
      <Txt size={13} color="#edf3df">{num(value)} از {num(goal)} {unit}</Txt>
    </View>
    <View style={{ height: 7, borderRadius: 9, backgroundColor: '#ffffff32', overflow: 'hidden', alignItems: 'flex-end' }}>
      <View style={{ height: 7, width: `${Math.min(value / goal, 1) * 100}%`, borderRadius: 9, backgroundColor: colors.lime }} />
    </View>
  </View>
}

export function Week({ date, onChange, entries, compact }: { date: Date; onChange: (date: Date) => void; entries: Entry[]; compact?: boolean }) {
  return <View style={[ui.card, { padding: compact ? 12 : 18, gap: 14 }]}>
    <View style={[ui.row, { justifyContent: 'space-between', gap: 4 }]}>
      <Txt size={compact ? 17 : 19} accessibilityRole="header" weight="bold">{dateText(date, { month: 'long', year: 'numeric' })}</Txt>
      <View style={[ui.row, { gap: 6 }]}>
        <IconButton icon="chevron-right" label="هفتهٔ قبل" onPress={() => {
          const previous = new Date(date)
          previous.setDate(date.getDate() - 7)
          onChange(previous)
        }} />
        <IconButton icon="chevron-left" label="هفتهٔ بعد" onPress={() => {
          const next = new Date(date)
          next.setDate(date.getDate() + 7)
          onChange(next)
        }} />
      </View>
    </View>
    <WeekDays date={date} onChange={onChange} compact={compact}
      marked={day => entries.some(entry => entry.date === day && entry.planned !== undefined) ? 'در برنامه' : undefined} />
  </View>
}

export function WeekDays({ date, onChange, marked, compact }: {
  date: Date; onChange: (date: Date) => void; marked: (day: string) => string | undefined; compact?: boolean
}) {
  return <View style={[ui.row, { gap: compact ? 3 : 6 }]}>
    {weekOf(date).map(day => {
      const key = dateKey(day)
      const selected = key === dateKey(date)
      const status = marked(key)
      const label = dateText(day, { weekday: 'long', month: 'long', day: 'numeric' })
      return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} aria-pressed={selected}
        accessibilityLabel={status ? `${label}، ${status}` : label} onPress={() => onChange(day)}
        style={[styles.day, compact && { minHeight: 55 }, { backgroundColor: selected ? colors.green : colors.tint }]}>
        <Txt size={12} color={selected ? colors.white : colors.muted}>{['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'][day.getDay()]}</Txt>
        <Txt size={16} weight="bold" color={selected ? colors.white : colors.ink}>{dateText(day, { day: 'numeric' })}</Txt>
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: status ? selected ? colors.lime : colors.green : 'transparent' }} />
      </Pressable>
    })}
  </View>
}

export function MealRow({ entry, food, action, label, stacked }: { entry: Entry; food: Food; action: () => void; label: string; stacked: boolean }) {
  const grams = entry.eaten ?? entry.planned ?? 0
  return <View style={[styles.mealRow, stacked && { alignItems: 'stretch', flexDirection: 'column' }]}>
    <View style={[ui.row, { flex: stacked ? undefined : 1, gap: 12 }]}>
      <FoodImage food={food} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="bold" size={16}>{food.name}</Txt>
        {entry.eaten !== undefined && entry.planned === undefined &&
          <Txt color={colors.muted} size={12}>خارج از برنامه</Txt>}
        <Txt color={colors.muted} size={13}>{num(grams)} گرم · {num(Math.round(grams * food.kcal / 100))} کیلوکالری</Txt>
        {entry.eaten !== undefined && entry.planned !== undefined && entry.eaten !== entry.planned &&
          <Txt color={colors.muted} size={12}>برنامه: {num(entry.planned)} گرم</Txt>}
      </View>
    </View>
    <Button label={label} icon={entry.eaten === undefined ? 'plus' : 'edit-2'} variant={entry.eaten === undefined ? 'light' : 'outline'} onPress={action} />
  </View>
}

const styles = StyleSheet.create({
  hero: { borderRadius: 25, backgroundColor: '#203f30', overflow: 'hidden', minHeight: 208, justifyContent: 'center' },
  heroWide: { minHeight: 248 },
  heroImage: { position: 'absolute', top: 0, left: 0, bottom: 0, width: '57%', height: '100%', resizeMode: 'cover' },
  heroFade: { position: 'absolute', top: 0, left: '16%', bottom: 0, width: '43%' },
  summary: { padding: 21, gap: 19, alignSelf: 'flex-end', width: '100%' },
  summaryWide: { padding: 26, width: '56%' },
  heroIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#ffffff20', justifyContent: 'center', alignItems: 'center' },
  day: { flex: 1, minHeight: 66, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  mealRow: { ...ui.row, gap: 12, paddingVertical: 7, justifyContent: 'space-between' },
})
