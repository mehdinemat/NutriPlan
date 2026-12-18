import { weightOn } from './wellness-model'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import {
  activeCalories,
  activityTitle,
  activityTotals,
  activityType,
  activityTypes,
  pendingRoutines,
  type ActivityDetails,
  type ActivityRoutine,
  type ActivityType,
  type LoggedActivity,
} from './activity-model'
import { dateKey, dateText, newId, num, readNumber } from './model'
import { usePlan } from './store'
import { Button, Field, Icon, IconButton, SectionTitle, Sheet, Txt, useUI } from './ui'

type ActivityEditorState = { entry?: LoggedActivity; routine?: ActivityRoutine }

export function Activities({
  date,
  today,
  onSettings,
  onSaved,
  onAdd,
}: {
  date: Date
  today: Date
  onSettings: () => void
  onAdd: () => void
  onSaved: (message: string) => void
}) {
  const { colors, ui } = useUI()
  const styles = getStyles(colors, ui)
  const { plan, setPlan } = usePlan()
  const [editor, setEditor] = useState<ActivityEditorState>()
  const day = dateKey(date)
  const isFuture = day > dateKey(today)
  const entries = plan.activities.filter((entry) => entry.date === day)
  const waiting = pendingRoutines(plan.routines, entries, day)
  const summary = activityTotals(entries, plan.weightKg)
  const needsWeight = plan.weightKg === undefined && entries.some((entry) => entry.type !== 'custom')

  function complete(routine: ActivityRoutine) {
    if (isFuture) return
    const { type, minutes, name, kcal } = routine
    const entry = {
      id: newId(),
      date: day,
      type,
      minutes,
      name,
      kcal,
      routineId: routine.id,
      weightAtLog: weightOn(plan, day) ?? null,
    }
    setPlan((previous) => {
      if (previous.activities.some((item) => item.date === day && item.routineId === routine.id)) return previous
      return { ...previous, activities: [...previous.activities, entry] }
    })
    onSaved('انجام فعالیت ثبت شد.')
  }

  return (
    <View style={{ gap: 10 }}>
      <SectionTitle title="فعالیت‌های روز">
        {!isFuture && <Button label="افزودن فعالیت" icon="plus" variant="light" onPress={onAdd} />}
      </SectionTitle>
      <View style={[ui.card, styles.card]}>
        {entries.length > 0 && (
          <View style={[ui.row, styles.stats]}>
            <View style={styles.stat}>
              <Txt size={13} color={colors.muted}>
                زمان ثبت‌شده
              </Txt>
              <Txt size={17} weight="bold">
                {num(summary.minutes)} دقیقه
              </Txt>
            </View>
            <View style={styles.stat}>
              <Txt size={13} color={colors.muted}>
                انرژی فعالیت
              </Txt>
              <Txt size={17} weight="bold">
                {summary.unknown === entries.length ? 'نامشخص' : `حدود ${num(summary.kcal)} کیلوکالری`}
              </Txt>
              {summary.unknown > 0 && summary.unknown < entries.length && (
                <Txt size={12} color={colors.muted}>
                  برای بخشی از فعالیت‌ها
                </Txt>
              )}
            </View>
          </View>
        )}
        {!entries.length && !waiting.length && (
          <View style={[ui.row, { gap: 12 }]}>
            <View style={styles.symbol}>
              <Icon name="activity" />
            </View>
            <Txt style={{ flex: 1 }} color={colors.muted}>
              {isFuture
                ? 'فعالیتی برای این روز در برنامه نیست.'
                : 'هنوز فعالیتی ثبت نشده. با پیاده‌روی یا شنا شروع کنید.'}
            </Txt>
          </View>
        )}
        {entries.map((entry) => {
          const kcal = activeCalories(entry, plan.weightKg)
          const title = activityTitle(entry)
          return (
            <View key={entry.id} style={styles.line}>
              <View style={styles.symbol}>
                <Icon name={activityType(entry.type).icon} size={19} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt weight="bold" size={16}>
                  {title}
                </Txt>
                <Txt size={13} color={colors.muted}>
                  {num(entry.minutes)} دقیقه{entry.routineId ? ' · روزانه' : ''}
                </Txt>
                {entry.source && (
                  <Txt size={12} color={colors.muted}>
                    {entry.source}
                    {entry.startedAt !== undefined
                      ? ' · ' +
                        new Date(entry.startedAt).toLocaleTimeString('fa-IR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </Txt>
                )}
                {kcal !== undefined && (
                  <Txt size={13} color={colors.muted}>
                    حدود {num(kcal)} کیلوکالری
                  </Txt>
                )}
              </View>
              <IconButton icon="edit-2" label={`ویرایش ${title}`} onPress={() => setEditor({ entry })} />
            </View>
          )
        })}
        {waiting.map((routine) => {
          const title = activityTitle(routine)
          return (
            <View key={routine.id} style={{ gap: 7 }}>
              <View style={styles.line}>
                <View style={styles.symbol}>
                  <Icon name={activityType(routine.type).icon} size={19} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt weight="bold" size={16}>
                    {title}
                  </Txt>
                  <Txt size={13} color={colors.muted}>
                    {num(routine.minutes)} دقیقه · برنامهٔ روزانه
                  </Txt>
                </View>
                <IconButton
                  icon="more-horizontal"
                  label={`تنظیم تکرار ${title}`}
                  onPress={() => setEditor({ routine })}
                />
              </View>
              {!isFuture && (
                <Button
                  label={`ثبت انجام ${title}`}
                  icon="check"
                  variant="light"
                  onPress={() => complete(routine)}
                />
              )}
            </View>
          )
        })}
        {needsWeight && (
          <Button label="ثبت وزن برای تخمین کالری" icon="sliders" variant="outline" onPress={onSettings} />
        )}
      </View>
      {editor && (
        <ActivityEditor
          state={editor}
          date={date}
          today={today}
          onClose={() => setEditor(undefined)}
          onSaved={onSaved}
        />
      )}
    </View>
  )
}

export function ActivityEditor({
  state,
  date,
  today,
  onClose,
  onSaved,
}: {
  state: ActivityEditorState
  date: Date
  today: Date
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const { colors, ui } = useUI()
  const styles = getStyles(colors, ui)
  const { plan, setPlan } = usePlan()
  const { entry, routine } = state
  const [type, setType] = useState<ActivityType>(entry?.type ?? 'walk')
  const [duration, setDuration] = useState(String(entry?.minutes ?? 30))
  const [name, setName] = useState(entry?.name ?? '')
  const [kcal, setKcal] = useState(entry?.kcal === undefined ? '' : String(entry.kcal))
  const [repeat, setRepeat] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState<'delete' | 'stop'>()
  const minutes = readNumber(duration)
  const day = dateKey(date)
  const todayKey = dateKey(today)
  const linked = routine ?? plan.routines.find((item) => item.id === entry?.routineId)
  const canStop = linked && !linked.stopsOn
  const manualKcal = kcal.trim() ? readNumber(kcal) : undefined
  const estimate =
    Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440
      ? activeCalories({ type, minutes, kcal: manualKcal, weightAtLog: entry?.weightAtLog }, weightOn(plan, day))
      : undefined

  function finish(message: string) {
    onClose()
    onSaved(message)
  }

  function save() {
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      setError('مدت فعالیت را بین ۱ تا ۱٬۴۴۰ دقیقه وارد کنید.')
      return
    }
    if (type === 'custom' && !name.trim()) {
      setError('نام فعالیت را وارد کنید.')
      return
    }
    if (
      type === 'custom' &&
      manualKcal !== undefined &&
      (!Number.isFinite(manualKcal) || manualKcal < 0 || manualKcal > 15000)
    ) {
      setError('کالری فعالیت را بین ۰ تا ۱۵٬۰۰۰ وارد کنید یا خالی بگذارید.')
      return
    }
    const details: ActivityDetails =
      type === 'custom' ? { type, minutes, name: name.trim(), kcal: manualKcal } : { type, minutes }
    const repeated = repeat ? { ...details, id: newId(), startsOn: day } : undefined
    const item: LoggedActivity = {
      ...entry,
      ...details,
      weightAtLog: entry?.weightAtLog === undefined ? (weightOn(plan, day) ?? null) : entry.weightAtLog,
      id: entry?.id ?? newId(),
      date: entry?.date ?? day,
      routineId: entry?.routineId ?? repeated?.id,
    }
    setPlan((previous) => ({
      ...previous,
      activities: entry
        ? previous.activities.map((record) => (record.id === entry.id ? item : record))
        : [...previous.activities, item],
      routines: repeated ? [...previous.routines, repeated] : previous.routines,
    }))
    finish(
      entry ? 'فعالیت ویرایش شد.' : repeated ? 'فعالیت ثبت شد و به برنامهٔ روزانه اضافه شد.' : 'فعالیت ثبت شد.',
    )
  }

  function applyConfirmation() {
    if (confirm === 'delete' && entry) {
      setPlan((previous) => ({
        ...previous,
        activities: previous.activities.filter((item) => item.id !== entry.id),
      }))
      finish('ثبت فعالیت حذف شد.')
    } else if (confirm === 'stop' && linked) {
      setPlan((previous) => ({
        ...previous,
        routines: previous.routines.map((item) => (item.id === linked.id ? { ...item, stopsOn: todayKey } : item)),
      }))
      finish('تکرار روزانه متوقف شد.')
    }
  }

  const title =
    confirm === 'delete'
      ? 'حذف فعالیت'
      : confirm === 'stop'
        ? 'توقف تکرار روزانه'
        : routine
          ? activityTitle(routine)
          : entry
            ? 'ویرایش فعالیت'
            : 'افزودن فعالیت'

  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={!confirm && !routine && <Button label="ذخیرهٔ فعالیت" icon="check" onPress={save} />}
    >
      {confirm ? (
        <>
          <Txt color={colors.muted}>
            {confirm === 'stop'
              ? 'فعالیت‌های ثبت‌شده باقی می‌مانند. تکرار از امروز متوقف می‌شود.'
              : 'این فعالیت از فهرست و جمع کالری این روز حذف می‌شود.'}
          </Txt>
          <Button
            label={confirm === 'stop' ? 'تأیید توقف تکرار' : 'تأیید حذف فعالیت'}
            onPress={applyConfirmation}
          />
          <Button label="انصراف" variant="outline" onPress={() => setConfirm(undefined)} />
        </>
      ) : routine ? (
        <>
          <Txt color={colors.muted}>{num(routine.minutes)} دقیقه · برنامهٔ روزانه</Txt>
          {canStop && <Button label="توقف تکرار روزانه" variant="outline" onPress={() => setConfirm('stop')} />}
        </>
      ) : (
        <>
          <Txt color={colors.muted}>{dateText(date, { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>

          <View style={styles.choices}>
            {activityTypes.map((item) => {
              const selected = item.id === type
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setType(item.id)
                    setError('')
                  }}
                  style={[styles.choice, { backgroundColor: selected ? colors.pine : colors.tint }]}
                >
                  <Icon name={item.icon} size={19} color={selected ? colors.white : colors.green} />
                  <Txt
                    size={14}
                    color={selected ? colors.white : colors.green}
                    weight={selected ? 'bold' : 'medium'}
                    style={{ flexShrink: 1 }}
                  >
                    {item.label}
                  </Txt>
                </Pressable>
              )
            })}
          </View>
          {type === 'custom' && <Field label="نام فعالیت" value={name} onChangeText={setName} maxLength={60} />}
          <View style={[ui.between, ui.card, { padding: 12 }]}>
            <IconButton
              icon="plus"
              label="۵ دقیقه بیشتر"
              onPress={() => setDuration(String(Math.min(1440, (minutes || 0) + 5)))}
            />
            <Field
              label="مدت فعالیت (دقیقه)"
              value={duration}
              inputMode="numeric"
              onChangeText={setDuration}
              maxLength={5}
              style={{ fontSize: 24, textAlign: 'center', borderWidth: 0 }}
            />
            <IconButton
              icon="minus"
              label="۵ دقیقه کمتر"
              onPress={() => setDuration(String(Math.max(1, (minutes || 0) - 5)))}
            />
          </View>
          <View style={[ui.row, { gap: 6 }]}>
            {[15, 20, 30, 45, 60].map((value) => (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityLabel={`${num(value)} دقیقه`}
                accessibilityState={{ selected: minutes === value }}
                style={[styles.duration, minutes === value && styles.selectedChoice]}
                onPress={() => setDuration(String(value))}
              >
                <Txt size={15} weight={minutes === value ? 'bold' : 'medium'}>
                  {num(value)}
                </Txt>
              </Pressable>
            ))}
          </View>
          {type === 'custom' && (
            <Field
              label="کالری فعالیت (اختیاری)"
              placeholder="از ساعت یا دستگاه ورزشی"
              value={kcal}
              inputMode="decimal"
              onChangeText={setKcal}
            />
          )}
          {type !== 'custom' && plan.weightKg === undefined && (
            <Txt size={13} color={colors.muted}>
              برای تخمین انرژی فعالیت، وزن خود را در تنظیمات وارد کنید.
            </Txt>
          )}
          {Number.isFinite(estimate) && (
            <View style={[ui.row, styles.estimate]}>
              <Icon name="activity" size={18} />
              <Txt style={{ flex: 1 }} weight="bold">
                حدود {num(estimate!)} کیلوکالری
              </Txt>
            </View>
          )}
          {!entry && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="تکرار هر روز"
              accessibilityState={{ checked: repeat }}
              onPress={() => setRepeat(!repeat)}
              style={[ui.row, styles.repeat]}
            >
              <Icon name={repeat ? 'check-square' : 'square'} />
              <View style={{ flex: 1 }}>
                <Txt weight="bold">تکرار هر روز</Txt>
                <Txt size={13} color={colors.muted}>
                  روزهای بعد، بعد از ثبت انجام محاسبه می‌شوند.
                </Txt>
              </View>
            </Pressable>
          )}
          {!!error && (
            <Txt color={colors.error} accessibilityRole="alert">
              {error}
            </Txt>
          )}
          {entry && <Button label="حذف ثبت فعالیت" variant="outline" onPress={() => setConfirm('delete')} />}
          {entry && canStop && (
            <Button label="توقف تکرار روزانه" variant="outline" onPress={() => setConfirm('stop')} />
          )}
        </>
      )}
    </Sheet>
  )
}

const getStyles = (colors: ReturnType<typeof useUI>['colors'], ui: ReturnType<typeof useUI>['ui']) =>
  StyleSheet.create({
    card: { padding: 12, gap: 10 },
    stats: { alignItems: 'flex-start', backgroundColor: colors.tint, borderRadius: 13, padding: 11, gap: 10 },
    stat: { flex: 1 },
    line: { ...ui.row, minHeight: 55, paddingVertical: 4, gap: 9 },
    symbol: {
      width: 41,
      height: 41,
      borderRadius: 12,
      backgroundColor: colors.tint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choices: { ...ui.row, flexWrap: 'wrap', gap: 6 },
    choice: {
      ...ui.row,
      flexGrow: 1,
      flexBasis: '44%',
      gap: 7,
      justifyContent: 'center',
      minHeight: 51,
      paddingHorizontal: 8,
      borderRadius: 17,
    },
    selectedChoice: { borderColor: colors.green, backgroundColor: colors.tint },
    duration: {
      flex: 1,
      minHeight: 44,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.line,
    },
    repeat: { gap: 9, minHeight: 48, paddingVertical: 5 },
    estimate: { gap: 8, backgroundColor: colors.tint, borderRadius: 11, padding: 9 },
  })
