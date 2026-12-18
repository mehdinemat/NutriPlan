import { useState } from 'react'
import { Switch, View } from 'react-native'
import { activityTitle, type LoggedActivity } from './activity-model'
import { readExercise } from './device'
import { addDays, dateKey, dateText, meals, newId, num, readNumber, weekOf, type Food } from './model'
import { usePlan } from './store'
import { Button, Field, Hint, Sheet, Txt, useUI } from './ui'
import { activityConflicts, weeklySuggestion, weightOn, weightTrend } from './wellness-model'

const dayName = (date: Date) => dateText(date, { weekday: 'long', month: 'long', day: 'numeric' })
const clock = (ms: number) => new Date(ms).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
export function minutesAt(text: string) {
  const parts = text.trim().split(':').map(readNumber)
  return parts.length === 2 &&
    parts.every(Number.isInteger) &&
    parts[0] >= 0 &&
    parts[0] < 24 &&
    parts[1] >= 0 &&
    parts[1] < 60
    ? parts[0] * 60 + parts[1]
    : undefined
}
export function timeText(minutes: number) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

export function WeightHistory({ date, onClose }: { date: Date; onClose: () => void }) {
  const { plan, setPlan } = usePlan()
  const { colors, ui } = useUI()
  const day = dateKey(date)
  const existing = plan.weights[day]
  const future = day > dateKey(new Date())
  const [input, setInput] = useState(existing === undefined ? '' : String(existing))
  const [message, setMessage] = useState('')
  const points = weightTrend(plan.weights, date)
  const totals = points.flatMap((point) =>
    [point.value, point.average].filter((n): n is number => n !== undefined),
  )
  const low = Math.min(...totals),
    high = Math.max(...totals)
  const height = (n: number) => (high === low ? 46 : 12 + (68 * (n - low)) / (high - low))
  function save() {
    const value = readNumber(input)
    if (!Number.isFinite(value) || value < 20 || value > 500) {
      setMessage('وزن بین ۲۰ تا ۵۰۰ کیلوگرم وارد کنید.')
      return
    }
    setPlan((p) => ({ ...p, weights: { ...p.weights, [day]: value } }))
    setMessage('اندازه‌گیری ذخیره شد.')
  }
  return (
    <Sheet title="روند وزن" onClose={onClose}>
      <Hint>
        اندازه‌گیری اختیاری است. هر میانگین از اندازه‌گیری‌های ثبت‌شده در هفت روز منتهی به همان تاریخ به دست
        می‌آید.
      </Hint>
      <View style={ui.between}>
        <Txt>پنهان کردن عدد وزن</Txt>
        <Switch
          accessibilityLabel="پنهان کردن عدد وزن"
          value={plan.hideWeight}
          onValueChange={(value) => {
            setInput('')
            setPlan((p) => ({ ...p, hideWeight: value }))
          }}
        />
      </View>
      <View style={[ui.card, { padding: 12, gap: 10 }]}>
        <Txt weight="bold">هفت روز تا {dayName(date)}</Txt>
        {!totals.length ? (
          <Hint>اندازه‌گیری در این بازه وجود ندارد.</Hint>
        ) : (
          <>
            <Hint>دایرهٔ پر اندازه‌گیری و دایرهٔ توخالی میانگین هفت‌روزه است.</Hint>
            <View style={ui.row}>
              {points.map((point) => (
                <View
                  key={point.day}
                  accessible
                  accessibilityLabel={
                    dayName(point.date) +
                    (plan.hideWeight
                      ? ''
                      : point.value === undefined
                        ? '، بدون اندازه‌گیری'
                        : '، ' + num(point.value) + ' کیلوگرم')
                  }
                  style={{ flex: 1, alignItems: 'center', gap: 4 }}
                >
                  <View style={{ height: 95, width: '100%', alignItems: 'center' }}>
                    {point.average !== undefined && (
                      <View
                        style={{
                          position: 'absolute',
                          bottom: height(point.average),
                          width: 12,
                          height: 12,
                          borderWidth: 2,
                          borderColor: colors.green,
                          borderRadius: 6,
                        }}
                      />
                    )}
                    {point.value !== undefined && (
                      <View
                        style={{
                          position: 'absolute',
                          bottom: height(point.value) + 3,
                          width: 6,
                          height: 6,
                          backgroundColor: colors.green,
                          borderRadius: 3,
                        }}
                      />
                    )}
                  </View>
                  <Txt size={12}>{dateText(point.date, { day: 'numeric' })}</Txt>
                </View>
              ))}
            </View>
            {points
              .filter((point) => point.value !== undefined || point.average !== undefined)
              .map((point) => (
                <View key={point.day} style={ui.between}>
                  <Hint>{dayName(point.date)}</Hint>
                  <Hint>
                    {plan.hideWeight ? '' : point.value !== undefined ? num(point.value) + ' کیلوگرم · ' : ''}
                    {point.average !== undefined
                      ? (plan.hideWeight ? 'میانگین' : 'میانگین ' + num(point.average)) +
                        ' از ' +
                        num(point.count) +
                        ' ثبت'
                      : ''}
                  </Hint>
                </View>
              ))}
          </>
        )}
      </View>
      {!future && (
        <>
          <Txt weight="bold">{dayName(date)}</Txt>
          <Field
            label="وزن (کیلوگرم)"
            inputMode="decimal"
            secureTextEntry={plan.hideWeight}
            value={input}
            onChangeText={setInput}
          />
          <Button label="ذخیرهٔ وزن" onPress={save} />
          {existing !== undefined && (
            <Button
              label="حذف اندازه‌گیری این روز"
              variant="outline"
              onPress={() => {
                setPlan((p) => {
                  const weights = { ...p.weights }
                  delete weights[day]
                  return { ...p, weights }
                })
                setInput('')
                setMessage('اندازه‌گیری حذف شد.')
              }}
            />
          )}
        </>
      )}
      {!!message && <Txt accessibilityLiveRegion="polite">{message}</Txt>}
    </Sheet>
  )
}

export function WeeklyReview({ date, catalog, onToday }: { date: Date; catalog: Food[]; onToday: () => void }) {
  const { plan, setPlan } = usePlan()
  const { ui } = useUI()
  const keys = new Set(weekOf(date).map(dateKey))
  const logged = new Set(plan.entries.filter((e) => keys.has(e.date) && e.eaten !== undefined).map((e) => e.date))
  const suggestion = weeklySuggestion(plan.entries, keys)
  const [saved, setSaved] = useState(false)
  const [key, group] = suggestion ?? []
  const label = meals.find((m) => m.id === group?.meal)?.label
  const names = group?.items
    .map((e) => catalog.find((f) => f.id === e.foodId)?.name)
    .filter(Boolean)
    .join('، ')
  const accepted = key && plan.reviewAccepted[key]
  return (
    <View style={[ui.card, { padding: 16, gap: 10 }]}>
      <Txt size={18} weight="bold">
        مرور هفته
      </Txt>
      <Hint>
        {num(logged.size)} روز با ثبت غذا · {num(7 - logged.size)} روز بدون داده
      </Hint>
      {group && key && names && !accepted && !saved ? (
        <>
          <Txt>
            {label} مشابه را در {num(group.count)} روز ثبت کردی. {names}
          </Txt>
          <Button
            label="ذخیره به‌عنوان وعدهٔ همیشگی"
            onPress={() => {
              setPlan((p) =>
                p.reviewAccepted[key]
                  ? p
                  : {
                      ...p,
                      reviewAccepted: { ...p.reviewAccepted, [key]: true },
                      templates: [
                        ...p.templates,
                        {
                          id: newId(),
                          name: label + ' این هفته',
                          meal: group.meal,
                          review: true,
                          items: group.items.map((e) => ({ foodId: e.foodId, grams: e.eaten! })),
                        },
                      ],
                    },
              )
              setSaved(true)
            }}
          />
        </>
      ) : (
        <>
          {(accepted || saved) && <Hint>وعدهٔ پیشنهادی در وعده‌های همیشگی ذخیره شده است.</Hint>}
          <Button label="رفتن به امروز" variant="light" onPress={onToday} />
        </>
      )}
      {Object.keys(plan.reviewAccepted).length > 0 && (
        <Hint>
          {num(Object.keys(plan.reviewAccepted).length)} پیشنهاد ذخیره‌شده · {num(plan.reviewUses)} بار استفاده در
          ثبت
        </Hint>
      )}
    </View>
  )
}

export function HealthImport({ date, onClose }: { date: Date; onClose: () => void }) {
  const { plan, setPlan, mode } = usePlan()
  const { ui, colors } = useUI()
  const [sessions, setSessions] = useState<LoggedActivity[]>([])
  const [selected, setSelected] = useState<LoggedActivity>()
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState('')
  const [kept, setKept] = useState<string[]>([])
  const day = dateKey(date)
  const candidates = sessions.filter(
    (session) => !kept.includes(session.id) && !plan.activities.some((e) => e.id === session.id),
  )
  async function read() {
    setBusy(true)
    setInfo('')
    const start = new Date(date)
    start.setHours(0, 0, 0, 0)
    try {
      const records = await readExercise(start, addDays(start, 1))
      setSessions(
        records
          .filter((r) => r.endedAt > r.startedAt)
          .map((r) => ({ ...r, date: day, minutes: Math.max(1, Math.round((r.endedAt - r.startedAt) / 60000)) })),
      )
      if (!records.length) setInfo('جلسه‌ای برای این روز پیدا نشد.')
    } catch (error) {
      setInfo((error as Error).message)
    } finally {
      setBusy(false)
    }
  }
  function save(record: LoggedActivity, replace: boolean) {
    setPlan((p) => {
      if (p.activities.some((e) => e.id === record.id)) return p
      const overlaps = activityConflicts(p.activities, record)
      if (overlaps.length && !replace) return p
      return {
        ...p,
        activities: [
          ...p.activities.filter((e) => !overlaps.some((conflict) => conflict.id === e.id)),
          { ...record, weightAtLog: weightOn(p, record.date) ?? null },
        ],
      }
    })
    setSelected(undefined)
    setInfo('جلسه ذخیره شد.')
  }
  return (
    <Sheet title="فعالیت از Health Connect" onClose={onClose}>
      <Hint>{dayName(date)} · فقط زمان، نوع و منبع جلسه‌های ورزشی این روز خوانده می‌شود.</Hint>
      {mode === 'demo' ? (
        <Hint>برای وارد کردن ورزش واقعی، به محیط شخصی برگردید.</Hint>
      ) : (
        <Button
          label={busy ? 'در حال دریافت جلسه‌ها' : 'خواندن جلسه‌های این روز'}
          disabled={busy}
          onPress={() => void read()}
        />
      )}
      {!!info && (
        <Txt color={colors.green} accessibilityLiveRegion="polite">
          {info}
        </Txt>
      )}
      {candidates.map((record) => {
        const conflicts = activityConflicts(plan.activities, record)
        return (
          <View key={record.id} style={[ui.card, { padding: 14, gap: 8 }]}>
            <Txt weight="bold">{activityTitle(record)}</Txt>
            <Hint>
              {record.source} · {clock(record.startedAt!)} تا {clock(record.endedAt!)} · {num(record.minutes)}{' '}
              دقیقه
            </Hint>
            {selected?.id === record.id ? (
              <>
                <Txt weight="bold">ثبت‌های احتمالی تکراری در این روز</Txt>
                {conflicts.map((item) => (
                  <Hint key={item.id}>
                    {activityTitle(item)} · {num(item.minutes)} دقیقه · {item.source ?? 'ثبت دستی'}
                    {item.startedAt !== undefined ? ' · ' + clock(item.startedAt) : ' · بدون ساعت ثبت‌شده'}
                  </Hint>
                ))}
                <Button
                  label="نگه داشتن ثبت‌های فعلی"
                  variant="light"
                  onPress={() => {
                    setKept([...kept, record.id])
                    setSelected(undefined)
                  }}
                />
                <Button label="جایگزینی با جلسهٔ Health Connect" onPress={() => save(record, true)} />
              </>
            ) : (
              <Button
                label={conflicts.length ? 'بررسی ثبت تکراری' : 'افزودن جلسه'}
                variant="light"
                onPress={() => (conflicts.length ? setSelected(record) : save(record, false))}
              />
            )}
          </View>
        )
      })}
      {sessions.length > 0 && !candidates.length && <Hint>جلسهٔ تازه‌ای برای بررسی باقی نمانده است.</Hint>}
    </Sheet>
  )
}
