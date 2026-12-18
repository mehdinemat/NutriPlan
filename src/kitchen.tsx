import { useState } from 'react'
import { View } from 'react-native'
import { FoodPicker } from './food-controls'
import { native } from './device'
import { barcodeDigits, recipeCost, recipeFood, validBarcode, type Ingredient, type Recipe } from './kitchen-model'
import { dateKey, dateText, newId, num, readNumber, weekOf, type Entry, type Food } from './model'
import { usePlan } from './store'
import { Button, Field, Hint, Sheet, Txt, useUI } from './ui'

export function recentRecipes(recipes: Recipe[]) {
  return recipes.filter((recipe) => !recipes.some((next) => next.previous === recipe.id))
}

export function RecipeSheet({ catalog, onClose }: { catalog: Food[]; onClose: () => void }) {
  const { plan, setPlan } = usePlan()
  const { colors, ui } = useUI()
  const [recipe, setRecipe] = useState<Recipe>()
  const [editing, setEditing] = useState(false)
  const [picking, setPicking] = useState(false)
  const [name, setName] = useState('')
  const [weight, setWeight] = useState('')
  const [portions, setPortions] = useState('4')
  const [minutes, setMinutes] = useState('30')
  const [ingredients, setIngredients] = useState<{ foodId: string; grams: string }[]>([])
  const [error, setError] = useState('')
  const candidates = catalog.filter((food) => food.source !== 'recipe')
  function open(item?: Recipe) {
    setRecipe(item)
    setEditing(true)
    setName(item?.name ?? '')
    setWeight(item?.yieldGrams?.toString() ?? '')
    setPortions(String(item?.servings ?? 4))
    setMinutes(String(item?.minutes ?? 30))
    setIngredients(item?.ingredients.map((row) => ({ ...row, grams: String(row.grams) })) ?? [])
    setError('')
  }
  function draft(): Recipe | undefined {
    const servings = readNumber(portions),
      minutesCount = readNumber(minutes)
    const yieldGrams = weight.trim() ? readNumber(weight) : undefined
    const portionsValid = Number.isInteger(servings) && servings >= 1 && servings <= 100
    const weightValid = yieldGrams === undefined || (yieldGrams > 0 && yieldGrams <= 100000)
    if (
      !name.trim() ||
      !ingredients.length ||
      !portionsValid ||
      !weightValid ||
      !Number.isInteger(minutesCount) ||
      minutesCount < 1 ||
      minutesCount > 1440
    )
      return
    const rows: Ingredient[] = ingredients.map((row) => ({ foodId: row.foodId, grams: readNumber(row.grams) }))
    if (
      rows.some(
        (row) => !(row.grams > 0 && row.grams <= 50000) || !candidates.some((food) => food.id === row.foodId),
      )
    )
      return
    return {
      id: newId(),
      name: name.trim(),
      ingredients: rows,
      yieldGrams,
      servings,
      minutes: minutesCount,
      version: (recipe?.version ?? 0) + 1,
      previous: recipe?.id,
    }
  }
  const preview = draft()
  const nutrition = preview && recipeFood(preview, catalog)
  function save() {
    const entry = draft()
    if (!entry) {
      setError('نام، مقدار مواد، تعداد سهم، زمان و وزن پخته را بررسی کنید. وزن پخته اختیاری است.')
      return
    }
    const food = recipeFood(entry, catalog)
    setPlan((p) => ({
      ...p,
      customFoods: [...p.customFoods, food],
      kitchen: { ...p.kitchen, recipes: [...p.kitchen.recipes, entry] },
    }))
    setEditing(false)
  }
  return (
    <Sheet
      title={editing ? 'دستور غذا' : 'دستورهای من'}
      onClose={() => (picking ? setPicking(false) : editing ? setEditing(false) : onClose())}
    >
      {!editing ? (
        <>
          <Button label="دستور تازه" icon="plus" onPress={() => open()} />
          {recentRecipes(plan.kitchen.recipes).map((item) => (
            <Button key={item.id} label={item.name} variant="light" onPress={() => open(item)} />
          ))}
        </>
      ) : picking ? (
        <FoodPicker
          plan={plan}
          catalog={candidates}
          byDate={dateKey(new Date())}
          onPick={(food) => {
            if (!ingredients.some((row) => row.foodId === food.id))
              setIngredients([...ingredients, { foodId: food.id, grams: '' }])
            setPicking(false)
          }}
        />
      ) : (
        <>
          <Field label="نام دستور" value={name} onChangeText={setName} maxLength={70} />
          {ingredients.map((row, index) => (
            <View key={row.foodId} style={[ui.card, { padding: 12, gap: 8 }]}>
              <Field
                label={(candidates.find((food) => food.id === row.foodId)?.name ?? row.foodId) + ' (گرم)'}
                value={row.grams}
                inputMode="decimal"
                onChangeText={(grams) =>
                  setIngredients(ingredients.map((current, i) => (i === index ? { ...current, grams } : current)))
                }
              />
              <Button
                label="حذف ماده"
                variant="outline"
                onPress={() => setIngredients(ingredients.filter((_, i) => i !== index))}
              />
            </View>
          ))}
          <Button label="افزودن ماده اولیه یا روغن" icon="plus" variant="light" onPress={() => setPicking(true)} />
          <Field
            label="وزن نهایی پخته (گرم، اختیاری)"
            value={weight}
            onChangeText={setWeight}
            inputMode="decimal"
          />
          <Field label="تعداد سهم مساوی" value={portions} onChangeText={setPortions} inputMode="numeric" />
          <Field label="زمان آشپزی (دقیقه)" value={minutes} onChangeText={setMinutes} inputMode="numeric" />
          <Hint>بدون وزن پخته، ثبت با تعداد سهم انجام می‌شود.</Hint>
          {nutrition && (
            <Txt weight="bold">
              هر سهم حدود {num((nutrition.kcal * (nutrition.portions?.[0].grams ?? 100)) / 100)} کیلوکالری
            </Txt>
          )}
          {!!error && (
            <Txt color={colors.error} accessibilityRole="alert">
              {error}
            </Txt>
          )}
          <Button label="ذخیرهٔ دستور" onPress={save} />
        </>
      )}
    </Sheet>
  )
}

export function MeasureSheet({ food, onClose }: { food: Food; onClose: () => void }) {
  const { plan, setPlan } = usePlan()
  const { colors } = useUI()
  const [label, setLabel] = useState('')
  const [grams, setGrams] = useState('')
  const [error, setError] = useState('')
  const measures = plan.kitchen.measures[food.id] ?? []
  function save() {
    const amount = readNumber(grams),
      name = label.trim()
    if (!name || !(amount > 0 && amount <= 10000)) {
      setError('نام و وزن پیمانه را بررسی کنید.')
      return
    }
    if (food.portions?.some((item) => item.label === name)) {
      setError('برای پیمانهٔ شخصی نام دیگری وارد کنید.')
      return
    }
    setPlan((p) => ({
      ...p,
      kitchen: {
        ...p.kitchen,
        measures: {
          ...p.kitchen.measures,
          [food.id]: [...measures.filter((item) => item.label !== name), { label: name, grams: amount }],
        },
      },
    }))
    setLabel('')
    setGrams('')
    setError('')
  }
  return (
    <Sheet title={'پیمانه‌های ' + food.name} onClose={onClose}>
      <Hint>وزن خالص غذا را برای یک پیمانه وارد کنید. پیمانه‌ها مخصوص همین غذا هستند.</Hint>
      {measures.map((item) => (
        <Button
          key={item.label}
          variant="light"
          label={item.label + ' · ' + num(item.grams) + ' گرم'}
          onPress={() => {
            setLabel(item.label)
            setGrams(String(item.grams))
          }}
        />
      ))}
      <Field label="نام پیمانه" placeholder="کفگیر من" value={label} onChangeText={setLabel} maxLength={24} />
      <Field label="وزن یک پیمانه (گرم)" inputMode="decimal" value={grams} onChangeText={setGrams} />
      {!!error && <Txt color={colors.error}>{error}</Txt>}
      <Button label="ذخیرهٔ پیمانه" onPress={save} />
    </Sheet>
  )
}

export function BarcodeSheet({
  catalog,
  onClose,
  onFind,
  onNew,
  onEdit,
}: {
  catalog: Food[]
  onClose: () => void
  onFind: (food: Food) => void
  onNew: (code: string) => void
  onEdit: (food: Food) => void
}) {
  const { colors } = useUI()
  const [value, setValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const code = barcodeDigits(value)
  const food = checked ? catalog.find((item) => item.barcode === code) : undefined
  function lookup(input: string) {
    setValue(input)
    const valid = validBarcode(barcodeDigits(input))
    setChecked(valid)
    setError(valid ? '' : 'عدد و رقم کنترل بارکد را بررسی کنید.')
  }
  return (
    <Sheet title="بارکد محصول" onClose={onClose}>
      <Hint>بارکد را از نزدیک و با نور کافی عکس بگیرید. محصولات ثبت‌شدهٔ شما به صورت آفلاین پیدا می‌شوند.</Hint>
      <Button
        label="اسکن با دوربین"
        icon="camera"
        disabled={busy}
        onPress={async () => {
          setBusy(true)
          setError('')
          try {
            if (!native) throw Error()
            const result = await native.scanBarcode()
            if (result) lookup(result)
          } catch {
            setError('بارکد خوانده نشد. دوباره عکس بگیرید یا شماره را وارد کنید.')
          } finally {
            setBusy(false)
          }
        }}
      />
      <Field
        label="شمارهٔ بارکد"
        inputMode="numeric"
        value={value}
        maxLength={14}
        onChangeText={(text) => {
          setValue(text)
          setChecked(false)
        }}
      />
      <Button label="جستجوی بارکد" variant="light" onPress={() => lookup(value)} />
      {food ? (
        <>
          <Txt weight="bold">{food.name}</Txt>
          <Hint>
            {num(food.packGrams ?? 0)} گرم در بسته · {num(food.kcal)} کیلوکالری در ۱۰۰ گرم
          </Hint>
          <Button label="انتخاب محصول" onPress={() => onFind(food)} />
          <Button label="ویرایش برچسب محصول" variant="outline" onPress={() => onEdit(food)} />
        </>
      ) : (
        checked && <Button label="ثبت محصول از روی برچسب" onPress={() => onNew(code)} />
      )}
      {!!error && (
        <Txt color={colors.error} accessibilityRole="alert">
          {error}
        </Txt>
      )}
    </Sheet>
  )
}

export function BudgetSheet({ date, catalog, onClose }: { date: Date; catalog: Food[]; onClose: () => void }) {
  const { plan, setPlan } = usePlan()
  const { ui } = useUI()
  const [budget, setBudget] = useState('')
  const [limit, setLimit] = useState('45')
  const [people, setPeople] = useState('2')
  const [excluded, setExcluded] = useState<string[]>([])
  const [error, setError] = useState('')
  const [options, setOptions] = useState<{ rows: Entry[]; cost?: number }[]>()
  const days = weekOf(date),
    keys = days.map(dateKey)
  const recipes = recentRecipes(plan.kitchen.recipes)
  const ingredients = Array.from(
    new Set(recipes.flatMap((recipe) => recipe.ingredients.map((item) => item.foodId))),
  )
  const fixed = plan.entries.filter(
    (e) =>
      e.meal === 'dinner' &&
      e.planned !== undefined &&
      keys.includes(e.date) &&
      plan.kitchen.locked.includes(e.date),
  )
  function generate() {
    const n = readNumber(people),
      max = readNumber(limit),
      cap = readNumber(budget)
    const daysToFill = keys.filter((key) => !plan.kitchen.locked.includes(key))
    const pool = recipes.filter((r) => r.minutes <= max && !excluded.includes(r.id))
    if (!Number.isInteger(n) || n < 1 || n > 30 || !(cap > 0 && max > 0)) {
      setError('تعداد نفرات، زمان و سقف بودجه را وارد کنید.')
      return
    }
    if (!daysToFill.length || !pool.length) {
      setError('یک روز آزاد و یک دستور مناسب لازم است.')
      return
    }
    const existingPrices = fixed.map((entry) => {
      const r = plan.kitchen.recipes.find((recipe) => recipe.id === entry.foodId)
      return r
        ? recipeCost(
            r,
            plan.kitchen.prices,
            ((entry.planned ?? 0) * r.servings) / (r.yieldGrams ?? r.servings * 100),
          )
        : undefined
    })
    const ranked = pool
      .map((recipe) => ({ recipe, cost: recipeCost(recipe, plan.kitchen.prices, n) }))
      .sort((a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity))
    const choices = ranked.slice(0, 3).flatMap((start) => {
      const remaining = cap - existingPrices.reduce<number>((sum, value) => sum + (value ?? 0), 0)
      if (remaining < 0) return []
      let available = remaining
      const rows: Entry[] = []
      let missing = existingPrices.some((cost) => cost === undefined)
      let known = cap - remaining
      for (const [index, key] of daysToFill.entries()) {
        const choicesForDay =
          index === 0 ? [start] : [ranked[(ranked.indexOf(start) + index) % ranked.length], ranked[0]]
        const selected = choicesForDay.find(({ cost }) => cost === undefined || cost <= available)
        if (!selected) return []
        const { recipe, cost } = selected
        if (cost === undefined) missing = true
        else {
          available -= cost
          known += cost
        }
        rows.push({
          id: newId(),
          date: key,
          meal: 'dinner',
          foodId: recipe.id,
          planned: ((recipe.yieldGrams ?? recipe.servings * 100) * n) / recipe.servings,
        })
      }
      return [{ rows, cost: missing ? undefined : known }]
    })
    setOptions(choices)
    setError(choices.length ? '' : 'با بودجهٔ واردشده گزینه‌ای پیدا نشد.')
  }
  return (
    <Sheet title="پیشنهاد شام هفته" onClose={onClose}>
      <Hint>سقف هزینه به تومان برای شام‌های همین هفته است. برنامه با دستورهای شخصی شما ساخته می‌شود.</Hint>
      <Field
        label="سقف بودجه هفته (تومان)"
        value={budget}
        onChangeText={(v) => {
          setBudget(v)
          setOptions(undefined)
        }}
        inputMode="numeric"
      />
      <Field
        label="حداکثر زمان هر شام (دقیقه)"
        value={limit}
        onChangeText={(v) => {
          setLimit(v)
          setOptions(undefined)
        }}
        inputMode="numeric"
      />
      <Field
        label="تعداد نفرات"
        value={people}
        onChangeText={(v) => {
          setPeople(v)
          setOptions(undefined)
        }}
        inputMode="numeric"
      />
      <Txt weight="bold">شام‌های ثابت</Txt>
      {days.map((day, i) => (
        <Button
          key={keys[i]}
          label={
            dateText(day, { weekday: 'long', day: 'numeric' }) +
            ' · ' +
            (plan.kitchen.locked.includes(keys[i]) ? 'ثابت' : 'قابل تغییر')
          }
          variant={plan.kitchen.locked.includes(keys[i]) ? 'primary' : 'light'}
          onPress={() => {
            const key = keys[i]
            setOptions(undefined)
            setPlan((p) => ({
              ...p,
              kitchen: {
                ...p.kitchen,
                locked: p.kitchen.locked.includes(key)
                  ? p.kitchen.locked.filter((d) => d !== key)
                  : [...p.kitchen.locked, key],
              },
            }))
          }}
        />
      ))}
      <Txt weight="bold">دستورهای قابل پیشنهاد</Txt>
      {recipes.map((r) => (
        <Button
          key={r.id}
          label={r.name + (excluded.includes(r.id) ? ' · کنار گذاشته شد' : '')}
          variant="light"
          onPress={() => {
            setExcluded((current) =>
              current.includes(r.id) ? current.filter((id) => id !== r.id) : [...current, r.id],
            )
            setOptions(undefined)
          }}
        />
      ))}
      <Txt weight="bold">قیمت مواد اولیه به ازای یک کیلوگرم</Txt>
      {ingredients.map((id) => (
        <Field
          key={id}
          label={catalog.find((f) => f.id === id)?.name ?? id}
          inputMode="numeric"
          value={plan.kitchen.prices[id]?.toString() ?? ''}
          onChangeText={(text) => {
            const value = readNumber(text)
            if (text.trim() && !Number.isFinite(value)) return
            setOptions(undefined)
            setPlan((p) => {
              const prices = { ...p.kitchen.prices }
              if (text.trim()) prices[id] = value
              else delete prices[id]
              return { ...p, kitchen: { ...p.kitchen, prices } }
            })
          }}
        />
      ))}
      {!!error && <Hint>{error}</Hint>}
      <Button label="ساخت گزینه‌های هفته" onPress={generate} />
      {options?.map(({ rows, cost }, i) => (
        <View key={i} style={[ui.card, { padding: 12, gap: 8 }]}>
          <Txt weight="bold">
            گزینهٔ {num(i + 1)} · {cost === undefined ? 'برآورد هزینه ناقص است' : num(Math.round(cost)) + ' تومان'}
          </Txt>
          {rows.map((row) => (
            <Hint key={row.id}>
              {dateText(days[keys.indexOf(row.date)], { weekday: 'long' })} ·{' '}
              {catalog.find((f) => f.id === row.foodId)?.name}
            </Hint>
          ))}
          <Hint>با انتخاب این گزینه، برنامهٔ شامِ روزهای آزاد جایگزین می‌شود.</Hint>
          <Button
            label={'ثبت گزینهٔ ' + num(i + 1)}
            onPress={() => {
              setPlan((p) => {
                const active = rows.filter((row) => !p.kitchen.locked.includes(row.date))
                const changing = new Set(active.map((row) => row.date))
                return {
                  ...p,
                  entries: [
                    ...p.entries.flatMap((e) => {
                      if (e.meal !== 'dinner' || !changing.has(e.date)) return [e]
                      return e.eaten === undefined ? [] : [{ ...e, planned: undefined }]
                    }),
                    ...active,
                  ],
                }
              })
              onClose()
            }}
          />
        </View>
      ))}
    </Sheet>
  )
}
