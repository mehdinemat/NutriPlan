import { minutesAt, timeText } from './wellness'
import { useState } from 'react'
import { Image, Switch, TextInput, View } from 'react-native'
import { discard, schedule } from './device'
import { Week } from './cards'
import { FoodPicker, PortionInput, portionGrams } from './food-controls'
import { loadSamples, seedKitchen } from './samples'
import { validBarcode } from './kitchen-model'
import { addDays, dateKey, dateText, meals, newId, readNumber, type Entry, type Food, type Meal } from './model'
import { usePlan } from './store'
import { Button, Field, Hint, Segments, Sheet, Txt, useUI } from './ui'

type Mode = 'planned' | 'eaten'
export type EditorState =
  | { kind: 'entry'; mode: Mode; meal?: Meal; food?: Food; entry?: Entry; photoUri?: string; chooseMode?: boolean }
  | { kind: 'settings' }
  | { kind: 'custom'; barcode?: string; product?: Food }
  | { kind: 'copy' }

export function Editor({
  state,
  date,
  catalog,
  onClose,
  onSaved,
  onBackup,
  onWeight,
  onMeasure,
}: {
  onBackup?: () => void
  onWeight?: () => void
  onMeasure?: (food: Food) => void
  state: EditorState
  date: Date
  catalog: Food[]
  onClose: () => void
  onSaved: (message: string, meal?: Meal) => void
}) {
  const { colors, ui } = useUI()
  const { plan, setPlan, switchMode, mode: profileMode } = usePlan()
  const product = state.kind === 'custom' ? state.product : undefined
  const barcode = state.kind === 'custom' ? (state.barcode ?? product?.barcode) : undefined
  const [pack, setPack] = useState(product?.packGrams?.toString() ?? '')
  const [quiet, setQuiet] = useState(!!plan.quietHours)
  const [quietStart, setQuietStart] = useState(timeText(plan.quietHours?.[0] ?? 1320))
  const [quietEnd, setQuietEnd] = useState(timeText(plan.quietHours?.[1] ?? 420))
  const [simple, setSimple] = useState(plan.simple)
  const existing = state.kind === 'entry' ? state.entry : undefined
  const photo = state.kind === 'entry' ? state.photoUri : undefined
  const [mode, setMode] = useState<Mode>(state.kind === 'entry' ? state.mode : 'eaten')
  const [theme, setTheme] = useState(plan.theme)
  const [profile, setProfile] = useState(plan.name)
  const [fat, setFat] = useState(product?.fat?.toString() ?? '')
  const [carbs, setCarbs] = useState(product?.carbs?.toString() ?? '')
  const [busy, setBusy] = useState(false)
  const [times, setTimes] = useState(() =>
    plan.reminders.map((t, i) => {
      const value = t < 0 ? [480, 780, 990, 1200][i] : t
      return {
        on: t >= 0,
        time: String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0'),
      }
    }),
  )
  const cancel = () => {
    if (!busy) {
      discard(photo)
      onClose()
    }
  }
  const [picked, setPicked] = useState(state.kind === 'entry' ? state.food : undefined)
  const [meal, setMeal] = useState<Meal>(state.kind === 'entry' ? (state.meal ?? 'breakfast') : 'breakfast')
  const [amount, setAmount] = useState(
    picked?.virtualPortions
      ? String((existing?.[mode] ?? existing?.planned ?? 100) / 100)
      : String(
          state.kind === 'entry' && state.mode === 'planned'
            ? (existing?.planned ?? picked?.portions?.[0]?.grams ?? 100)
            : (existing?.eaten ?? existing?.planned ?? picked?.portions?.[0]?.grams ?? 100),
        ),
  )
  const [unit, setUnit] = useState(picked?.virtualPortions ? 1 : 0)
  const [name, setName] = useState(product?.name ?? '')
  const [kcal, setKcal] = useState(
    state.kind === 'settings' ? String(plan.kcalGoal) : (product?.kcal.toString() ?? ''),
  )
  const [protein, setProtein] = useState(
    state.kind === 'settings' ? String(plan.proteinGoal) : (product?.protein.toString() ?? ''),
  )
  const [weight, setWeight] = useState(plan.weightKg === undefined ? '' : String(plan.weightKg))
  const [destination, setDestination] = useState(addDays(date, 1))
  const [error, setError] = useState('')

  const title =
    state.kind === 'settings'
      ? 'اهداف و تنظیمات'
      : state.kind === 'custom'
        ? 'غذای دلخواه'
        : state.kind === 'copy'
          ? 'کپی برنامهٔ روز'
          : (picked?.name ?? (mode === 'planned' ? 'برنامه‌ریزی وعده' : 'ثبت مصرف'))
  const finish = (message: string, savedMeal?: Meal) => {
    onClose()
    onSaved(message, savedMeal)
  }

  async function save() {
    if (state.kind === 'entry') {
      const grams = picked ? portionGrams(picked, amount, unit) : NaN
      if (!picked || !Number.isFinite(grams) || grams <= 0 || grams > 10000) {
        setError('مقدار غذا را به گرم، بین ۰ و ۱۰٬۰۰۰ وارد کنید.')
        return
      }
      const entry: Entry = {
        ...existing,
        id: existing?.id ?? newId(),
        foodId: picked.id,
        meal,
        date: dateKey(date),
        [mode]: grams,
        photoUri: photo ?? existing?.photoUri,
        nutrition: existing?.nutrition ?? {
          kcal: picked.kcal,
          protein: picked.protein,
          carbs: picked.carbs,
          fat: picked.fat,
        },
      }
      setPlan((previous) => ({
        ...previous,
        entries: existing
          ? previous.entries.map((item) => (item.id === existing.id ? entry : item))
          : [...previous.entries, entry],
      }))
      finish(
        mode === 'planned'
          ? 'وعده به برنامه اضافه شد.'
          : `${meals.find((item) => item.id === meal)?.label ?? 'وعده'} ثبت شد.`,
        meal,
      )
      return
    }

    if (state.kind === 'copy') {
      if (dateKey(destination) === dateKey(date)) {
        setError('برای کپی، یک روز دیگر را انتخاب کنید.')
        return
      }
      setPlan((previous) => ({
        ...previous,
        entries: [
          ...previous.entries,
          ...previous.entries
            .filter((entry) => entry.date === dateKey(date) && entry.planned !== undefined)
            .map(({ foodId, meal: copiedMeal, planned }) => ({
              id: newId(),
              date: dateKey(destination),
              foodId,
              meal: copiedMeal,
              planned,
            })),
        ],
      }))
      finish('برنامه به روز انتخاب‌شده اضافه شد.')
      return
    }

    const energy = readNumber(kcal)
    const grams = readNumber(protein)
    const goals = state.kind === 'settings'
    if (
      !Number.isFinite(energy) ||
      !Number.isFinite(grams) ||
      energy < (goals ? 1 : 0) ||
      grams < (goals ? 1 : 0) ||
      energy > (goals ? 15000 : 1000) ||
      grams > (goals ? 1000 : 100)
    ) {
      setError(
        goals ? 'برای هر دو هدف، یک مقدار مثبت وارد کنید.' : 'کالری و پروتئین را برای ۱۰۰ گرم غذا وارد کنید.',
      )
      return
    }

    if (goals) {
      const weightKg = weight.trim() ? readNumber(weight) : undefined
      if (weightKg !== undefined && (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 500)) {
        setError('وزن را بین ۲۰ و ۵۰۰ کیلوگرم وارد کنید.')
        return
      }
      const reminders = times.map(({ on, time }) => {
        if (!on) return -1
        return minutesAt(time) ?? NaN
      })
      if (reminders.some((t) => !Number.isFinite(t))) {
        setError('زمان را به شکل ۰۸:۳۰ وارد کنید.')
        return
      }
      const start = minutesAt(quietStart),
        end = minutesAt(quietEnd)
      if (quiet && (start === undefined || end === undefined || start === end)) {
        setError('زمان‌های متفاوت شروع و پایان ساعت سکوت را به شکل ۲۲:۰۰ وارد کنید.')
        return
      }
      if (reminders.some((t, i) => t !== plan.reminders[i])) {
        setBusy(true)
        try {
          await schedule(reminders)
        } catch (e) {
          setError((e as Error).message)
          setBusy(false)
          return
        }
      }
      setPlan((previous) => ({
        ...previous,
        kcalGoal: energy,
        proteinGoal: grams,
        weightKg,
        theme,
        simple,
        name: profile.trim(),
        reminders,
        quietHours: quiet && start !== undefined && end !== undefined ? [start, end] : null,
      }))
      finish('تنظیمات ذخیره شدند.')
    } else {
      if (!name.trim()) {
        setError('نام غذا را وارد کنید.')
        return
      }
      const values = [carbs, fat].map((value) => (value.trim() ? readNumber(value) : undefined))
      if (values.some((v) => v !== undefined && (!Number.isFinite(v) || v > 100))) {
        setError('چربی و کربوهیدرات را بین صفر و صد گرم وارد کنید.')
        return
      }
      const packGrams = pack.trim() ? readNumber(pack) : undefined
      if (barcode && (!validBarcode(barcode) || !packGrams || packGrams > 50000)) {
        setError('وزن معتبر بسته را به گرم وارد کنید.')
        return
      }
      const food: Food = {
        carbs: values[0],
        fat: values[1],
        id: product?.id ?? newId(),
        barcode,
        packGrams,
        source: barcode ? 'label' : undefined,
        portions: packGrams ? [{ label: 'بسته', grams: packGrams }] : undefined,
        name: name.trim(),
        kcal: energy,
        protein: grams,
        category: 'سفارشی',
      }
      setPlan((previous) => ({
        ...previous,
        entries: product
          ? previous.entries.map((entry) =>
              entry.foodId === product.id && !entry.nutrition
                ? {
                    ...entry,
                    nutrition: {
                      kcal: product.kcal,
                      protein: product.protein,
                      carbs: product.carbs,
                      fat: product.fat,
                    },
                  }
                : entry,
            )
          : previous.entries,
        customFoods: product
          ? previous.customFoods.map((item) => (item.id === food.id ? food : item))
          : [...previous.customFoods, food],
      }))
      finish('غذای دلخواه اضافه شد.')
    }
  }

  return (
    <Sheet
      title={title}
      onClose={cancel}
      footer={
        <>
          {!!error && (
            <Txt accessibilityRole="alert" color={colors.error}>
              {error}
            </Txt>
          )}
          {(state.kind !== 'entry' || picked) && (
            <Button
              disabled={busy}
              label={
                state.kind === 'copy'
                  ? 'کپی برنامه'
                  : state.kind === 'entry' && !existing
                    ? mode === 'planned'
                      ? 'افزودن به برنامه'
                      : 'ثبت در ' + meals.find((m) => m.id === meal)?.label
                    : 'ذخیره'
              }
              icon="check"
              onPress={save}
            />
          )}
        </>
      }
    >
      {state.kind === 'entry' && (
        <>
          <Txt color={colors.muted}>{dateText(date, { weekday: 'long', day: 'numeric', month: 'long' })}</Txt>
          {!picked ? (
            <FoodPicker
              catalog={catalog}
              plan={plan}
              byDate={dateKey(date)}
              onPick={(food) => {
                setPicked(food)
                setAmount(food.virtualPortions ? '1' : String(food.portions?.[0]?.grams ?? 100))
                setUnit(food.virtualPortions ? 1 : 0)
                setError('')
              }}
            />
          ) : (
            <>
              {(photo || existing?.photoUri || picked.photo) && (
                <Image
                  resizeMethod="resize"
                  source={photo || existing?.photoUri ? { uri: photo || existing?.photoUri } : picked.photo}
                  style={{ width: '100%', height: 175, borderRadius: 22 }}
                />
              )}
              {state.chooseMode && (
                <Segments
                  labels={['ثبت مصرف', 'برنامه‌ریزی']}
                  value={mode === 'planned' ? 1 : 0}
                  select={(i) => setMode(i ? 'planned' : 'eaten')}
                />
              )}
              <Segments
                labels={meals.map((item) => item.label)}
                value={meals.findIndex((m) => m.id === meal)}
                select={(i) => setMeal(meals[i].id)}
              />
              <Hint>
                {picked.source === 'label'
                  ? 'منبع ارزش غذایی برچسب بسته است.'
                  : picked.source === 'recipe'
                    ? 'ارزش غذایی از مواد دستور محاسبه شده است.'
                    : picked.category === 'سفارشی'
                      ? 'ارزش غذایی را کاربر وارد کرده است.'
                      : 'ارزش غذایی تخمینی است.'}
                {!picked.virtualPortions && ' مقادیر مبنا برای ۱۰۰ گرم هستند.'}
                {picked.packGrams ? ' · وزن بسته ' + picked.packGrams + ' گرم' : ''}
              </Hint>
              {onMeasure && !existing && !photo && !picked.virtualPortions && (
                <Button label="پیمانه‌های من" variant="outline" onPress={() => onMeasure(picked)} />
              )}
              <PortionInput
                food={existing?.nutrition ? { ...picked, ...existing.nutrition } : picked}
                amount={amount}
                unit={unit}
                onChange={(value, chosenUnit) => {
                  setAmount(value)
                  setUnit(chosenUnit)
                  setError('')
                }}
              />
              {!existing && (
                <Button
                  label="تغییر غذا"
                  variant="light"
                  onPress={() => {
                    setPicked(undefined)
                    setError('')
                  }}
                />
              )}
            </>
          )}
        </>
      )}
      {state.kind === 'copy' && (
        <>
          <Txt color={colors.muted}>وعده‌های برنامه‌ریزی‌شده به روز مقصد اضافه می‌شوند.</Txt>
          <Week date={destination} entries={plan.entries} onChange={setDestination} />
        </>
      )}
      {(state.kind === 'settings' || state.kind === 'custom') && (
        <>
          {state.kind === 'custom' && (
            <>
              <Field label="نام غذا" value={name} onChangeText={setName} maxLength={70} />
              <Txt color={colors.muted}>ارزش غذایی را برای ۱۰۰ گرم وارد کنید.</Txt>
              {barcode && (
                <>
                  <Hint>بارکد {barcode}</Hint>
                  <Field label="وزن بسته (گرم)" inputMode="decimal" value={pack} onChangeText={setPack} />
                </>
              )}
            </>
          )}
          {state.kind === 'settings' && (
            <>
              <Field
                label="نام"
                placeholder={plan.demo ? 'سارا' : 'نام شما'}
                value={profile}
                onChangeText={setProfile}
                maxLength={28}
              />
              <Segments
                labels={['سیستم', 'روشن', 'تاریک']}
                value={['system', 'light', 'dark'].indexOf(theme)}
                select={(i) => setTheme(i === 0 ? 'system' : i === 1 ? 'light' : 'dark')}
              />
            </>
          )}
          <Field
            label={state.kind === 'settings' ? 'هدف کالری روزانه (کیلوکالری)' : 'انرژی (کیلوکالری)'}
            inputMode="decimal"
            value={kcal}
            onChangeText={setKcal}
          />
          <Field
            label={state.kind === 'settings' ? 'هدف پروتئین روزانه (گرم)' : 'پروتئین (گرم)'}
            inputMode="decimal"
            value={protein}
            onChangeText={setProtein}
          />
          {state.kind === 'settings' && (
            <>
              <Field
                label="وزن (کیلوگرم، اختیاری)"
                inputMode="decimal"
                placeholder="مثلاً ۷۰"
                secureTextEntry={plan.hideWeight}
                value={weight}
                onChangeText={setWeight}
              />
              <Hint>
                وزن پایه برای تخمین فعالیت‌های تازه، در روزهایی استفاده می‌شود که اندازه‌گیری قبلی ندارند.
              </Hint>
              <Button label="روند وزن" variant="outline" onPress={onWeight ?? (() => {})} />
              {profileMode === 'personal' && (
                <>
                  {' '}
                  <Txt weight="bold">یادآور روزانهٔ وعده‌ها</Txt>
                  <Hint>
                    زمان را به شکل ۲۴ ساعته وارد کنید. حالت کم‌مصرف گوشی ممکن است اعلان را به تأخیر بیندازد.
                  </Hint>
                  <View style={[ui.card, { padding: 12, gap: 12 }]}>
                    {meals.map(({ id, label }, i) => (
                      <View key={id} style={ui.between}>
                        <Txt>{label}</Txt>
                        <TextInput
                          accessible
                          accessibilityLabel={'زمان ' + label}
                          style={[ui.input, { width: 95, textAlign: 'center', opacity: times[i].on ? 1 : 0.65 }]}
                          value={times[i].time}
                          maxLength={5}
                          onChangeText={(time) =>
                            setTimes((prev) => prev.map((r, j) => (i === j ? { ...r, time } : r)))
                          }
                        />
                        <Switch
                          accessibilityLabel={'یادآور ' + label}
                          value={times[i].on}
                          onValueChange={(on) =>
                            setTimes((prev) => prev.map((r, j) => (i === j ? { ...r, on } : r)))
                          }
                        />
                      </View>
                    ))}
                  </View>
                  <View style={ui.between}>
                    <Txt weight="bold">ساعت سکوت</Txt>
                    <Switch accessibilityLabel="ساعت سکوت" value={quiet} onValueChange={setQuiet} />
                  </View>
                  {quiet && (
                    <>
                      <Field
                        label="شروع ساعت سکوت"
                        maxLength={5}
                        value={quietStart}
                        onChangeText={setQuietStart}
                      />
                      <Field label="پایان ساعت سکوت" maxLength={5} value={quietEnd} onChangeText={setQuietEnd} />
                    </>
                  )}
                  <Hint>
                    با ثبت وعده، یادآوری آن روز لغو می‌شود. از خود اعلان هم می‌توانید ۳۰ دقیقه صبر کنید یا یادآوری
                    امروز را کنار بگذارید.
                  </Hint>
                </>
              )}
            </>
          )}
          {state.kind === 'custom' && (
            <>
              <Field label="کربوهیدرات (گرم، اختیاری)" inputMode="decimal" value={carbs} onChangeText={setCarbs} />
              <Field label="چربی (گرم، اختیاری)" inputMode="decimal" value={fat} onChangeText={setFat} />
            </>
          )}
          {state.kind === 'settings' && (
            <>
              <View style={ui.between}>
                <Txt>نمای ساده</Txt>
                <Switch accessibilityLabel="نمای ساده" value={simple} onValueChange={setSimple} />
              </View>
              {profileMode === 'personal' && (
                <Button label="پشتیبان و انتقال اطلاعات" variant="outline" onPress={onBackup ?? (() => {})} />
              )}
              <Button
                label={profileMode === 'demo' ? 'خروج از محیط آزمایشی' : 'دیدن نمونه'}
                variant="light"
                onPress={() => {
                  switchMode(profileMode === 'demo' ? 'personal' : 'demo')
                  onClose()
                }}
              />
              {profileMode === 'demo' && (
                <Button
                  label="بارگذاری دوبارهٔ نمونه‌ها"
                  variant="outline"
                  onPress={() => {
                    setPlan((previous) =>
                      seedKitchen(
                        loadSamples(
                          {
                            ...previous,
                            customFoods: previous.customFoods.filter((f) => !f.id.startsWith('sample-')),
                            kitchen: {
                              ...previous.kitchen,
                              recipes: previous.kitchen.recipes.filter((r) => !r.id.startsWith('sample-')),
                            },
                          },
                          new Date(),
                        ),
                      ),
                    )
                    finish('نمونه‌ها بارگذاری شدند.')
                  }}
                />
              )}
            </>
          )}
        </>
      )}
      {existing && state.kind === 'entry' && (
        <Button
          label={state.mode === 'planned' ? 'حذف از برنامه' : 'حذف ثبت مصرف'}
          variant="outline"
          onPress={() => {
            const field = state.mode
            setPlan((previous) => ({
              ...previous,
              entries: previous.entries.flatMap((entry) => {
                if (entry.id !== existing.id) return [entry]
                const changed = {
                  ...entry,
                  [field]: undefined,
                  photoUri: field === 'eaten' ? undefined : entry.photoUri,
                }
                return changed.planned === undefined && changed.eaten === undefined ? [] : [changed]
              }),
            }))
            finish('تغییر ذخیره شد.')
          }}
        />
      )}
    </Sheet>
  )
}
