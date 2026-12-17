import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native'
import { FoodImage, Week } from './cards'
import { FoodPicker, PortionInput, portionGrams } from './food-controls'
import { clearSamples, loadSamples } from './samples'
import { addDays, dateKey, dateText, meals, newId, readNumber, type Entry, type Food, type Meal } from './model'
import { usePlan } from './store'
import { Button, colors, Field, IconButton, Txt, ui } from './ui'

type Mode = 'planned' | 'eaten'
export type EditorState =
  | { kind: 'entry'; mode: Mode; meal?: Meal; food?: Food; entry?: Entry }
  | { kind: 'settings' } | { kind: 'custom' } | { kind: 'copy' }

export function Editor({ state, date, catalog, onClose, onSaved }: {
  state: EditorState; date: Date; catalog: Food[]; onClose: () => void; onSaved: (message: string, meal?: Meal) => void
}) {
  const { plan, setPlan } = usePlan()
  const existing = state.kind === 'entry' ? state.entry : undefined
  const [picked, setPicked] = useState(state.kind === 'entry' ? state.food : undefined)
  const [meal, setMeal] = useState<Meal>(state.kind === 'entry' ? state.meal ?? 'breakfast' : 'breakfast')
  const [amount, setAmount] = useState(String(state.kind === 'entry' && state.mode === 'planned' ? existing?.planned ?? 100 : existing?.eaten ?? existing?.planned ?? 100))
  const [unit, setUnit] = useState(0)
  const [sampleAction, setSampleAction] = useState<'load' | 'clear'>()
  const [name, setName] = useState('')
  const [kcal, setKcal] = useState(state.kind === 'settings' ? String(plan.kcalGoal) : '')
  const [protein, setProtein] = useState(state.kind === 'settings' ? String(plan.proteinGoal) : '')
  const [weight, setWeight] = useState(plan.weightKg === undefined ? '' : String(plan.weightKg))
  const [destination, setDestination] = useState(addDays(date, 1))
  const [error, setError] = useState('')

  const title = state.kind === 'settings' ? 'اهداف و تنظیمات'
    : state.kind === 'custom' ? 'غذای دلخواه'
    : state.kind === 'copy' ? 'کپی برنامهٔ روز'
    : state.mode === 'planned' ? 'برنامه‌ریزی وعده' : 'ثبت مصرف'
  const finish = (message: string, savedMeal?: Meal) => { onClose(); onSaved(message, savedMeal) }

  function save() {
    if (state.kind === 'entry') {
      const grams = picked ? portionGrams(picked, amount, unit) : NaN
      if (!picked || !Number.isFinite(grams) || grams <= 0 || grams > 10000) {
        setError('مقدار غذا را به گرم، بین ۰ و ۱۰٬۰۰۰ وارد کنید.')
        return
      }
      const entry: Entry = { ...existing, id: existing?.id ?? newId(), foodId: picked.id, meal, date: dateKey(date), [state.mode]: grams }
      setPlan(previous => ({
        ...previous,
        entries: existing ? previous.entries.map(item => item.id === existing.id ? entry : item) : [...previous.entries, entry],
      }))
      finish(state.mode === 'planned' ? 'وعده به برنامه اضافه شد.' : `${meals.find(item => item.id === meal)?.label ?? 'وعده'} ثبت شد.`, meal)
      return
    }

    if (state.kind === 'copy') {
      if (dateKey(destination) === dateKey(date)) {
        setError('برای کپی، یک روز دیگر را انتخاب کنید.')
        return
      }
      setPlan(previous => ({
        ...previous,
        entries: [...previous.entries, ...previous.entries.filter(entry => entry.date === dateKey(date) && entry.planned !== undefined)
          .map(({ foodId, meal: copiedMeal, planned }) => ({ id: newId(), date: dateKey(destination), foodId, meal: copiedMeal, planned }))],
      }))
      finish('برنامه به روز انتخاب‌شده اضافه شد.')
      return
    }

    const energy = readNumber(kcal)
    const grams = readNumber(protein)
    const goals = state.kind === 'settings'
    if (!Number.isFinite(energy) || !Number.isFinite(grams) || energy < (goals ? 1 : 0) || grams < (goals ? 1 : 0)
      || energy > (goals ? 15000 : 1000) || grams > (goals ? 1000 : 100)) {
      setError(goals ? 'برای هر دو هدف، یک مقدار مثبت وارد کنید.' : 'کالری و پروتئین را برای ۱۰۰ گرم غذا وارد کنید.')
      return
    }

    if (goals) {
      const weightKg = weight.trim() ? readNumber(weight) : undefined
      if (weightKg !== undefined && (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 500)) {
        setError('وزن را بین ۲۰ و ۵۰۰ کیلوگرم وارد کنید.')
        return
      }
      setPlan(previous => ({ ...previous, kcalGoal: energy, proteinGoal: grams, weightKg }))
      finish('تنظیمات ذخیره شدند.')
    } else {
      if (!name.trim()) {
        setError('نام غذا را وارد کنید.')
        return
      }
      const food: Food = { id: newId(), name: name.trim(), kcal: energy, protein: grams, category: 'سفارشی' }
      setPlan(previous => ({ ...previous, customFoods: [...previous.customFoods, food] }))
      finish('غذای دلخواه اضافه شد.')
    }
  }

  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 14 }}>
      <Pressable onPress={onClose} accessible={false} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#142d21a6' }} />
      <View accessibilityViewIsModal style={[ui.card, { width: '100%', maxWidth: 500, maxHeight: '92%', padding: 18, gap: 14 }]}>
        <View style={[ui.row, { justifyContent: 'space-between', gap: 10 }]}>
          <Txt accessibilityRole="header" size={22} weight="bold">{title}</Txt>
          <IconButton icon="x" label="بستن" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 13, paddingBottom: 4 }}>
          {state.kind === 'entry' && <>
            <Txt color={colors.muted}>{dateText(date, { weekday: "long", day: "numeric", month: "long" })}</Txt>
            {!picked ? <FoodPicker catalog={catalog} plan={plan} byDate={dateKey(date)} onPick={food => {
              setPicked(food)
              setAmount(String(food.portions?.[0]?.grams ?? 100))
              setUnit(0)
              setError('')
            }} /> : <>
              <View style={[ui.row, { gap: 10 }]}>
                <FoodImage food={picked} size={44} />
                <Txt weight="bold" style={{ flex: 1 }}>{picked.name}</Txt>
                {!existing && <Button label="تغییر غذا" variant="light" onPress={() => { setPicked(undefined); setError('') }} />}
              </View>
              <Txt size={14} weight="bold">وعده</Txt>
              <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
                {meals.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: meal === item.id }}
                  onPress={() => setMeal(item.id)} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 11,
                    backgroundColor: meal === item.id ? colors.green : colors.tint }}>
                  <Txt size={14} color={meal === item.id ? colors.white : colors.green}>{item.label}</Txt>
                </Pressable>)}
              </View>
              <PortionInput food={picked} amount={amount} unit={unit} onChange={(value, chosenUnit) => {
                setAmount(value)
                setUnit(chosenUnit)
                setError('')
              }} />
            </>}
          </>}
          {state.kind === 'copy' && <>
            <Txt color={colors.muted}>وعده‌های برنامه‌ریزی‌شده به روز مقصد اضافه می‌شوند.</Txt>
            <Week date={destination} entries={plan.entries} onChange={setDestination} />
          </>}
          {(state.kind === 'settings' || state.kind === 'custom') && <>
            {state.kind === 'custom' && <>
              <Field label="نام غذا" value={name} onChangeText={setName} maxLength={70} />
              <Txt color={colors.muted}>ارزش غذایی را برای ۱۰۰ گرم وارد کنید.</Txt>
            </>}
            <Field label={state.kind === 'settings' ? 'هدف کالری روزانه (کیلوکالری)' : 'انرژی (کیلوکالری)'} inputMode="decimal" value={kcal} onChangeText={setKcal} />
            <Field label={state.kind === 'settings' ? 'هدف پروتئین روزانه (گرم)' : 'پروتئین (گرم)'} inputMode="decimal" value={protein} onChangeText={setProtein} />
            {state.kind === 'settings' && <>
              <Field label="وزن (کیلوگرم، اختیاری)" inputMode="decimal" placeholder="مثلاً ۷۰" value={weight} onChangeText={setWeight} />
              <Txt size={13} color={colors.muted}>از وزن فعلی برای تخمین کالری فعالیت‌های ثبت‌شده استفاده می‌شود.</Txt>
            </>}
            {state.kind === 'settings' && <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 }}>
              <Txt accessibilityRole="header" weight="bold">داده‌های نمونه</Txt>
              <Txt size={13} color={colors.muted}>چند روز وعده و فعالیت آزمایشی برای دیدن بخش‌های برنامه.</Txt>
              {sampleAction ? <>
                <Txt size={14}>{sampleAction === 'load'
                  ? 'نمونه‌های قبلی با نمونه‌های جدید جایگزین می‌شوند. وعده‌ها و فعالیت‌های شخصی باقی می‌مانند.'
                  : 'فقط وعده‌ها و فعالیت‌های نمونه حذف می‌شوند.'}</Txt>
                <Button label={sampleAction === 'load' ? 'تأیید بارگذاری نمونه‌ها' : 'تأیید حذف نمونه‌ها'} variant="light" onPress={() => {
                  const today = new Date()
                  setPlan(previous => sampleAction === 'load' ? loadSamples(previous, today) : clearSamples(previous))
                  finish(sampleAction === 'load' ? 'داده‌های نمونه بارگذاری شدند.' : 'داده‌های نمونه حذف شدند.')
                }} />
                <Button label="انصراف" variant="outline" onPress={() => setSampleAction(undefined)} />
              </> : <>
                <Button label="بارگذاری داده‌های نمونه" icon="download" variant="outline" onPress={() => setSampleAction('load')} />
                {plan.demo && <Button label="حذف داده‌های نمونه" variant="outline" onPress={() => setSampleAction('clear')} />}
              </>}
            </View>}

          </>}
          {!!error && <Txt accessibilityRole="alert" color="#a03328">{error}</Txt>}
        </ScrollView>
        {(state.kind !== 'entry' || picked) && <Button label={state.kind === 'copy' ? 'کپی برنامه' : 'ذخیره'} icon="check" onPress={save} />}
        {existing && state.kind === 'entry' && <Button label={state.mode === 'planned' ? 'حذف از برنامه' : 'حذف ثبت مصرف'} variant="outline" onPress={() => {
          const field = state.mode
          setPlan(previous => ({
            ...previous,
            entries: previous.entries.flatMap(entry => {
              if (entry.id !== existing.id) return [entry]
              const changed = { ...entry, [field]: undefined }
              return changed.planned === undefined && changed.eaten === undefined ? [] : [changed]
            }),
          }))
          finish('تغییر ذخیره شد.')
        }} />}
      </View>
    </KeyboardAvoidingView>
  </Modal>
}
