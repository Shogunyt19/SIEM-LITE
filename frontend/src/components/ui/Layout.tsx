import { NavLink, useNavigate, Outlet } from 'react-router-dom'
import {
  Shield, LayoutDashboard, Bell, Map, Clock, FileCode2,
  Server, Settings, ChevronLeft, ChevronRight, RefreshCw,
  LogOut, User, Menu
} from 'lucide-react'
import { clsx } from 'clsx'

import { useUIStore } from '../../store/ui'
import { useAuthStore } from '../../store/auth'
import { useAlerts } from '../../hooks/useAlerts'
import { useQueryClient } from '@tanstack/react-query'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Overview', end: true },
  { to: '/alerts', icon: Bell, label: 'Alerts' },
  { to: '/mitre', icon: Map, label: 'MITRE ATT&CK' },
  { to: '/timeline', icon: Clock, label: 'Timeline' },
  { to: '/rules', icon: FileCode2, label: 'Rules' },
  { to: '/assets', icon: Server, label: 'Assets' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

function TimeRangeSelector() {
  const { selectedTimeRange, setTimeRange } = useUIStore()
  const ranges = ['1h', '6h', '24h', '7d', '30d'] as const

  return (
    <div className="flex items-center gap-1 bg-siem-surface border border-siem-border rounded-lg p-1">
      {ranges.map(r => (
        <button
          key={r}
          onClick={() => setTimeRange(r)}
          className={clsx(
            'px-3 py-1 rounded text-xs font-medium transition-colors',
            selectedTimeRange === r
              ? 'bg-siem-accent text-white'
              : 'text-siem-muted hover:text-white'
          )}
        >
          {r}
        </button>
      ))}
    </div>
  )
}

interface LayoutProps {}

export function Layout(_: LayoutProps) {
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: alertsData } = useAlerts({ status: 'open', size: 1 })
  const openCount = alertsData?.total ?? 0

  const handleRefresh = () => {
    qc.invalidateQueries()
  }

  return (
    <div className="flex h-screen bg-siem-bg overflow-hidden">
      {/* Sidebar */}
      <aside
        className={clsx(
          'flex flex-col bg-siem-surface border-r border-siem-border transition-all duration-300 shrink-0',
          sidebarOpen ? 'w-56' : 'w-14'
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-siem-border">
          <Shield className="w-7 h-7 text-siem-accent shrink-0" />
          {sidebarOpen && (
            <span className="text-sm font-bold text-white whitespace-nowrap">SIEM Lite</span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm font-medium transition-colors group',
                  isActive
                    ? 'bg-siem-accent/15 text-siem-accent'
                    : 'text-siem-muted hover:text-white hover:bg-siem-border'
                )
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              {sidebarOpen && <span className="whitespace-nowrap">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User menu */}
        <div className="border-t border-siem-border p-2">
          <div className={clsx('flex items-center gap-2 px-2 py-2 rounded-lg', sidebarOpen && 'mb-1')}>
            <div className="w-7 h-7 rounded-full bg-siem-accent/20 border border-siem-accent/30 flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5 text-siem-accent" />
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-white truncate">{user?.email ?? 'User'}</p>
                <p className="text-xs text-siem-muted capitalize">{user?.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={logout}
            className={clsx(
              'flex items-center gap-2 w-full px-2 py-2 rounded-lg text-sm text-siem-muted hover:text-red-400 hover:bg-red-900/20 transition-colors',
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          className="flex items-center justify-center py-3 border-t border-siem-border text-siem-muted hover:text-white transition-colors"
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 px-6 py-3 bg-siem-surface border-b border-siem-border">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="p-1.5 rounded-lg text-siem-muted hover:text-white hover:bg-siem-border transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <TimeRangeSelector />
            <button
              onClick={handleRefresh}
              className="p-2 rounded-lg text-siem-muted hover:text-white hover:bg-siem-border transition-colors"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/alerts?status=open')}
              className="relative p-2 rounded-lg text-siem-muted hover:text-white hover:bg-siem-border transition-colors"
              title="Open alerts"
            >
              <Bell className="w-4 h-4" />
              {openCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-siem-danger rounded-full text-white text-[10px] flex items-center justify-center font-bold px-0.5">
                  {openCount > 99 ? '99+' : openCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
