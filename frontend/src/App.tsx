import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/auth'
import { Layout } from './components/ui/Layout'
import LoginPage from './pages/LoginPage'
import OverviewPage from './pages/OverviewPage'
import AlertsTablePage from './pages/AlertsTablePage'
import AlertDetailPage from './pages/AlertDetailPage'
import MitreHeatmapPage from './pages/MitreHeatmapPage'
import TimelinePage from './pages/TimelinePage'
import RulesManagerPage from './pages/RulesManagerPage'
import AssetsPage from './pages/AssetsPage'
import SettingsPage from './pages/SettingsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="alerts" element={<AlertsTablePage />} />
        <Route path="alerts/:id" element={<AlertDetailPage />} />
        <Route path="mitre" element={<MitreHeatmapPage />} />
        <Route path="timeline" element={<TimelinePage />} />
        <Route path="rules" element={<RulesManagerPage />} />
        <Route path="assets" element={<AssetsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
