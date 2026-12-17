import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { blankPlan, type Plan } from './model'
import { discard } from './device'
import { starterPlan } from './samples'

const storageKey = 'nutriplan.v1'
const PlanContext = createContext<{
  date: Date
  setDate: (date: Date) => void
  plan: Plan
  setPlan: Dispatch<SetStateAction<Plan>>
  storageError: boolean
} | null>(null)

export function PlanProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(() => new Date())
  const photos = useRef<string[]>([])
  const [plan, setPlan] = useState(starterPlan)
  const [readFailed, setReadFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(storageKey)
      .then((value) => {
        if (!active) return
        if (value) setPlan({ ...blankPlan, ...(JSON.parse(value) as Partial<Plan>) })
        setReady(true)
      })
      .catch(() => {
        if (active) {
          setReadFailed(true)
          setStorageError(true)
          setReady(true)
        }
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!ready || readFailed) return
    const current = plan.entries.flatMap((entry) => entry.photoUri ?? [])
    AsyncStorage.setItem(storageKey, JSON.stringify(plan)).then(
      () => {
        photos.current.filter((uri) => !current.includes(uri)).forEach(discard)
        photos.current = current
        setStorageError(false)
      },
      () => setStorageError(true),
    )
  }, [plan, ready, readFailed])

  return (
    ready && (
      <PlanContext.Provider value={{ date, setDate, plan, setPlan, storageError }}>
        {children}
      </PlanContext.Provider>
    )
  )
}

export function usePlan() {
  const context = useContext(PlanContext)
  if (!context) throw new Error('PlanProvider is missing')
  return context
}
