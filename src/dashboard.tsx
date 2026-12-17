import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Activities, ActivityEditor } from './activities'
import { activityTotals } from './activity-model'
import { FoodImage, MealRow, Summary, Week, WeekDays } from './cards'
import { Editor, type EditorState } from './editor'
import { FavoriteButton } from './food-controls'
import { QuickMeal } from './quick-meal'
import { RegisterSheet } from './register-sheet'
import { ShoppingList, WeeklyReport } from './weekly'
import { addDays, dateKey, dateText, foodMatches, foods, lastMeal, meals, num, totals, type Entry, type Meal } from './model'
import { usePlan } from './store'
import { Button, colors, Field, Icon, IconButton, SectionTitle, Txt, ui } from './ui'

const planViews = [
  { id: 'meals', label: 'وعده‌ها' },
  { id: 'report', label: 'گزارش' },
  { id: 'shopping', label: 'لیست خرید' },
] as const

const navigation = [
  { id: 'today', label: 'امروز', title: 'امروز', icon: 'home', path: '/' },
  { id: 'plan', label: 'برنامه', title: 'برنامهٔ هفتگی', icon: 'calendar', path: '/plan' },
  { id: 'foods', label: 'غذاها', title: 'فهرست غذاها', icon: 'book-open', path: '/foods' },
] as const

export function Dashboard({ section }: { section: typeof navigation[number]['id'] }) {
  const { width } = useWindowDimensions()
  const desktop = width >= 1000
  const sideCards = width >= 1170 && section === 'today'
  const router = useRouter()
  const { plan, setPlan, storageError } = usePlan()
  const [date, setDate] = useState(() => new Date())
  const [editor, setEditor] = useState<EditorState>()
  const [quickMeal, setQuickMeal] = useState<(typeof meals)[number]>()
  const [registerOpen, setRegisterOpen] = useState(false)
  const [newActivity, setNewActivity] = useState(false)
  const [openMeals, setOpenMeals] = useState<Meal[]>([])
  const [planView, setPlanView] = useState<(typeof planViews)[number]['id']>('meals')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('همه')
  const today = new Date()
  const day = dateKey(date)
  const isToday = day === dateKey(today)
  const isFuture = day > dateKey(today)
  const catalog = [...foods, ...plan.customFoods]
  const entries = plan.entries.filter(entry => entry.date === day)
  const dailyTotals = totals(entries, catalog)
  const activities = plan.activities.filter(entry => entry.date === day)
  const activity = activityTotals(activities, plan.weightKg)
  const netKcal = activities.length > 0 && activity.unknown === 0 && entries.some(entry => entry.eaten !== undefined)
    ? Math.round(dailyTotals.kcal - activity.kcal) : undefined
  const current = navigation.find(item => item.id === section)!
  const filtered = catalog.filter(food => foodMatches(food, search)
    && (category === 'همه' || (category === 'محبوب‌ها' ? plan.favoriteFoodIds.includes(food.id) : food.category === category)))
  const settings = () => setEditor({ kind: 'settings' })
  const quickEntries = quickMeal ? lastMeal(plan.entries, quickMeal.id, day)
    .filter(entry => catalog.some(food => food.id === entry.foodId)) : []

  const repeatableMeals = section === 'today' && !isFuture ? meals.filter(meal =>
    !entries.some(entry => entry.meal === meal.id && entry.eaten !== undefined)
    && lastMeal(plan.entries, meal.id, day).some(entry => catalog.some(food => food.id === entry.foodId)),
  ) : []

  const markedDays = new Set([
    ...plan.entries.filter(entry => entry.eaten !== undefined).map(entry => entry.date),
    ...plan.activities.map(entry => entry.date),
  ])

  function changeDay(next: Date) {
    setDate(next)
    setOpenMeals([])
  }

  function recordMeal(text: string, meal?: Meal) {
    if (meal) setOpenMeals(previous => previous.includes(meal) ? previous : [...previous, meal])
    setMessage(text)
  }

  function toggleFavorite(id: string) {
    setPlan(previous => ({
      ...previous,
      favoriteFoodIds: previous.favoriteFoodIds.includes(id)
        ? previous.favoriteFoodIds.filter(foodId => foodId !== id) : [...previous.favoriteFoodIds, id],
    }))
  }

  useEffect(() => {
    if (!message) return
    const timeout = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(timeout)
  }, [message])

  const nav = <View accessibilityRole="tablist" style={desktop ? { gap: 7 } : styles.mobileNav}>
    {navigation.map(item => {
      const active = section === item.id
      return <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: active }}
        onPress={() => { if (!active) router.navigate(item.path) }}
        style={[styles.navItem, !desktop && styles.mobileItem, active && styles.activeItem]}>
        <Icon name={item.icon} size={20} color={active ? colors.green : colors.muted} />
        <Txt weight={active ? 'bold' : 'medium'} size={desktop ? 15 : 12} color={active ? colors.green : colors.muted}>{item.label}</Txt>
      </Pressable>
    })}
  </View>

  return <SafeAreaView style={styles.safe}>
    <View style={styles.frame}>
      {desktop && <View style={styles.sidebar}>
        <Brand />
        {nav}
        <View style={styles.sidebarFooter}>
          <Pressable accessibilityRole="button" onPress={settings} style={styles.navItem}>
            <Icon name="settings" /><Txt color={colors.muted} weight="medium">اهداف و تنظیمات</Txt>
          </Pressable>
        </View>
      </View>}
      <View style={{ flex: 1 }}>
        {!desktop && <View style={styles.mobileHeader}><Brand compact /><IconButton icon="user" label="اهداف و تنظیمات" onPress={settings} /></View>}
        <ScrollView contentContainerStyle={[styles.scroll, { padding: desktop ? 36 : width < 360 ? 12 : 18 }]}>
          <View style={styles.body}>
            <View style={[ui.row, styles.pageHeader]}>
              <View style={{ gap: 4 }}>
                <Txt accessibilityRole="header" weight="extra" size={desktop ? 39 : 30}>{section === 'today' && !isToday ? dateText(date, { weekday: 'long' }) : current.title}</Txt>
                {section !== 'foods' && <Txt color={colors.muted} size={15}>{dateText(date, { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>}
              </View>
              {section === 'today' && <View style={[ui.row, { gap: 6 }]}>
                {desktop && <Button label="ثبت" icon="plus" onPress={() => setRegisterOpen(true)} />}
                <IconButton icon="chevron-right" label="روز قبل" onPress={() => changeDay(addDays(date, -1))} />
                <IconButton icon="chevron-left" label="روز بعد" onPress={() => changeDay(addDays(date, 1))} />
                {!isToday && <Button label="امروز" variant="light" onPress={() => changeDay(today)} />}
              </View>}
              {section === 'foods' && <Button label="غذای دلخواه" icon="plus" onPress={() => setEditor({ kind: 'custom' })} />}
            </View>

            {storageError && <Txt accessibilityRole="alert" color="#a03328">ذخیرهٔ اطلاعات روی این دستگاه در دسترس نیست.</Txt>}
            {section === 'foods' ? <>
              <Field label="جست‌وجوی غذا" placeholder="نام غذا را وارد کنید" value={search} onChangeText={setSearch} />
              <View style={[ui.row, { gap: 7, flexWrap: 'wrap' }]}>
                {['همه', 'محبوب‌ها', 'وعدهٔ اصلی', 'میان‌وعده', 'سفارشی'].map(item =>
                  <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === category }}
                    onPress={() => setCategory(item)} style={[styles.filter, category === item && styles.activeItem]}>
                    <Txt weight="bold" size={14}>{item}</Txt>
                  </Pressable>)}
              </View>
              <View style={[ui.row, { flexWrap: 'wrap', alignItems: 'stretch', gap: 12 }]}>
                {filtered.map(food => <View key={food.id} style={[ui.card, styles.foodCard, { flexBasis: width >= 650 ? '47%' : '100%' }]}>
                  <View style={[ui.row, { gap: 12 }]}>
                    <FoodImage food={food} />
                    <View style={{ flex: 1 }}>
                      <Txt size={17} weight="bold">{food.name}</Txt>
                      <Txt size={13} color={colors.muted}>در هر ۱۰۰ گرم</Txt>
                      <Txt size={13} color={colors.muted}>{num(food.kcal)} کیلوکالری · {num(food.protein)} گرم پروتئین</Txt>
                    </View>
                    <FavoriteButton food={food} selected={plan.favoriteFoodIds.includes(food.id)} onPress={() => toggleFavorite(food.id)} />
                  </View>
                  <Button label="افزودن به برنامه" icon="plus" variant="light" onPress={() => setEditor({ kind: 'entry', mode: 'planned', food })} />
                </View>)}
              </View>
              {!filtered.length && <View style={[ui.card, { padding: 18 }]}><Txt>{category === 'محبوب‌ها' && !search.trim() ? 'برای افزودن غذای محبوب، روی قلب کنار آن بزنید.' : 'غذایی برای نمایش پیدا نشد.'}</Txt></View>}
            </> : <View style={[sideCards && styles.columns]}>
              <View style={styles.mainColumn}>
                {section === 'today' ? <>
                  <WeekDays date={date} onChange={changeDay} compact={width < 420}
                    marked={key => markedDays.has(key) ? 'دارای ثبت' : undefined} />
                  {plan.demo && <View style={[ui.row, styles.demoNotice]}>
                    <Icon name="info" size={16} />
                    <Txt size={13} color={colors.muted} style={{ flex: 1 }}>داده‌های نمونه فعال‌اند.</Txt>
                    <Button label="مدیریت نمونه‌ها" variant="outline" onPress={settings} />
                  </View>}
                  <Summary {...dailyTotals} netKcal={netKcal} plan={plan} wide={width >= 630} />
                  <SectionTitle title="وعده‌ها" />
                </> : <>
                  <Week date={date} entries={plan.entries} onChange={changeDay} compact={width < 420} />
                  <View accessibilityRole="tablist" style={[ui.row, styles.planViews]}>
                    {planViews.map(view => <Pressable key={view.id} accessibilityRole="tab" accessibilityLabel={view.label}
                      accessibilityState={{ selected: planView === view.id }} onPress={() => setPlanView(view.id)}
                      style={[styles.planView, planView === view.id && styles.planViewSelected]}>
                      <Txt size={14} weight={planView === view.id ? 'bold' : 'medium'} style={{ textAlign: 'center' }}>{view.label}</Txt>
                    </Pressable>)}
                  </View>
                  {planView === 'report' && <WeeklyReport date={date} catalog={catalog} plan={plan} />}
                  {planView === 'shopping' && <ShoppingList date={date} catalog={catalog} />}
                  {planView === 'meals' && <SectionTitle title="برنامهٔ روز">
                    <Button label="کپی برنامهٔ روز" icon="copy" variant="light" disabled={!entries.some(entry => entry.planned !== undefined)}
                      onPress={() => setEditor({ kind: 'copy' })} />
                  </SectionTitle>}
                </>}
                {(section === 'today' || planView === 'meals') && <View style={{ gap: 8 }}>
                  {meals.map(meal => {
                    const rows = entries.filter(entry => entry.meal === meal.id && (section === 'today' || entry.planned !== undefined))
                    const expanded = section === 'plan' || openMeals.includes(meal.id)
                    const status = mealStatus(rows)
                    return <View key={meal.id} style={[ui.card, styles.mealCard]}>
                      {section === 'today' ? <Pressable accessibilityRole="button"
                        accessibilityLabel={`${meal.label}، ${status.label}`} aria-expanded={expanded}
                        onPress={() => setOpenMeals(previous => expanded ? previous.filter(id => id !== meal.id) : [...previous, meal.id])}
                        style={({ pressed }) => [ui.row, styles.mealHeading, pressed && styles.activeItem]}>
                        <View style={styles.mealIcon}><Icon name={meal.icon} size={17} /></View>
                        <Txt size={16} weight="bold" style={{ flex: 1 }}>{meal.label}</Txt>
                        <View style={[ui.row, styles.status]}>
                          <Icon name={status.icon} size={14} color={colors.muted} />
                          <Txt size={12} color={colors.muted}>{status.label}</Txt>
                        </View>
                        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={17} />
                      </Pressable> : <View style={[ui.row, styles.mealHeading]}>
                        <View style={[ui.row, { gap: 9 }]}>
                          <View style={styles.mealIcon}><Icon name={meal.icon} size={17} /></View>
                          <Txt size={17} weight="bold" accessibilityRole="header">{meal.label}</Txt>
                        </View>
                        {section === 'plan' && rows.length > 0 && <IconButton icon="plus" label={`افزودن غذا به ${meal.label}`}
                          onPress={() => setEditor({ kind: 'entry', mode: 'planned', meal: meal.id })} />}
                      </View>}
                      {expanded && rows.map(entry => {
                        const food = catalog.find(item => item.id === entry.foodId)
                        if (!food) return null
                        return <MealRow key={entry.id} entry={section === 'plan' ? { ...entry, eaten: undefined } : entry} food={food}
                          stacked={width < 360} label={section === 'plan' ? 'ویرایش برنامه' : entry.eaten === undefined ? 'ثبت مصرف' : 'ویرایش مصرف'}
                          action={() => setEditor({ kind: 'entry', mode: section === 'plan' ? 'planned' : 'eaten', entry, food, meal: meal.id })} />
                      })}
                      {expanded && (section === 'today' || !rows.length) && <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }]}>
                        {!rows.length && <Txt size={14} color={colors.muted}>غذایی برای نمایش نیست.</Txt>}
                        <Button label={section === 'today' ? `ثبت غذا در ${meal.label}` : 'افزودن غذا'} icon="plus" variant="light"
                          onPress={() => setEditor({ kind: 'entry', mode: section === 'plan' ? 'planned' : 'eaten', meal: meal.id })} />
                      </View>}
                    </View>
                  })}
                </View>}
                {section === 'today' && !sideCards && <Activities key={day} date={date} today={today} onSettings={settings}
                  onSaved={setMessage} onAdd={() => setNewActivity(true)} />}
              </View>
              {sideCards && <View style={styles.aside}>
                <Activities key={day} date={date} today={today} onSettings={settings}
                  onSaved={setMessage} onAdd={() => setNewActivity(true)} />
                <View style={[ui.card, styles.goals]}>
                  <View style={[ui.row, { gap: 9 }]}><View style={styles.mealIcon}><Icon name="target" size={18} /></View>
                    <Txt accessibilityRole="header" size={17} weight="bold">اهداف روزانه</Txt>
                  </View>
                  <View style={[ui.row, { gap: 10, justifyContent: 'space-between' }]}>
                    <Txt size={14} color={colors.muted}>کالری</Txt><Txt size={15} weight="bold">{num(plan.kcalGoal)} کیلوکالری</Txt>
                  </View>
                  <View style={[ui.row, { gap: 10, justifyContent: 'space-between' }]}>
                    <Txt size={14} color={colors.muted}>پروتئین</Txt><Txt size={15} weight="bold">{num(plan.proteinGoal)} گرم</Txt>
                  </View>
                  <Button label="ویرایش اهداف" icon="edit-2" variant="outline" onPress={settings} />
                </View>
              </View>}
            </View>}
          </View>
        </ScrollView>
        {!desktop && <View style={[ui.row, styles.mobileDock]}>
          {section === 'today' && <Button label="ثبت" icon="plus" onPress={() => setRegisterOpen(true)} />}
          {nav}
        </View>}
      </View>
    </View>
    {!!message && <View pointerEvents="none" style={[styles.toast, { bottom: desktop ? 24 : 84 }]}>
      <Txt accessibilityRole="alert" color={colors.white} weight="bold">{message}</Txt>
    </View>}
    {registerOpen && <RegisterSheet date={date} repeatable={repeatableMeals} allowActivity={!isFuture}
      onClose={() => setRegisterOpen(false)}
      onFood={() => { setRegisterOpen(false); setEditor({ kind: 'entry', mode: 'eaten' }) }}
      onActivity={() => { setRegisterOpen(false); setNewActivity(true) }}
      onRepeat={meal => { setRegisterOpen(false); setQuickMeal(meal) }} />}
    {newActivity && <ActivityEditor state={{}} date={date} today={today} onClose={() => setNewActivity(false)} onSaved={setMessage} />}
    {quickMeal && quickEntries.length > 0 && <QuickMeal date={date} meal={quickMeal.id} label={quickMeal.label}
      previous={quickEntries} catalog={catalog} onClose={() => setQuickMeal(undefined)} onSaved={message => recordMeal(message, quickMeal.id)} />}
    {editor && <Editor state={editor} date={date} catalog={catalog} onClose={() => setEditor(undefined)} onSaved={recordMeal} />}
  </SafeAreaView>
}

function mealStatus(entries: Entry[]) {
  const logged = entries.filter(entry => entry.eaten !== undefined)
  if (logged.length && entries.some(entry => entry.eaten === undefined)) return { label: 'بخشی ثبت شد', icon: 'clock' } as const
  if (logged.length && logged.every(entry => entry.planned === undefined)) return { label: 'خارج از برنامه', icon: 'plus-circle' } as const
  if (logged.length) return { label: 'ثبت شد', icon: 'check-circle' } as const
  if (entries.length) return { label: 'در برنامه', icon: 'calendar' } as const
  return { label: 'خالی', icon: 'circle' } as const
}

function Brand({ compact }: { compact?: boolean }) {
  return <View style={[ui.row, { gap: 11 }]}>
    <View style={[styles.logo, compact && { width: 40, height: 40 }]}><Icon name="feather" size={compact ? 20 : 23} color={colors.lime} /></View>
    <View>
      <Txt size={compact ? 20 : 24} weight="extra" style={{ lineHeight: 28 }}>NutriPlan</Txt>
      {!compact && <Txt size={13} color={colors.muted}>برنامهٔ تغذیه</Txt>}
    </View>
  </View>
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  frame: { flex: 1, flexDirection: 'row-reverse' },
  sidebar: { width: 223, backgroundColor: colors.paper, borderLeftWidth: 1, borderLeftColor: colors.line, padding: 22, paddingTop: 31, gap: 39 },
  sidebarFooter: { marginTop: 'auto', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  logo: { width: 49, height: 49, borderRadius: 16, backgroundColor: colors.green, justifyContent: 'center', alignItems: 'center' },
  navItem: { ...ui.row, paddingHorizontal: 13, minHeight: 50, borderRadius: 13, gap: 12 },
  activeItem: { backgroundColor: colors.tint },
  mobileHeader: { ...ui.row, backgroundColor: colors.paper, justifyContent: 'space-between', paddingHorizontal: 17, paddingVertical: 9, borderBottomWidth: 1, borderColor: colors.line },
  mobileDock: { backgroundColor: colors.paper, paddingHorizontal: 8, paddingVertical: 6, gap: 7, borderTopWidth: 1, borderColor: colors.line },
  mobileNav: { ...ui.row, flex: 1, gap: 4 },
  mobileItem: { flex: 1, gap: 3, minHeight: 51, paddingVertical: 4, flexDirection: 'column', justifyContent: 'center' },
  scroll: { alignItems: 'center', paddingBottom: 28 },
  body: { width: '100%', maxWidth: 1160, gap: 21 },
  pageHeader: { flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  columns: { flexDirection: 'row-reverse', gap: 20, alignItems: 'flex-start' },
  mainColumn: { flex: 1, gap: 18, minWidth: 0 },
  aside: { width: '30%', maxWidth: 320, gap: 15 },
  goals: { padding: 15, gap: 15 },
  mealCard: { padding: 13, gap: 7 },
  demoNotice: { gap: 8, paddingRight: 10 },
  mealHeading: { minHeight: 46, gap: 8, borderRadius: 10 },
  status: { gap: 4 },
  planViews: { padding: 4, gap: 4, backgroundColor: colors.tint, borderRadius: 13 },
  planView: { flex: 1, minHeight: 48, borderRadius: 10, paddingHorizontal: 5, justifyContent: 'center' },
  planViewSelected: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  mealIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  foodCard: { flexGrow: 1, padding: 14, gap: 12 },
  filter: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: colors.green, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 17 },
})
