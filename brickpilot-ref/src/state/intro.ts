import { create } from 'zustand'

const STORAGE_KEY = 'formstead.introSeen'

function readIntroSeen(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function writeIntroSeen(seen: boolean) {
  if (typeof window === 'undefined') return
  try {
    if (seen) window.localStorage.setItem(STORAGE_KEY, '1')
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore storage quota errors
  }
}

interface IntroState {
  introOpen: boolean
  entering: boolean
  hasSeenIntro: boolean
  dismissIntro: () => void
  startEnterTransition: () => void
  replayIntro: () => void
}

export const useIntro = create<IntroState>((set) => ({
  introOpen: !readIntroSeen(),
  entering: false,
  hasSeenIntro: readIntroSeen(),
  dismissIntro: () => {
    writeIntroSeen(true)
    set({ introOpen: false, entering: false, hasSeenIntro: true })
  },
  startEnterTransition: () => {
    set({ entering: true })
    window.setTimeout(() => {
      writeIntroSeen(true)
      set({ introOpen: false, entering: false, hasSeenIntro: true })
    }, 950)
  },
  replayIntro: () => {
    set({ introOpen: true, entering: false })
  },
}))
