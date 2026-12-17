import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { FoodImage } from './cards'
import { foodMatches, num, readNumber, recentFoods, type Food, type Plan } from './model'
import { Button, colors, Field, Icon, Txt, ui } from './ui'

export function FavoriteButton({ food, selected, onPress }: { food: Food; selected: boolean; onPress: () => void }) {
  const label = selected ? `حذف ${food.name} از محبوب‌ها` : `افزودن ${food.name} به محبوب‌ها`
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
    style={[styles.favorite, selected && styles.active]} onPress={onPress}>
    <Icon name="heart" color={selected ? '#9e3d32' : colors.muted} size={19} />
  </Pressable>
}

export function FoodPicker({ catalog, plan, byDate, onPick }: { catalog: Food[]; plan: Plan; byDate: string; onPick: (food: Food) => void }) {
  const [search, setSearch] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const recent = !favoritesOnly && !search.trim() ? recentFoods(plan.entries, catalog, byDate) : []
  const matches = catalog.filter(food => foodMatches(food, search) && (!favoritesOnly || plan.favoriteFoodIds.includes(food.id)))

  return <>
    <Field label="نام غذا" placeholder="مثلاً قورمه‌سبزی یا برنج" value={search} onChangeText={setSearch} />
    <View style={[ui.row, { gap: 6 }]}>
      <Button label="همهٔ غذاها" variant={favoritesOnly ? 'outline' : 'light'} onPress={() => setFavoritesOnly(false)} />
      <Button label="محبوب‌ها" icon="heart" variant={favoritesOnly ? 'light' : 'outline'} onPress={() => setFavoritesOnly(true)} />
    </View>
    {recent.length > 0 && <View style={{ gap: 6 }}>
      <Txt size={14} weight="bold">اخیراً ثبت‌شده</Txt>
      <View style={[ui.row, { gap: 6, flexWrap: 'wrap' }]}>
        {recent.map(food => <Button key={food.id} label={food.name} variant="outline" onPress={() => onPick(food)} />)}
      </View>
    </View>}
    {matches.map(food => <Pressable key={food.id} accessibilityRole="button" accessibilityLabel={food.name} onPress={() => onPick(food)} style={styles.result}>
      <FoodImage food={food} size={38} />
      <Txt weight="bold" style={{ flex: 1 }}>{food.name}</Txt>
      {plan.favoriteFoodIds.includes(food.id) && <Icon name="heart" size={17} color="#9e3d32" />}
    </Pressable>)}
    {!matches.length && <Txt color={colors.muted}>{favoritesOnly && !search.trim() ? 'هنوز غذای محبوبی انتخاب نشده.' : 'غذایی با این نام پیدا نشد.'}</Txt>}
  </>
}

export function PortionInput({ food, amount, unit, onChange }: {
  food: Food
  amount: string
  unit: number
  onChange: (amount: string, unit: number) => void
}) {
  const selected = food.portions?.[unit - 1]
  const grams = portionGrams(food, amount, unit)
  return <View style={{ gap: 8 }}>
    {!!food.portions?.length && <View style={[ui.row, { gap: 6, flexWrap: 'wrap' }]}>
      {['گرم', ...food.portions.map(portion => portion.label)].map((label, index) =>
        <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: unit === index }}
          style={[styles.unit, unit === index && styles.active]} onPress={() => {
            if (unit !== index) onChange(index === 0 && Number.isFinite(grams) ? String(grams) : index === 0 ? '100' : '1', index)
          }}>
          <Txt size={14} weight={unit === index ? 'bold' : 'medium'}>{label}</Txt>
        </Pressable>)}
    </View>}
    <Field label={selected ? `مقدار (${selected.label})` : 'مقدار (گرم)'} inputMode="decimal"
      value={amount} onChangeText={value => onChange(value, unit)} />
    {selected && <Txt size={13} color={colors.muted}>
      هر {selected.label} حدود {num(selected.grams)} گرم{Number.isFinite(grams) && grams > 0 ? ` · مقدار انتخابی حدود ${num(grams)} گرم` : ''}
    </Txt>}
    {Number.isFinite(grams) && grams > 0 && <Txt size={14} color={colors.muted}>
      {num(Math.round(food.kcal * grams / 100))} کیلوکالری · {num(food.protein * grams / 100)} گرم پروتئین
    </Txt>}
  </View>
}

export function portionGrams(food: Food, amount: string, unit: number) {
  const grams = readNumber(amount) * (food.portions?.[unit - 1]?.grams ?? 1)
  return Math.round(grams * 100) / 100
}

const styles = StyleSheet.create({
  favorite: { ...ui.iconButton },
  active: { backgroundColor: colors.tint, borderColor: colors.green },
  result: { ...ui.row, minHeight: 52, gap: 10, paddingHorizontal: 8, backgroundColor: colors.tint, borderRadius: 12 },
  unit: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 11, borderWidth: 1, borderColor: colors.line },
})
