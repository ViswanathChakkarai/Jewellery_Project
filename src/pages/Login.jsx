import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'
import { Mail, Lock, Phone } from 'lucide-react'

export default function Login() {
    const [isLogin, setIsLogin] = useState(true)
    const [isAdminLogin, setIsAdminLogin] = useState(false)
    const [loading, setLoading] = useState(false)
    const [captcha, setCaptcha] = useState({ q: '', a: 0 })
    const [userAnswer, setUserAnswer] = useState('')
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        mobile: ''
    })
    const navigate = useNavigate()

    useEffect(() => {
        if (!isLogin) {
            generateCaptcha()
            setIsAdminLogin(false) // No admin registration from this form
        }
    }, [isLogin])

    const generateCaptcha = () => {
        const n1 = Math.floor(Math.random() * 10)
        const n2 = Math.floor(Math.random() * 10)
        setCaptcha({ q: `${n1} + ${n2}`, a: n1 + n2 })
        setUserAnswer('')
    }

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!isLogin && parseInt(userAnswer) !== captcha.a) {
            alert('Incorrect captcha. Please try again.')
            generateCaptcha()
            return
        }

        setLoading(true)
        try {
            if (isLogin) {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: formData.email,
                    password: formData.password
                })
                if (error) throw error

                // Fetch profile to check role
                let { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .maybeSingle()

                if (profileError) throw profileError

                // Lazy Profile Creation: If profile missing, create one
                if (!profile) {
                    const { data: newProfile, error: createError } = await supabase
                        .from('profiles')
                        .insert([{
                            id: data.user.id,
                            email: data.user.email,
                            role: 'customer' // Default to customer
                        }])
                        .select('role')
                        .single()

                    if (createError) throw createError
                    profile = newProfile
                }

                if (isAdminLogin) {
                    if (profile.role !== 'admin') {
                        await supabase.auth.signOut()
                        throw new Error('Access denied. This is an Admin-only portal.')
                    }
                    navigate('/admin')
                } else {
                    if (profile.role === 'admin') {
                        await supabase.auth.signOut()
                        throw new Error('Admin account detected. Please use the Admin Portal switch at the top to log in.')
                    }
                    navigate('/')
                }
            } else {
                const { error } = await supabase.auth.signUp({
                    email: formData.email,
                    password: formData.password,
                    options: {
                        data: {
                            mobile_number: formData.mobile,
                            role: 'customer'
                        }
                    }
                })
                if (error) throw error
                alert('Registration successful! Please check your email for confirmation.')
                setIsLogin(true)
            }
        } catch (error) {
            alert(error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className={`max-w-md mx-auto p-8 rounded-lg shadow-xl border transition-all duration-500 ${isAdminLogin && isLogin ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-gray-100'} mt-10`}>
            {isLogin && (
                <div className="flex bg-gray-100 p-1 rounded-full mb-8">
                    <button
                        onClick={() => setIsAdminLogin(false)}
                        className={`flex-1 py-2 rounded-full text-sm font-semibold transition-all ${!isAdminLogin ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-primary'}`}
                    >
                        Customer
                    </button>
                    <button
                        onClick={() => setIsAdminLogin(true)}
                        className={`flex-1 py-2 rounded-full text-sm font-semibold transition-all ${isAdminLogin ? 'bg-primary text-accent shadow-sm' : 'text-gray-500 hover:text-primary'}`}
                    >
                        Admin
                    </button>
                </div>
            )}

            <h2 className={`text-3xl font-serif text-center mb-6 ${isAdminLogin && isLogin ? 'text-accent' : 'text-primary'}`}>
                {isLogin ? (isAdminLogin ? 'Admin Portal' : 'Welcome Back') : 'Create Account'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isAdminLogin && isLogin ? 'text-gray-400' : 'text-gray-700'}`}>Email</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="email"
                            name="email"
                            required
                            className={`w-full pl-10 pr-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none ${isAdminLogin && isLogin ? 'bg-zinc-800 border-zinc-700 text-white' : 'bg-white border-gray-300'}`}
                            placeholder={isAdminLogin ? "admin@luxegems.com" : "you@example.com"}
                            value={formData.email}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isAdminLogin && isLogin ? 'text-gray-400' : 'text-gray-700'}`}>Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="password"
                            name="password"
                            required
                            className={`w-full pl-10 pr-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none ${isAdminLogin && isLogin ? 'bg-zinc-800 border-zinc-700 text-white' : 'bg-white border-gray-300'}`}
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                        />
                    </div>
                </div>

                {!isLogin && (
                    <>
                        <div>
                            <label className="block text-sm font-medium mb-1">Mobile Number</label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                <input
                                    type="tel"
                                    name="mobile"
                                    required
                                    className="w-full pl-10 pr-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none"
                                    placeholder="+1 234 567 8900"
                                    value={formData.mobile}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div className="bg-gray-50 p-3 rounded border border-dashed border-gray-200">
                            <label className="block text-sm font-medium mb-2 text-gray-600">Verification: What is {captcha.q}?</label>
                            <input
                                type="number"
                                required
                                className="w-full px-3 py-2 border rounded focus:ring-1 focus:ring-accent outline-none"
                                placeholder="Enter result"
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                            />
                        </div>
                    </>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-2 rounded font-semibold transition-all disabled:opacity-50 ${isAdminLogin && isLogin ? 'bg-accent text-primary hover:bg-white' : 'bg-primary text-secondary hover:bg-black'}`}
                >
                    {loading ? 'Processing...' : (isLogin ? (isAdminLogin ? 'Admin Secure Login' : 'Login') : 'Register')}
                </button>
            </form>

            <div className={`mt-6 text-center text-sm ${isAdminLogin && isLogin ? 'text-gray-500' : ''}`}>
                {isLogin ? (
                    isAdminLogin ? (
                        <span className="text-gray-500">Authorized personnel only</span>
                    ) : (
                        <>
                            Don't have an account?
                            <button
                                onClick={() => setIsLogin(false)}
                                className="text-accent font-semibold ml-1 hover:underline"
                            >
                                Sign Up
                            </button>
                        </>
                    )
                ) : (
                    <>
                        Already have an account?
                        <button
                            onClick={() => setIsLogin(true)}
                            className="text-accent font-semibold ml-1 hover:underline"
                        >
                            Login
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
