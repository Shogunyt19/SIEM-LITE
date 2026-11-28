import { useMutation, useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { useAuthStore } from '../store/auth'
import type { User } from '../types'

export function useAuth() {
  const { user, token, isAuthenticated, login, logout } = useAuthStore()

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const { data } = await api.post<{ access_token: string; token_type: string }>('/auth/login', {
        email,
        password,
      })
      return data
    },
    onSuccess: async (data) => {
      localStorage.setItem('token', data.access_token)
      const { data: userData } = await api.get<User>('/auth/me')
      login(data.access_token, userData)
      toast.success('Logged in successfully')
    },
    onError: () => toast.error('Invalid credentials'),
  })

  return {
    user,
    token,
    isAuthenticated,
    login: loginMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    logout,
  }
}

export function useCurrentUser() {
  return useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const { data } = await api.get<User>('/auth/me')
      return data
    },
    enabled: !!localStorage.getItem('token'),
  })
}

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await api.get<User[]>('/users')
      return data
    },
  })
}
