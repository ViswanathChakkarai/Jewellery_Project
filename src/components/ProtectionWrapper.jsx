import { useAuth } from '../context/AuthContext'
import { Navigate } from 'react-router-dom'

export const ProtectionWrapper = ({ children, requireAdmin = false }) => {
    const { user, profile, loading } = useAuth()

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
            </div>
        )
    }

    if (!user) {
        return <Navigate to="/login" replace />
    }

    if (requireAdmin && profile?.role !== 'admin') {
        return <Navigate to="/" replace />
    }

    return children
}
