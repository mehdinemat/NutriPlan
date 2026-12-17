import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { FoodImage } from './cards'
import { dateKey, dateText, newId, num, readNumber, type Entry, type Food, type Meal } from './model'
import { usePlan } from './store'
import { Button, colors, Field, IconButton, Txt, ui } from './ui'

export function QuickMeal({ date, meal, label, previous, catalog, onClose, onSaved }: {
  date: Date; meal: Meal; label: string; previous: Entry[]; catalog: Food[]; onClose: () => void; onSaved: (text: string) => void
}) {
  const { setPlan } = usePlan()
  const [amounts, setAmounts] = useState(() => previous.map(entry => String(entry.eaten)))
  const [error, setError] = useState('')
  const day = dateKey(date)
  const parts = previous.map((entry, index) => ({ food: catalog.find(food => food.id === entry.foodId)!, grams: readNumber(amounts[index]) }))
  const valid = parts.every(({ grams }) => Number.isFinite(grams) && grams > 0 && grams <= 10000)
  const calories = valid ? parts.reduce((sum, { food, grams }) => sum + food.kcal * grams / 100, 0) : undefined

  function save() {
    if (!valid) {
      setError('برای هر غذا مقداری بیشتر از صفر و حداکثر ۱۰٬۰۰۰ گرم وارد کنید.')
      return
    }
    const items: Entry[] = parts.map(({ food, grams }) => ({ id: newId(), date: day, meal, foodId: food.id, eaten: grams }))
    setPlan(plan => {
      if (plan.entries.some(entry => entry.date === day && entry.meal === meal && entry.eaten !== undefined)) return plan
      const entries = [...plan.entries]
      for (const item of items) {
        const planned = entries.findIndex(entry => entry.date === day && entry.meal === meal
          && entry.foodId === item.foodId && entry.eaten === undefined)
        if (planned === -1) entries.push(item)
        else entries[planned] = { ...entries[planned], eaten: item.eaten }
      }
      return { ...plan, entries }
    })
    onClose()
    onSaved(`${label} ثبت شد.`)
  }

  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
      <Pressable onPress={onClose} accessible={false} style={styles.scrim} />
      <View accessibilityViewIsModal style={[ui.card, styles.panel]}>
        <View style={[ui.row, { justifyContent: 'space-between', gap: 8 }]}>
          <Txt size={21} accessibilityRole="header" weight="bold" style={{ flex: 1 }}>تکرار آخرین {label}</Txt>
          <IconButton icon="x" label="بستن" onPress={onClose} />
        </View>
        <Txt size={14} color={colors.muted}>ثبت برای {dateText(date, { weekday: 'long', day: 'numeric', month: 'long' })}</Txt>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 2 }}>
          {parts.map(({ food }, index) => <View key={previous[index].id} style={[ui.card, { padding: 10, gap: 8 }]}>
            <View style={[ui.row, { gap: 8 }]}>
              <FoodImage food={food} size={36} /><Txt weight="bold" style={{ flex: 1 }}>{food.name}</Txt>
            </View>
            <Field label={`مقدار ${food.name} (گرم)`} inputMode="decimal" value={amounts[index]}
              onChangeText={value => setAmounts(current => current.map((amount, position) => position === index ? value : amount))} />
          </View>)}
        </ScrollView>
        {calories !== undefined && <Txt weight="bold">مجموع وعده · {num(Math.round(calories))} کیلوکالری</Txt>}
        {!!error && <Txt accessibilityRole="alert" color="#a03328">{error}</Txt>}
        <Button label="ثبت این وعده" icon="check" onPress={save} />
      </View>
    </KeyboardAvoidingView>
  </Modal>
}

const styles = StyleSheet.create({
  overlay: { flex: 1, padding: 14, alignItems: 'center', justifyContent: 'center' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: '#142d21a6' },
  panel: { width: '100%', maxWidth: 500, maxHeight: '92%', padding: 15, gap: 10 },
})
