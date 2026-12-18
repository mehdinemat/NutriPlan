import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type SetStateAction } from 'react'
import { AppState } from 'react-native'
import { native } from './device'
import { addDays, dateKey, meals, blankPlan, type Plan } from './model'
import { clearSamples, isSample, seedKitchen, seedWeights, starterPlan } from './samples'

type Mode = 'personal' | 'demo'
const storageKey = 'nutriplan.v1'
const PlanContext = createContext<{
  date: Date
  setDate: (date: Date) => void
  plan: Plan
  setPlan: (action: SetStateAction<Plan>) => void
  storageError: boolean
  mode: Mode
  switchMode: (mode: Mode) => void
  onboarding: boolean
  counts: { sample: number; personal: number }
  replacePersonal: (plan: Plan) => Promise<void>
  revertPersonal: () => Promise<void>
} | null>(null)

export function PlanProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date())
  const [personal, setPersonal] = useState(blankPlan)
  const [demo, setDemo] = useState(starterPlan)
  const [mode, setMode] = useState<Mode>('personal')
  const [onboarding, setOnboarding] = useState(false)
  const [counts, setCounts] = useState({ sample: 0, personal: 0 })
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const readFailed = useRef(false)
  const writes = useRef<Promise<unknown>>(Promise.resolve())
  const replaceInProgress = useRef(false)

  useEffect(() => {
    let active = true
    AsyncStorage.multiGet([storageKey, 'nutriplan.demo', 'nutriplan.mode'])
      .then((rows) => {
        if (!active) return
        const [, raw] = rows[0]
        const [, demoRaw] = rows[1]
        const [, savedMode] = rows[2]
        if (raw) {
          const previous = { ...blankPlan, ...JSON.parse(raw) } as Plan
          const sample =
            previous.entries.filter((item) => isSample(item.id)).length +
            previous.activities.filter((item) => isSample(item.id)).length
          const mine = {
            ...clearSamples(previous),
            activities: previous.activities
              .filter((item) => !isSample(item.id))
              .map((item) => ({
                ...item,
                routineId: isSample(item.routineId ?? '') ? undefined : item.routineId,
                weightAtLog: item.weightAtLog === undefined ? (previous.weightKg ?? null) : item.weightAtLog,
              })),
          }
          setPersonal(mine)
          setCounts({ sample, personal: mine.entries.length + mine.activities.length })
          setOnboarding(!savedMode && previous.demo)
        } else setOnboarding(!savedMode)
        if (demoRaw)
          setDemo(
            seedWeights(
              seedKitchen({ ...blankPlan, ...JSON.parse(demoRaw), demo: true, reminders: blankPlan.reminders }),
            ),
          )
        if (savedMode === 'demo') setMode('demo')
        setReady(true)
      })
      .catch(() => {
        if (!active) return
        readFailed.current = true
        setStorageError(true)
        setReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!ready || onboarding || readFailed.current) return
    const values: [string, string][] = [
      [storageKey, JSON.stringify(personal)],
      ['nutriplan.demo', JSON.stringify(demo)],
    ]
    if (!onboarding) values.push(['nutriplan.mode', mode])
    writes.current = writes.current
      .catch(() => {})
      .then(() => AsyncStorage.multiSet(values))
      .then(
        () => setStorageError(false),
        () => setStorageError(true),
      )
  }, [personal, demo, mode, ready, onboarding])

  useEffect(() => {
    if (!native || !ready || onboarding || readFailed.current) return
    let alive = true
    const bridge = native
    const sync = () =>
      bridge
        .widgetWater()
        .then((journal) => {
          if (!alive || replaceInProgress.current) return
          setPersonal((current) => {
            const pending = Object.entries(journal).filter(
              ([day, count]) => count > (current.widgetApplied[day] ?? 0),
            )
            if (!pending.length) return current
            const water = { ...current.water },
              widgetApplied = { ...current.widgetApplied }
            for (const [day, count] of pending) {
              water[day] = (water[day] ?? 0) + count - (widgetApplied[day] ?? 0)
              widgetApplied[day] = count
            }
            return { ...current, water, widgetApplied }
          })
        })
        .catch(() => {})
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void sync()
    })
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void sync()
    }, 2500)
    void sync()
    return () => {
      alive = false
      sub.remove()
      clearInterval(timer)
    }
  }, [onboarding, ready])

  useEffect(() => {
    if (!native || !ready || onboarding || readFailed.current) return
    const threshold = dateKey(addDays(new Date(), -7))
    const eaten = personal.entries
      .filter((e) => e.eaten !== undefined && e.date >= threshold)
      .map((e) => e.date + ':' + meals.findIndex((meal) => meal.id === e.meal))
    const [start, end] = personal.quietHours ?? [-1, -1]
    native.reminderSnapshot([...new Set(eaten)], start, end)
  }, [personal.entries, personal.quietHours, ready, onboarding])

  function switchMode(next: Mode) {
    setMode(next)
    setDate(new Date())
    setOnboarding(false)
  }
  async function replacePersonal(next: Plan) {
    if (mode !== 'personal' || readFailed.current || replaceInProgress.current)
      throw Error('بازیابی در دسترس نیست.')
    replaceInProgress.current = true
    try {
      await writes.current
      await AsyncStorage.setItem('nutriplan.rollback', JSON.stringify(personal))
      next = { ...next, widgetApplied: personal.widgetApplied }
      await AsyncStorage.setItem(storageKey, JSON.stringify(next))
      setPersonal({
        ...next,
        activities: next.activities.map((item) => ({
          ...item,
          weightAtLog: item.weightAtLog === undefined ? (next.weightKg ?? null) : item.weightAtLog,
        })),
      })
    } finally {
      replaceInProgress.current = false
    }
  }
  async function revertPersonal() {
    const value = await AsyncStorage.getItem('nutriplan.rollback')
    if (!value) throw Error('نسخهٔ بازگشت وجود ندارد.')
    await replacePersonal({ ...blankPlan, ...JSON.parse(value) })
  }
  return (
    ready && (
      <PlanContext.Provider
        value={{
          date,
          setDate,
          plan: mode === 'demo' ? demo : personal,
          setPlan: mode === 'demo' ? setDemo : setPersonal,
          mode,
          switchMode,
          onboarding,
          counts,
          storageError,
          replacePersonal,
          revertPersonal,
        }}
      >
        {children}
      </PlanContext.Provider>
    )
  )
}
export function usePlan() {
  const context = useContext(PlanContext)
  if (!context) throw Error('PlanProvider is missing')
  return context
}
