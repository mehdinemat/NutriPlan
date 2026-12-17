import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Activities } from './activities'
import { activityTotals } from './activity-model'
import { FoodImage, MealRow, Summary, Week } from './cards'
import { Editor, type EditorState } from './editor'
import { FavoriteButton } from './food-controls'
import { QuickMeal } from './quick-meal'
import { addDays, dateKey, dateText, foodMatches, foods, lastMeal, meals, num, totals } from './model'
import { usePlan } from './store'
import { Button, colors, Field, Icon, IconButton, SectionTitle, Txt, ui } from './ui'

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
                <IconButton icon="chevron-right" label="روز قبل" onPress={() => setDate(addDays(date, -1))} />
                <IconButton icon="chevron-left" label="روز بعد" onPress={() => setDate(addDays(date, 1))} />
                {!isToday && <Button label="امروز" variant="light" onPress={() => setDate(today)} />}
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
                  {plan.demo && <View style={[ui.row, styles.demoNotice]}>
                    <Icon name="info" size={17} />
                    <Txt size={13} color={colors.muted} style={{ flex: 1 }}>داده‌های نمونه فعال‌اند.</Txt>
                    <Button label="مدیریت نمونه‌ها" variant="outline" onPress={settings} />
                  </View>}
                  <Summary {...dailyTotals} netKcal={netKcal} plan={plan} wide={width >= 630} />
                  {repeatableMeals.length > 0 && <View style={[ui.card, styles.quickActions]}>
                    <View style={[ui.row, { gap: 8 }]}>
                      <Icon name="repeat" size={17} />
                      <Txt size={17} weight="bold" accessibilityRole="header">ثبت سریع</Txt>
                    </View>
                    <View style={[ui.row, { gap: 7, flexWrap: 'wrap' }]}>
                      {repeatableMeals.map(meal => <Button key={meal.id} label={`تکرار آخرین ${meal.label}`}
                        variant="light" onPress={() => setQuickMeal(meal)} />)}
                    </View>
                  </View>}
                  <Activities key={dateKey(date)} date={date} today={today} onSettings={settings} onSaved={setMessage} />
                  <SectionTitle title="وعده‌ها">
                    <Button label="ثبت غذای دیگر" icon="plus" variant="light" onPress={() => setEditor({ kind: 'entry', mode: 'eaten' })} />
                  </SectionTitle>
                </> : <>
                  <Week date={date} entries={plan.entries} onChange={setDate} compact={width < 420} />
                  <SectionTitle title="برنامهٔ روز">
                    <Button label="کپی برنامهٔ روز" icon="copy" variant="light" disabled={!entries.some(entry => entry.planned !== undefined)}
                      onPress={() => setEditor({ kind: 'copy' })} />
                  </SectionTitle>
                </>}
                <View style={{ gap: 11 }}>
                  {meals.map(meal => {
                    const rows = entries.filter(entry => entry.meal === meal.id && (section === 'today' || entry.planned !== undefined))
                    return <View key={meal.id} style={[ui.card, styles.mealCard]}>
                      <View style={[ui.row, { justifyContent: 'space-between', gap: 8 }]}>
                        <View style={[ui.row, { gap: 9 }]}>
                          <View style={styles.mealIcon}><Icon name={meal.icon} size={17} /></View>
                          <Txt size={17} weight="bold" accessibilityRole="header">{meal.label}</Txt>
                        </View>
                        {section === 'plan' && rows.length > 0 && <IconButton icon="plus" label={`افزودن غذا به ${meal.label}`}
                          onPress={() => setEditor({ kind: 'entry', mode: 'planned', meal: meal.id })} />}
                      </View>
                      {rows.map(entry => {
                        const food = catalog.find(item => item.id === entry.foodId)
                        if (!food) return null
                        return <MealRow key={entry.id} entry={section === 'plan' ? { ...entry, eaten: undefined } : entry} food={food}
                          stacked={width < 360} label={section === 'plan' ? 'ویرایش برنامه' : entry.eaten === undefined ? 'ثبت مصرف' : 'ویرایش مصرف'}
                          action={() => setEditor({ kind: 'entry', mode: section === 'plan' ? 'planned' : 'eaten', entry, food, meal: meal.id })} />
                      })}
                      {!rows.length && <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }]}>
                        <Txt size={14} color={colors.muted}>{section === 'plan' ? 'غذایی در برنامه نیست.' : 'وعده‌ای برای نمایش نیست.'}</Txt>
                        <Button label="افزودن غذا" icon="plus" variant="light"
                          onPress={() => setEditor({ kind: 'entry', mode: section === 'plan' ? 'planned' : 'eaten', meal: meal.id })} />
                      </View>}
                    </View>
                  })}
                </View>
              </View>
              {sideCards && <View style={styles.aside}>
                <Week date={date} entries={plan.entries} onChange={setDate} compact />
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
        {!desktop && nav}
      </View>
    </View>
    {!!message && <View pointerEvents="none" style={[styles.toast, { bottom: desktop ? 24 : 84 }]}>
      <Txt accessibilityRole="alert" color={colors.white} weight="bold">{message}</Txt>
    </View>}
    {quickMeal && quickEntries.length > 0 && <QuickMeal date={date} meal={quickMeal.id} label={quickMeal.label}
      previous={quickEntries} catalog={catalog} onClose={() => setQuickMeal(undefined)} onSaved={setMessage} />}
    {editor && <Editor state={editor} date={date} catalog={catalog} onClose={() => setEditor(undefined)} onSaved={setMessage} />}
  </SafeAreaView>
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
  mobileNav: { ...ui.row, backgroundColor: colors.paper, padding: 6, gap: 6, borderTopWidth: 1, borderColor: colors.line },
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
  quickActions: { gap: 9, padding: 12 },
  mealIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  foodCard: { flexGrow: 1, padding: 14, gap: 12 },
  filter: { backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: colors.green, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 17 },
})
