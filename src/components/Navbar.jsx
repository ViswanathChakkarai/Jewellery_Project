import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { ShoppingCart, User, LogOut } from 'lucide-react'

export default function Navbar() {
    const { user, isAdmin, logout } = useAuth()
    const { cartCount } = useCart()
    const navigate = useNavigate()

    const [isLoggingOut, setIsLoggingOut] = useState(false)

    const handleLogout = async () => {
        setIsLoggingOut(true)
        try {
            await logout()
            navigate('/login')
        } catch (error) {
            alert('Logout failed. Please try again.')
        } finally {
            setIsLoggingOut(false)
        }
    }

    return (
        <nav className="bg-primary text-secondary p-4 shadow-lg sticky top-0 z-50">
            <div className="container mx-auto flex justify-between items-center">
                <Link to="/" className="text-2xl font-bold tracking-wider text-accent">
                    Glam GEMS
                </Link>

                <div className="flex items-center gap-6">
                    {!isAdmin && <Link to="/" className="hover:text-accent transition-colors">Home</Link>}
                    <Link to="/shop" className="hover:text-accent transition-colors">Shop</Link>
                    {user && !isAdmin && <Link to="/orders" className="hover:text-accent transition-colors">My Orders</Link>}

                    {isAdmin && (
                        <Link to="/admin" className="text-accent font-semibold border border-accent px-2 py-1 rounded hover:bg-accent hover:text-primary transition-colors">
                            Admin Panel
                        </Link>
                    )}

                    <div className="flex items-center gap-4 ml-2">
                        {!isAdmin && (
                            <Link to="/cart" className="relative hover:text-accent transition-colors" aria-label="View Cart">
                                <ShoppingCart size={24} />
                                {cartCount > 0 && (
                                    <span className="absolute -top-2 -right-2 bg-accent text-primary text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-primary">
                                        {cartCount}
                                    </span>
                                )}
                            </Link>
                        )}

                        {user ? (
                            <button
                                onClick={handleLogout}
                                disabled={isLoggingOut}
                                className="flex items-center gap-2 hover:text-accent transition-colors disabled:opacity-50 cursor-pointer"
                                aria-label="Logout"
                            >
                                <LogOut size={20} />
                                <span className="text-sm font-medium hidden md:inline">{isLoggingOut ? '...' : 'Logout'}</span>
                            </button>
                        ) : (
                            <Link
                                to="/login"
                                className="flex items-center gap-2 bg-accent text-primary px-4 py-1.5 rounded font-medium hover:bg-white transition-colors"
                            >
                                <User size={18} />
                                <span className="hidden md:inline">Login</span>
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    )
}
