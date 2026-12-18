import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { FoodImage } from './cards'
import { foodMatches, num, readNumber, recentFoods, type Food, type Plan } from './model'
import { Button, Field, Icon, IconButton, Txt, useUI } from './ui'

export function FavoriteButton({
  food,
  selected,
  onPress,
}: {
  food: Food
  selected: boolean
  onPress: () => void
}) {
  const { colors, ui } = useUI()
  const styles = getStyles(colors, ui)
  const label = selected ? `حذف ${food.name} از محبوب‌ها` : `افزودن ${food.name} به محبوب‌ها`
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={styles.favorite}
      onPress={onPress}
    >
      {selected ? (
        <Txt color="#e56e66" size={24}>
          ♥
        </Txt>
      ) : (
        <Icon name="heart" color={colors.muted} size={20} />
      )}
    </Pressable>
  )
}

export function FoodPicker({
  catalog,
  plan,
  byDate,
  onPick,
}: {
  catalog: Food[]
  plan: Plan
  byDate: string
  onPick: (food: Food) => void
}) {
  const { colors, ui } = useUI()
  const styles = getStyles(colors, ui)
  const [search, setSearch] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const recent = !favoritesOnly && !search.trim() ? recentFoods(plan.entries, catalog, byDate) : []
  const matches = catalog.filter(
    (food) => foodMatches(food, search) && (!favoritesOnly || plan.favoriteFoodIds.includes(food.id)),
  )

  return (
    <>
      <Field label="نام غذا" placeholder="مثلاً قورمه‌سبزی یا برنج" value={search} onChangeText={setSearch} />
      <View style={[ui.row, { gap: 6 }]}>
        <Button
          label="همهٔ غذاها"
          variant={favoritesOnly ? 'outline' : 'light'}
          onPress={() => setFavoritesOnly(false)}
        />
        <Button
          label="محبوب‌ها"
          icon="heart"
          variant={favoritesOnly ? 'light' : 'outline'}
          onPress={() => setFavoritesOnly(true)}
        />
      </View>
      {recent.length > 0 && (
        <View style={{ gap: 6 }}>
          <Txt size={14} weight="bold">
            اخیراً ثبت‌شده
          </Txt>
          <View style={[ui.row, { gap: 6, flexWrap: 'wrap' }]}>
            {recent.map((food) => (
              <Button key={food.id} label={food.name} variant="outline" onPress={() => onPick(food)} />
            ))}
          </View>
        </View>
      )}
      {matches.map((food) => (
        <Pressable
          key={food.id}
          accessibilityRole="button"
          accessibilityLabel={food.name}
          onPress={() => onPick(food)}
          style={styles.result}
        >
          <FoodImage food={food} size={38} />
          <Txt weight="bold" style={{ flex: 1 }}>
            {food.name}
          </Txt>
          {plan.favoriteFoodIds.includes(food.id) && <Icon name="heart" size={17} color="#9e3d32" />}
        </Pressable>
      ))}
      {!matches.length && (
        <Txt color={colors.muted}>
          {favoritesOnly && !search.trim() ? 'هنوز غذای محبوبی انتخاب نشده.' : 'غذایی با این نام پیدا نشد.'}
        </Txt>
      )}
    </>
  )
}

export function PortionInput({
  food,
  amount,
  unit,
  onChange,
}: {
  food: Food
  amount: string
  unit: number
  onChange: (amount: string, unit: number) => void
}) {
  const { colors, ui } = useUI()
  const styles = getStyles(colors, ui)
  const selected = food.portions?.[unit - 1]
  const grams = portionGrams(food, amount, unit)
  return (
    <View style={{ gap: 8 }}>
      {!!food.portions?.length && (
        <View style={[ui.row, { gap: 6, flexWrap: 'wrap' }]}>
          {['گرم', ...food.portions.map((portion) => portion.label)].map((label, index) =>
            food.virtualPortions && index === 0 ? null : (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: unit === index }}
                style={[styles.unit, unit === index && styles.active]}
                onPress={() => {
                  if (unit !== index)
                    onChange(
                      index === 0 && Number.isFinite(grams) ? String(grams) : index === 0 ? '100' : '1',
                      index,
                    )
                }}
              >
                <Txt size={14} weight={unit === index ? 'bold' : 'medium'}>
                  {label}
                </Txt>
              </Pressable>
            ),
          )}
        </View>
      )}
      <View style={[ui.between, ui.card, { padding: 12 }]}>
        <IconButton
          label="افزایش مقدار"
          icon="plus"
          onPress={() => onChange(String((readNumber(amount) || 0) + (unit ? 1 : 10)), unit)}
        />
        <Field
          style={{ textAlign: 'center', fontSize: 23, borderWidth: 0 }}
          label={selected ? `مقدار (${selected.label})` : 'مقدار (گرم)'}
          inputMode="decimal"
          value={amount}
          onChangeText={(value) => onChange(value, unit)}
        />
        <IconButton
          label="کاهش مقدار"
          icon="minus"
          onPress={() =>
            onChange(String(Math.max(unit ? 0.5 : 1, (readNumber(amount) || 0) - (unit ? 1 : 10))), unit)
          }
        />
      </View>
      {selected && !food.virtualPortions && (
        <Txt size={13} color={colors.muted}>
          هر {selected.label} حدود {num(selected.grams)} گرم
          {Number.isFinite(grams) && grams > 0 ? ` · مقدار انتخابی حدود ${num(grams)} گرم` : ''}
        </Txt>
      )}
      {Number.isFinite(grams) && grams > 0 && (
        <View style={[ui.between, ui.card, { padding: 14 }]}>
          {['کالری', 'پروتئین', 'کربوهیدرات', 'چربی'].map((label, i) => {
            const value = [food.kcal, food.protein, food.carbs, food.fat][i]
            return (
              <View style={[ui.center, { flexShrink: 1 }]} key={label}>
                <Txt size={12} color={colors.muted}>
                  {label}
                </Txt>
                <Txt weight="bold">
                  {value == null
                    ? '—'
                    : i
                      ? num((value * grams) / 100) + ' گ'
                      : num(Math.round((value * grams) / 100))}
                </Txt>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}

export function portionGrams(food: Food, amount: string, unit: number) {
  const grams = readNumber(amount) * (food.portions?.[unit - 1]?.grams ?? 1)
  return Math.round(grams * 100) / 100
}

const getStyles = (colors: ReturnType<typeof useUI>['colors'], ui: ReturnType<typeof useUI>['ui']) =>
  StyleSheet.create({
    favorite: { ...ui.iconButton },
    active: { backgroundColor: colors.tint, borderColor: colors.green },
    result: {
      ...ui.row,
      minHeight: 52,
      gap: 10,
      paddingHorizontal: 8,
      backgroundColor: colors.tint,
      borderRadius: 12,
    },
    unit: {
      minHeight: 44,
      paddingHorizontal: 12,
      justifyContent: 'center',
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.line,
    },
  })
