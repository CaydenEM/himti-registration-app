import { Navigate, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import { PageSpinner } from './Spinner'

export default function ProtectedRoute({ children, adminOnly = false, userOnly = false }) {
  const { authReady, isAuth, user } = useAuth()
  const location = useLocation()

  if (!authReady) return <PageSpinner />
  if (!isAuth) return <Navigate to="/login" state={{ from: location }} replace />
  if (adminOnly && user?.role !== 'admin') return <Navigate to="/" replace />
  if (userOnly && user?.role === 'admin') return <Navigate to="/admin" replace />
  return children
}
