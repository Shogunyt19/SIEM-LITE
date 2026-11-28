import { useState, type FormEvent } from 'react'
import { Shield, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useNavigate, Navigate } from 'react-router-dom'
import { LoadingSpinner } from '../components/ui/LoadingSpinner'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoggingIn, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    login({ email, password }, {
      onSuccess: () => navigate('/', { replace: true })
    })
  }

  return (
    <div className="min-h-screen bg-siem-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-siem-accent/15 border border-siem-accent/30 flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-siem-accent" />
          </div>
          <h1 className="text-2xl font-bold text-white">SIEM Lite</h1>
          <p className="text-siem-muted text-sm mt-1">Security Operations Dashboard</p>
        </div>

        {/* Form */}
        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-siem-muted mb-1.5" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="analyst@company.com"
                className="w-full bg-siem-bg border border-siem-border rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-siem-muted mb-1.5" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full bg-siem-bg border border-siem-border rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder:text-siem-muted focus:outline-none focus:border-siem-accent transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-siem-muted hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoggingIn}
              className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
            >
              {isLoggingIn ? <LoadingSpinner size="sm" /> : null}
              {isLoggingIn ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-siem-muted mt-6">
          Restricted access — authorized personnel only
        </p>
      </div>
    </div>
  )
}
