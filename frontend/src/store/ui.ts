import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type TimeRange = '1h' | '6h' | '24h' | '7d' | '30d' | 'custom'

interface UIState {
  sidebarOpen: boolean
  selectedTimeRange: TimeRange
  theme: 'dark' | 'light'
  customDateRange: { from: string; to: string } | null
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setTimeRange: (range: TimeRange) => void
  setCustomDateRange: (range: { from: string; to: string } | null) => void
  setTheme: (theme: 'dark' | 'light') => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      selectedTimeRange: '24h',
      theme: 'dark',
      customDateRange: null,

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setTimeRange: (range) => set({ selectedTimeRange: range }),
      setCustomDateRange: (range) => set({ customDateRange: range }),
      setTheme: (theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        set({ theme })
      },
    }),
    {
      name: 'siem-ui',
      partialize: (state) => ({ sidebarOpen: state.sidebarOpen, selectedTimeRange: state.selectedTimeRange, theme: state.theme }),
    }
  )
)
