import { HealthImport, WeightHistory, WeeklyReview } from './wellness'
import { BarcodeSheet, BudgetSheet, MeasureSheet, RecipeSheet } from './kitchen'
import type { Food } from './model'
import { BackupSheet } from './backup'
import { type Template } from './kitchen-model'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { Image, PanResponder, Pressable, ScrollView, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Activities, ActivityEditor } from './activities'
import { activityTotals } from './activity-model'
import { FoodImage, MealRow, Metric, Summary, WeekArrows, WeekDays } from './cards'
import { Editor, type EditorState } from './editor'
import { FavoriteButton } from './food-controls'
import { QuickMeal } from './quick-meal'
import { RegisterSheet, WaterSheet, CameraSheet } from './register-sheet'
import { ShoppingList, WeeklyReport, weekText, shoppingItems } from './weekly'
import {
  addDays,
  dateKey,
  dateText,
  foodMatches,
  foods,
  lastMeal,
  meals,
  num,
  totals,
  waterFor,
  weekOf,
  type Meal,
  newId,
} from './model'
import { usePlan } from './store'
import { pulse, share } from './device'
import { Button, Field, Hint, Icon, IconButton, SectionTitle, Segments, Sheet, Txt, useUI } from './ui'

const navigation = [
  { id: 'today', label: 'امروز', icon: 'home', path: '/' },
  { id: 'plan', label: 'برنامه', icon: 'calendar', path: '/plan' },
  { id: 'quick', label: 'ثبت سریع', icon: 'plus', path: '/' },
  { id: 'report', label: 'گزارش', icon: 'bar-chart-2', path: '/report' },
  { id: 'foods', label: 'غذاها', icon: 'coffee', path: '/foods' },
] as const
const categories = ['همه غذاها', 'محبوب‌ها', 'وعدهٔ اصلی', 'میان‌وعده', 'سفارشی']
type Layer =
  | 'quick'
  | 'activity'
  | 'camera'
  | 'water'
  | 'meal'
  | 'repeat'
  | 'filter'
  | 'template'
  | 'templates'
  | 'backup'
  | 'recipes'
  | 'barcode'
  | 'measure'
  | 'budget'
  | 'weight'
  | 'health'

export function Dashboard({ section }: { section: 'today' | 'foods' | 'plan' | 'report' }) {
  const { width } = useWindowDimensions()
  const { colors, ui, isDark } = useUI()
  const router = useRouter()
  const { quick } = useLocalSearchParams<{ quick?: string }>()
  const {
    plan,
    setPlan,
    storageError,
    date,
    setDate,
    mode: profileMode,
    switchMode,
    onboarding,
    counts,
  } = usePlan()
  const [editor, setEditor] = useState<EditorState>()
  const [layer, setLayer] = useState<Layer>()
  const [meal, setMeal] = useState<Meal>('breakfast')
  const [view, setView] = useState(0)
  const [message, setMessage] = useState('')
  const [measureFood, setMeasureFood] = useState<Food>()
  const [undo, setUndo] = useState<string[]>()
  const [template, setTemplate] = useState<Template>()
  const [templateName, setTemplateName] = useState('')
  const [details, setDetails] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(0)
  const today = new Date(),
    day = dateKey(date),
    isToday = day === dateKey(today),
    future = day > dateKey(today)
  const catalog = [...foods, ...plan.customFoods].map((food) =>
    plan.kitchen.measures[food.id]?.length
      ? {
          ...food,
          portions: [...(food.portions ?? []), ...plan.kitchen.measures[food.id]],
        }
      : food,
  )
  const archived = new Set(plan.kitchen.recipes.flatMap((recipe) => recipe.previous ?? []))
  const entries = plan.entries.filter((e) => e.date === day)
  const data = totals(entries, catalog)
  const activities = plan.activities.filter((e) => e.date === day)
  const activity = activityTotals(activities, plan.weightKg)
  const settings = () => setEditor({ kind: 'settings' })
  const previous = (id: Meal) =>
    lastMeal(plan.entries, id, day).filter((e) => catalog.some((food) => food.id === e.foodId))
  const repeatable = meals.filter(
    (m) => !entries.some((e) => e.meal === m.id && e.eaten !== undefined) && previous(m.id).length > 0,
  )
  const marked = new Set([
    ...plan.entries.filter((e) => e.eaten !== undefined).map((e) => e.date),
    ...plan.activities.map((e) => e.date),
  ])
  const planning = section === 'plan',
    home = section === 'today',
    report = section === 'report'
  const filtered =
    section === 'foods'
      ? catalog.filter(
          (food) =>
            !archived.has(food.id) &&
            foodMatches(food, search) &&
            (!category ||
              (category === 1 ? plan.favoriteFoodIds.includes(food.id) : food.category === categories[category])),
        )
      : []
  const title = home
    ? isToday
      ? 'سلام' + (plan.name || plan.demo ? '، ' + (plan.name || 'سارا') : '')
      : 'وعده‌های روز'
    : planning
      ? 'برنامه هفتگی'
      : report
        ? 'گزارش هفتگی'
        : 'غذاها'
  const days = weekOf(date),
    short = (d: Date) => dateText(d, { day: 'numeric', month: 'long' })
  const range = short(days[0]) + ' تا ' + dateText(days[6], { day: 'numeric', month: 'long', year: 'numeric' })
  const dateLabel = dateText(date, { weekday: 'long', day: 'numeric', month: 'long' })
  const mode = planning || future ? 'planned' : 'eaten'
  const mealLabel = meals.find((m) => m.id === meal)!.label
  const rows = (id: Meal) => entries.filter((e) => e.meal === id && (!planning || e.planned !== undefined))
  const totalFor = (id: Meal) =>
    Math.round(
      totals(
        rows(id).map((e) => ({ ...e, eaten: e[mode] })),
        catalog,
      ).kcal,
    )
  const close = () => setLayer(undefined)
  const save = (text: string) => {
    pulse()
    setMessage(text)
  }
  const addFood = (id?: Meal, photoUri?: string) => {
    close()
    setEditor({ kind: 'entry', mode: future ? 'planned' : 'eaten', meal: id, photoUri })
  }
  const swipe = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 30 && Math.abs(g.dy) < 20,
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) > 55) setDate(addDays(date, g.dx > 0 ? 1 : -1))
    },
  })
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(
      () => {
        setMessage('')
        setUndo(undefined)
      },
      undo ? 6500 : 2800,
    )
    return () => clearTimeout(timer)
  }, [message, undo])
  useEffect(() => {
    if (section === 'today' && (quick === 'templates' || quick === 'water') && !onboarding) {
      if (profileMode !== 'personal') switchMode('personal')
      setDate(new Date())
      setTemplate(undefined)
      setLayer(quick === 'water' ? 'water' : 'templates')
      router.setParams({ quick: '' })
    }
  }, [quick, onboarding, section, profileMode, router, setDate, switchMode])
  const send = async () => {
    const list = shoppingItems(plan, date, catalog)
    const text = report
      ? weekText(plan, date, catalog)
      : list.items
          .map(
            ({ food, grams }) =>
              (list.checks[food.id] === grams ? '✓ ' : '○ ') + food.name + ' · ' + num(grams) + ' گرم',
          )
          .join('\n')
    try {
      setMessage(await share((report ? 'گزارش' : 'خرید') + ' · ' + range + '\n' + text))
    } catch {
      setMessage('اشتراک‌گذاری انجام نشد.')
    }
  }

  if (onboarding)
    return (
      <SafeAreaView
        style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 16, backgroundColor: colors.background }}
      >
        <Txt size={26} weight="extra">
          به NutriPlan خوش آمدید
        </Txt>
        <Hint>برای ثبت وعده‌ها محیط شخصی را باز کنید. منوی آزمایشی هم در تنظیمات در دسترس است.</Hint>
        {!!(counts.sample + counts.personal) && (
          <Hint>
            {num(counts.personal)} ثبت شخصی و {num(counts.sample)} ثبت نمونه در نسخهٔ پیشین شناسایی شدند.
          </Hint>
        )}
        <Button label="شروع با اطلاعات خودم" onPress={() => switchMode('personal')} />
        <Button label="دیدن نمونه" variant="light" onPress={() => switchMode('demo')} />
      </SafeAreaView>
    )

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, direction: 'ltr' }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, width: '100%', maxWidth: 550, alignSelf: 'center' }}>
        {profileMode === 'demo' && (
          <View style={[ui.between, { backgroundColor: colors.tint, paddingHorizontal: 14 }]}>
            <Txt weight="bold">محیط آزمایشی</Txt>
            <Button
              label="خروج از نمونه"
              variant="light"
              onPress={() => {
                close()
                setEditor(undefined)
                setUndo(undefined)
                setMessage('')
                switchMode('personal')
              }}
            />
          </View>
        )}
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: width < 366 ? 13 : 20,
            paddingTop: 18,
            paddingBottom: 28,
            gap: 15,
          }}
        >
          <View style={ui.between}>
            <View style={{ flex: 1 }}>
              <View style={[ui.row, { gap: 5 }]}>
                <Txt
                  accessibilityRole="header"
                  weight="extra"
                  size={24}
                  numberOfLines={1}
                  style={{ flexShrink: 1 }}
                >
                  {title}
                </Txt>
                {home && isToday && (
                  <Image source={require('../assets/studio/leaf.png')} style={{ width: 29, height: 29 }} />
                )}
              </View>
              <Hint>{planning || report ? range : dateLabel}</Hint>
            </View>
            {home ? (
              <View style={[ui.row, { gap: 10 }]}>
                {isToday ? (
                  <IconButton icon="calendar" label="انتخاب هفته" onPress={() => router.navigate('/plan')} />
                ) : (
                  <Button label="امروز" variant="light" onPress={() => setDate(today)} />
                )}
                <Pressable accessibilityRole="button" accessibilityLabel="اهداف و تنظیمات" onPress={settings}>
                  {plan.demo ? (
                    <Image
                      source={require('../assets/studio/avatar.jpg')}
                      style={{ width: 46, height: 46, borderRadius: 23 }}
                    />
                  ) : (
                    <View style={ui.iconButton}>
                      <Icon name="user" />
                    </View>
                  )}
                </Pressable>
              </View>
            ) : planning || report ? (
              <View style={[ui.row, { gap: 5 }]}>
                <WeekArrows date={date} onChange={setDate} />
                {report || view === 1 ? (
                  <IconButton icon="share" label="اشتراک‌گذاری" onPress={send} />
                ) : (
                  <IconButton
                    icon="plus"
                    label="افزودن به برنامه"
                    onPress={() => setEditor({ kind: 'entry', mode: 'planned' })}
                  />
                )}
              </View>
            ) : (
              <View style={[ui.row, { gap: 8 }]}>
                <IconButton icon="camera" label="عکس غذا" onPress={() => setLayer('camera')} />
                <IconButton icon="plus" label="غذای دلخواه" onPress={() => setEditor({ kind: 'custom' })} />
              </View>
            )}
          </View>
          {storageError && (
            <Txt accessibilityRole="alert" color={colors.error}>
              ذخیرهٔ اطلاعات روی این دستگاه در دسترس نیست.
            </Txt>
          )}
          {planning && view === 0 && (
            <Button label="پیشنهاد شام هفته" icon="calendar" variant="light" onPress={() => setLayer('budget')} />
          )}
          {planning && <Segments labels={['وعده‌ها', 'لیست خرید']} value={view} select={setView} />}
          {report ? (
            <>
              <WeeklyReport
                date={date}
                catalog={catalog}
                plan={plan}
                onChange={setDate}
                showDay={() => router.navigate('/')}
              />
              <Button label="روند وزن" icon="trending-up" variant="light" onPress={() => setLayer('weight')} />
              <WeeklyReview
                date={date}
                catalog={catalog}
                onToday={() => {
                  setDate(new Date())
                  router.navigate('/')
                }}
              />
            </>
          ) : planning && view === 1 ? (
            <ShoppingList date={date} catalog={catalog} />
          ) : section === 'foods' ? (
            <>
              <View style={[ui.row, { gap: 8 }]}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="جست‌وجوی غذا"
                    placeholder="نام غذا را جستجو کن"
                    value={search}
                    onChangeText={setSearch}
                  />
                </View>
                <View style={{ alignSelf: 'flex-end' }}>
                  <IconButton icon="sliders" label="دسته‌بندی غذاها" onPress={() => setLayer('filter')} />
                </View>
              </View>
              <View style={[ui.row, { gap: 8, flexWrap: 'wrap' }]}>
                <Button label="دستورهای من" icon="book-open" variant="light" onPress={() => setLayer('recipes')} />
                <Button label="بارکد محصول" icon="camera" variant="light" onPress={() => setLayer('barcode')} />
              </View>
              <Segments labels={categories.slice(0, 2)} value={category} select={setCategory} />
              {category > 1 && (
                <Button label={categories[category]} icon="x" variant="light" onPress={() => setCategory(0)} />
              )}
              <View style={[ui.card, { paddingHorizontal: 13 }]}>
                {filtered.map((food) => (
                  <View key={food.id} style={ui.line}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={food.name}
                      style={[ui.row, { flex: 1, gap: 10 }]}
                      onPress={() => setEditor({ kind: 'entry', food, mode, chooseMode: !future })}
                    >
                      <FoodImage food={food} />
                      <View style={{ flex: 1 }}>
                        <Txt weight="bold" size={16}>
                          {food.name}
                        </Txt>
                        <Hint>{num(food.kcal)} کیلوکالری در ۱۰۰ گرم</Hint>
                      </View>
                    </Pressable>
                    <FavoriteButton
                      food={food}
                      selected={plan.favoriteFoodIds.includes(food.id)}
                      onPress={() => {
                        pulse()
                        setPlan((p) => ({
                          ...p,
                          favoriteFoodIds: p.favoriteFoodIds.includes(food.id)
                            ? p.favoriteFoodIds.filter((id) => id !== food.id)
                            : [food.id, ...p.favoriteFoodIds],
                        }))
                      }}
                    />
                  </View>
                ))}
                {!filtered.length && (
                  <View style={{ padding: 20 }}>
                    <Hint>غذایی برای نمایش پیدا نشد.</Hint>
                  </View>
                )}
              </View>
            </>
          ) : (
            <View style={{ gap: 15 }} {...swipe.panHandlers}>
              <WeekDays
                date={date}
                onChange={setDate}
                marked={(key) =>
                  planning
                    ? plan.entries.some((e) => e.date === key && e.planned !== undefined)
                    : marked.has(key) || !!waterFor(plan, key)
                }
              />
              {home && (
                <>
                  <Summary
                    data={data}
                    compactDetails={plan.simple && !details}
                    onPress={() => (plan.simple ? setDetails(!details) : router.navigate('/report'))}
                  />
                  {plan.simple && !future && (
                    <>
                      <Button label="ثبت غذا" icon="plus" onPress={() => addFood()} />
                      <Button
                        label={
                          'وعدهٔ بعدی · ' +
                          (meals.find((m) => !entries.some((e) => e.meal === m.id && e.eaten))?.label ?? 'فردا')
                        }
                        variant="light"
                        onPress={() => {
                          const next = meals.find((m) => !entries.some((e) => e.meal === m.id && e.eaten))
                          if (next) {
                            setMeal(next.id)
                            setLayer('meal')
                          } else {
                            setDate(addDays(today, 1))
                            setMeal('breakfast')
                            setLayer('meal')
                          }
                        }}
                      />
                    </>
                  )}
                  {!future && (
                    <View style={[ui.row, { gap: 12 }]}>
                      <Metric water value={waterFor(plan, day)} onPress={() => setLayer('water')} />
                      <Metric value={activity.minutes} onPress={() => setLayer('activity')} />
                    </View>
                  )}
                </>
              )}
              {(!home || !plan.simple || details) && (
                <View style={{ gap: 6 }}>
                  <SectionTitle title={planning ? dateLabel : isToday ? 'وعده‌های امروز' : 'وعده‌ها'}>
                    {home ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="برنامه غذایی"
                        onPress={() => router.navigate('/plan')}
                        style={[ui.row, { minHeight: 44, gap: 4 }]}
                      >
                        <Txt size={13} color={colors.green} weight="bold">
                          برنامه غذایی
                        </Txt>
                        <Icon name="chevron-left" size={15} />
                      </Pressable>
                    ) : (
                      <Hint>{num(meals.reduce((sum, m) => sum + totalFor(m.id), 0))} کیلوکالری</Hint>
                    )}
                  </SectionTitle>
                  <View style={[ui.card, { paddingHorizontal: 13 }]}>
                    {meals.map((m) => {
                      const items = rows(m.id),
                        shown = items.filter((e) => e[mode] !== undefined),
                        first = shown[0] ?? items[0]
                      const food = catalog.find((f) => f.id === first?.foodId)
                      const status = !items.length
                        ? 'خالی'
                        : !shown.length || mode === 'planned'
                          ? 'در برنامه'
                          : shown.length < items.length
                            ? 'بخشی ثبت شد'
                            : shown.every((e) => e.planned === undefined)
                              ? 'خارج از برنامه'
                              : 'ثبت شد'
                      return (
                        <Pressable
                          key={m.id}
                          accessibilityRole="button"
                          accessibilityLabel={m.label + '، ' + status}
                          style={ui.line}
                          onPress={() => {
                            setMeal(m.id)
                            setLayer('meal')
                          }}
                        >
                          <FoodImage food={food} uri={first?.photoUri} size={width < 366 ? 46 : 54} />
                          <View style={{ flex: 1 }}>
                            <View style={[ui.row, { gap: 6 }]}>
                              <Txt weight="bold" size={16}>
                                {m.label}
                              </Txt>
                              {mode === 'eaten' && !!shown.length && (
                                <Icon name={shown.length < items.length ? 'clock' : 'check'} size={15} />
                              )}
                            </View>
                            <Hint>
                              {food
                                ? food.name +
                                  (items.length > 1 ? ' و ' + num(items.length - 1) + ' مورد دیگر' : '')
                                : 'افزودن غذا'}
                            </Hint>
                          </View>
                          {shown.length ? (
                            <View style={{ alignItems: 'flex-start' }}>
                              <Txt weight="bold" size={16}>
                                {num(totalFor(m.id))}
                              </Txt>
                              <Hint>کیلوکالری</Hint>
                            </View>
                          ) : food ? (
                            <Hint>در برنامه</Hint>
                          ) : (
                            <Icon name="plus" />
                          )}
                          <Icon name="chevron-left" size={16} color={colors.muted} />
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              )}
              {planning ? (
                <Button
                  label="کپی برنامهٔ روز"
                  icon="copy"
                  variant="light"
                  disabled={!entries.some((e) => e.planned !== undefined)}
                  onPress={() => setEditor({ kind: 'copy' })}
                />
              ) : (
                <>
                  {!future && (
                    <Button
                      label="دریافت ورزش از Health Connect"
                      icon="download"
                      variant="light"
                      onPress={() => setLayer('health')}
                    />
                  )}
                  {(!plan.simple || details) && (
                    <Activities
                      key={day}
                      date={date}
                      today={today}
                      onSettings={settings}
                      onSaved={save}
                      onAdd={() => setLayer('activity')}
                    />
                  )}
                  {activities.length > 0 &&
                    activity.unknown === 0 &&
                    entries.some((e) => e.eaten !== undefined) && (
                      <Hint>
                        کالری غذا پس از کسر فعالیت · حدود {num(Math.round(data.kcal - activity.kcal))} کیلوکالری
                      </Hint>
                    )}
                  <Hint>
                    ارزش غذایی و انرژی فعالیت‌ها تقریبی‌اند. نوار پروتئین بر اساس هدف شماست. مبنای نمایش کربوهیدرات
                    و چربی به‌ترتیب ۵۰ و ۳۰ درصد هدف انرژی است.
                  </Hint>
                  {plan.demo && (
                    <View style={ui.between}>
                      <Hint>داده‌های نمونه فعال‌اند.</Hint>
                      <Button label="مدیریت نمونه‌ها" variant="outline" onPress={settings} />
                    </View>
                  )}
                </>
              )}
            </View>
          )}
        </ScrollView>
        <View
          accessibilityRole="tablist"
          style={[
            ui.row,
            {
              backgroundColor: colors.paper,
              borderTopWidth: 1,
              borderColor: colors.line,
              paddingHorizontal: 6,
              paddingVertical: 10,
            },
          ]}
        >
          {navigation.map((item) => {
            const active = section === item.id
            if (item.id === 'quick')
              return (
                <View key={item.id} style={[ui.center, { flex: 1 }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="ثبت سریع"
                    onPress={() => {
                      pulse()
                      setLayer('quick')
                    }}
                    style={({ pressed }) => [
                      ui.center,
                      {
                        width: 55,
                        height: 55,
                        borderRadius: 19,
                        backgroundColor: colors.pine,
                        transform: [{ scale: pressed ? 0.93 : 1 }],
                      },
                    ]}
                  >
                    <Icon name="plus" size={30} color="white" />
                  </Pressable>
                </View>
              )
            return (
              <Pressable
                key={item.id}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (item.id === 'today') setDate(new Date())
                  if (!active) router.navigate(item.path)
                }}
                style={[ui.center, { gap: 4, minHeight: 52, flex: 1 }]}
              >
                <Icon name={item.icon} size={23} color={active ? colors.green : colors.muted} />
                <Txt weight={active ? 'extra' : 'medium'} size={12} color={active ? colors.green : colors.muted}>
                  {item.label}
                </Txt>
              </Pressable>
            )
          })}
        </View>
      </View>
      {!!message && (
        <View
          pointerEvents={undo ? 'auto' : 'none'}
          style={{
            position: 'absolute',
            bottom: 100,
            backgroundColor: colors.pine,
            borderRadius: 15,
            padding: 14,
            alignSelf: 'center',
          }}
        >
          <Txt accessibilityRole="alert" color="white" weight="bold">
            {message}
          </Txt>
          {undo && (
            <Button
              label="برگردان"
              variant="light"
              onPress={() => {
                setPlan((p) => ({ ...p, entries: p.entries.filter((e) => !undo.includes(e.id)) }))
                setUndo(undefined)
                setMessage('ثبت وعده برگشت.')
              }}
            />
          )}
        </View>
      )}
      {layer === 'meal' && (
        <Sheet title={mealLabel} onClose={close}>
          <View style={ui.between}>
            <Hint>{dateLabel}</Hint>
            <Txt weight="bold">{num(totalFor(meal))} کیلوکالری</Txt>
          </View>
          {!!rows(meal).length && (
            <View style={[ui.card, { paddingHorizontal: 12 }]}>
              {rows(meal).map((entry) => {
                const food = catalog.find((f) => f.id === entry.foodId)
                return (
                  food && (
                    <MealRow
                      key={entry.id}
                      entry={mode === 'planned' ? { ...entry, eaten: undefined } : entry}
                      food={food}
                      label={
                        mode === 'planned'
                          ? 'ویرایش برنامه'
                          : entry.eaten === undefined
                            ? 'ثبت مصرف'
                            : 'ویرایش مصرف'
                      }
                      action={() => {
                        close()
                        setEditor({ kind: 'entry', mode, meal, entry, food })
                      }}
                    />
                  )
                )
              })}
            </View>
          )}
          <Button
            label={mode === 'planned' ? 'افزودن به برنامه' : 'افزودن غذا'}
            icon="plus"
            onPress={() => {
              close()
              setEditor({ kind: 'entry', mode, meal })
            }}
          />
          {rows(meal).length > 0 && (
            <Button
              label="ذخیره به‌عنوان وعدهٔ همیشگی"
              variant="outline"
              onPress={() => {
                setTemplateName(mealLabel)
                setLayer('template')
              }}
            />
          )}
          {mode === 'eaten' && repeatable.some((m) => m.id === meal) && (
            <Button
              label={'تکرار آخرین ' + mealLabel}
              variant="light"
              icon="rotate-ccw"
              onPress={() => setLayer('repeat')}
            />
          )}
        </Sheet>
      )}
      {layer === 'recipes' && <RecipeSheet catalog={catalog} onClose={close} />}
      {layer === 'budget' && <BudgetSheet date={date} catalog={catalog} onClose={close} />}
      {layer === 'measure' && measureFood && (
        <MeasureSheet
          food={measureFood}
          onClose={() => {
            close()
            setEditor({
              kind: 'entry',
              food: catalog.find((f) => f.id === measureFood.id),
              mode,
              chooseMode: !future,
            })
          }}
        />
      )}
      {layer === 'barcode' && (
        <BarcodeSheet
          catalog={catalog}
          onClose={close}
          onFind={(food) => {
            close()
            setEditor({ kind: 'entry', mode, food, chooseMode: !future })
          }}
          onNew={(barcode) => {
            close()
            setEditor({ kind: 'custom', barcode })
          }}
          onEdit={(product) => {
            close()
            setEditor({ kind: 'custom', product })
          }}
        />
      )}
      {layer === 'health' && <HealthImport date={date} onClose={close} />}
      {layer === 'weight' && <WeightHistory date={date} onClose={close} />}
      {layer === 'backup' && <BackupSheet onClose={close} />}
      {layer === 'template' && (
        <Sheet title="وعدهٔ همیشگی" onClose={close}>
          <Field label="نام وعدهٔ همیشگی" value={templateName} maxLength={50} onChangeText={setTemplateName} />
          <Button
            label="ذخیرهٔ وعدهٔ همیشگی"
            disabled={!templateName.trim()}
            onPress={() => {
              const items = rows(meal).flatMap((e) => {
                const grams = e[mode] ?? e.planned
                return grams ? [{ foodId: e.foodId, grams }] : []
              })
              if (!items.length) return
              setPlan((p) => ({
                ...p,
                templates: [...p.templates, { id: newId(), name: templateName.trim(), meal, items }],
              }))
              close()
              save('وعدهٔ همیشگی ذخیره شد.')
            }}
          />
        </Sheet>
      )}
      {layer === 'templates' &&
        (template ? (
          <QuickMeal
            date={date}
            meal={template.meal}
            label={template.name}
            catalog={catalog}
            template
            review={template.review}
            previous={template.items
              .filter((item) => catalog.some((f) => f.id === item.foodId))
              .map((item, i) => ({
                id: String(i),
                meal: template.meal,
                date: day,
                foodId: item.foodId,
                eaten: item.grams,
              }))}
            onClose={() => setTemplate(undefined)}
            onSaved={(message, ids) => {
              setTemplate(undefined)
              close()
              setUndo(ids)
              save(message)
            }}
          />
        ) : (
          <Sheet title="وعده‌های همیشگی" onClose={close}>
            {plan.templates.length === 0 && (
              <Hint>از جزئیات یکی از وعده‌ها گزینهٔ ذخیره به‌عنوان وعدهٔ همیشگی را بزنید.</Hint>
            )}
            {plan.templates.map((item) => (
              <View key={item.id} style={ui.between}>
                <Button label={item.name} variant="light" onPress={() => setTemplate(item)} />
                <IconButton
                  icon="trash-2"
                  label={'حذف الگوی ' + item.name}
                  onPress={() =>
                    setPlan((p) => ({ ...p, templates: p.templates.filter((t) => t.id !== item.id) }))
                  }
                />
              </View>
            ))}
          </Sheet>
        ))}
      {layer === 'filter' && (
        <Sheet title="دسته‌بندی غذاها" onClose={close}>
          {categories.map((c, i) => (
            <Button
              key={c}
              label={c}
              variant={category === i ? 'primary' : 'light'}
              onPress={() => {
                setCategory(i)
                close()
              }}
            />
          ))}
        </Sheet>
      )}
      {layer === 'quick' && (
        <RegisterSheet
          date={date}
          repeatable={repeatable}
          allowActivity={!future}
          onTemplates={!future && plan.templates.length ? () => setLayer('templates') : undefined}
          onClose={close}
          onFood={() => addFood()}
          onCamera={() => setLayer('camera')}
          onWater={() => setLayer('water')}
          onActivity={() => setLayer('activity')}
          onRepeat={(m) => {
            setMeal(m.id)
            setLayer('repeat')
          }}
        />
      )}
      {layer === 'water' && <WaterSheet day={day} onClose={close} />}
      {layer === 'camera' && <CameraSheet onClose={close} onSelect={(uri) => addFood(undefined, uri)} />}
      {layer === 'activity' && (
        <ActivityEditor state={{}} date={date} today={today} onClose={close} onSaved={save} />
      )}
      {layer === 'repeat' && (
        <QuickMeal
          date={date}
          meal={meal}
          label={mealLabel}
          previous={previous(meal)}
          catalog={catalog}
          onClose={close}
          onSaved={save}
        />
      )}
      {editor && (
        <Editor
          onMeasure={(food) => {
            setMeasureFood(
              foods.find((f) => f.id === food.id) ?? plan.customFoods.find((f) => f.id === food.id) ?? food,
            )
            setEditor(undefined)
            setLayer('measure')
          }}
          onWeight={() => {
            setEditor(undefined)
            setLayer('weight')
          }}
          onBackup={() => {
            setEditor(undefined)
            setLayer('backup')
          }}
          state={editor}
          date={date}
          catalog={catalog.filter((f) => !archived.has(f.id))}
          onClose={() => setEditor(undefined)}
          onSaved={save}
        />
      )}
    </SafeAreaView>
  )
}
