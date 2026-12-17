import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { blankPlan, type Plan } from './model'
import { starterPlan } from './samples'

const storageKey = 'nutriplan.v1'
const PlanContext = createContext<{
  plan: Plan
  setPlan: Dispatch<SetStateAction<Plan>>
  storageError: boolean
} | null>(null)

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState(starterPlan)
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(storageKey).then(value => {
      if (!active) return
      if (value) setPlan({ ...blankPlan, ...JSON.parse(value) as Partial<Plan> })
      setReady(true)
    }).catch(() => {
      if (active) {
        setStorageError(true)
        setReady(true)
      }
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (ready) AsyncStorage.setItem(storageKey, JSON.stringify(plan)).then(
      () => setStorageError(false),
      () => setStorageError(true),
    )
  }, [plan, ready])

  return ready && <PlanContext.Provider value={{ plan, setPlan, storageError }}>{children}</PlanContext.Provider>
}

export function usePlan() {
  const context = useContext(PlanContext)
  if (!context) throw new Error('PlanProvider is missing')
  return context
}
