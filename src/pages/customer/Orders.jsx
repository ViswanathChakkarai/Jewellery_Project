import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { Package, Calendar, MapPin, ChevronDown, ChevronUp, CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Orders() {
    const { user } = useAuth()
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [expandedOrders, setExpandedOrders] = useState(new Set())

    useEffect(() => {
        if (user) fetchOrders()
    }, [user])

    const fetchOrders = async () => {
        try {
            const { data, error } = await supabase
                .from('orders')
                .select(`
                    *,
                    order_items (
                        *,
                        products (*)
                    )
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })

            if (error) throw error
            setOrders(data || [])
        } catch (error) {
            console.error('Error fetching orders:', error)
        } finally {
            setLoading(false)
        }
    }

    const toggleExpand = (orderId) => {
        setExpandedOrders(prev => {
            const next = new Set(prev)
            if (next.has(orderId)) next.delete(orderId)
            else next.add(orderId)
            return next
        })
    }

    const getStatusStage = (status) => {
        switch (status?.toLowerCase()) {
            case 'completed': return 3
            case 'dispatched': return 2
            default: return 1 // Received
        }
    }

    const ProgressBar = ({ status }) => {
        const stage = getStatusStage(status)
        const steps = [
            { id: 1, label: 'Order Received' },
            { id: 2, label: 'Dispatched' },
            { id: 3, label: 'Delivered' }
        ]

        return (
            <div className="py-6">
                <div className="relative flex justify-between">
                    {/* Background Line */}
                    <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-200 -translate-y-1/2 z-0" />

                    {/* Active Line */}
                    <div
                        className="absolute top-1/2 left-0 h-0.5 bg-accent -translate-y-1/2 z-0 transition-all duration-500"
                        style={{ width: `${((stage - 1) / (steps.length - 1)) * 100}%` }}
                    />

                    {steps.map((step) => (
                        <div key={step.id} className="relative z-10 flex flex-col items-center">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors duration-500 ${stage >= step.id ? 'bg-accent border-accent text-white' : 'bg-white border-gray-200 text-gray-300'
                                }`}>
                                {stage >= step.id ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                            </div>
                            <span className={`text-[10px] sm:text-xs mt-2 font-bold uppercase tracking-tight ${stage >= step.id ? 'text-accent' : 'text-gray-400'
                                }`}>
                                {step.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    if (loading) return <div className="text-center py-20 animate-pulse text-gray-400">Loading your history...</div>

    if (orders.length === 0) {
        return (
            <div className="text-center py-20 space-y-6">
                <div className="flex justify-center">
                    <Package size={64} className="text-gray-200" />
                </div>
                <h2 className="text-3xl font-serif text-primary/50">No Orders Yet</h2>
                <p className="text-gray-400 max-w-xs mx-auto">When you buy some gems, they'll show up here for you to track.</p>
                <Link to="/shop" className="inline-block bg-primary text-secondary px-8 py-3 rounded-full font-medium hover:bg-black transition-all hover:scale-105">
                    Start Shopping
                </Link>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8 px-4 pb-12">
            <h1 className="text-4xl font-serif text-primary">Purchase History</h1>

            <div className="space-y-6">
                {orders.map((order) => {
                    const isExpanded = expandedOrders.has(order.id)
                    return (
                        <div key={order.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all duration-300 hover:shadow-md">
                            {/* Order Header / Summary */}
                            <div
                                onClick={() => toggleExpand(order.id)}
                                className="p-5 cursor-pointer hover:bg-gray-50/50 flex flex-wrap justify-between items-center gap-4 border-b"
                            >
                                <div className="flex items-center gap-6 sm:gap-10">
                                    <div className="space-y-1">
                                        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">Order Placed</p>
                                        <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                                            <Calendar size={14} className="text-accent" />
                                            {new Date(order.created_at).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">Total</p>
                                        <p className="text-sm font-black text-primary">${order.total_amount?.toFixed(2)}</p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">Order ID</p>
                                        <p className="text-xs font-mono text-accent font-bold uppercase transition-colors hover:text-primary">
                                            {order.order_number || order.id.slice(0, 8).toUpperCase()}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${order.status === 'completed' ? 'bg-green-50 text-green-600 border border-green-100' :
                                        order.status === 'failed' ? 'bg-red-50 text-red-600 border border-red-100' :
                                            'bg-blue-50 text-blue-600 border border-blue-100'
                                        }`}>
                                        {order.status}
                                    </span>
                                    {isExpanded ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                                </div>
                            </div>

                            {/* Expanded Details */}
                            {isExpanded && (
                                <div className="p-6 space-y-8 animate-in slide-in-from-top-2 duration-300">
                                    {/* Progress Bar */}
                                    <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-50">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-4 px-2">Delivery Status</h4>
                                        <ProgressBar status={order.status} />
                                    </div>

                                    {/* Items & Shipping Grid */}
                                    <div className="grid md:grid-cols-3 gap-8">
                                        {/* Items List */}
                                        <div className="md:col-span-2 space-y-4">
                                            <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Order Items</h4>
                                            <div className="space-y-4">
                                                {order.order_items && order.order_items.length > 0 ? (
                                                    order.order_items.map((item) => (
                                                        <div key={item.id} className="flex gap-4 group">
                                                            <div className="relative overflow-hidden rounded-xl border border-gray-100 shadow-sm">
                                                                <img
                                                                    src={item.products?.images?.[0] || 'https://via.placeholder.com/100'}
                                                                    className="w-20 h-20 object-cover transition-transform duration-500 group-hover:scale-110"
                                                                    alt={item.products?.name}
                                                                />
                                                                <div className="absolute bottom-0 right-0 bg-primary/80 text-secondary text-[10px] px-1.5 py-0.5 font-bold">
                                                                    x{item.quantity}
                                                                </div>
                                                            </div>
                                                            <div className="flex-1 py-1">
                                                                <div className="flex justify-between items-start">
                                                                    <h5 className="font-bold text-primary group-hover:text-accent transition-colors">{item.products?.name || 'Unknown Product'}</h5>
                                                                    <p className="font-serif font-black text-accent">${item.price_at_purchase?.toFixed(2)}</p>
                                                                </div>
                                                                <p className="text-xs text-gray-500 mt-1 line-clamp-1">{item.products?.description}</p>
                                                                <div className="mt-2 text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                                                                    Unit Price: ${item.price_at_purchase}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-orange-700 text-sm italic">
                                                        No item details found for this order. This might happen if the order was placed before the "Purchase History" feature was fully enabled.
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Shipping Info */}
                                        <div className="space-y-4">
                                            <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Shipping To</h4>
                                            <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-50 space-y-3">
                                                <div className="flex gap-2">
                                                    <MapPin size={16} className="text-accent shrink-0 mt-0.5" />
                                                    <p className="text-sm text-gray-600 leading-relaxed font-medium">
                                                        {order.shipping_address}
                                                    </p>
                                                </div>
                                                <div className="pt-3 border-t border-gray-100">
                                                    <button className="text-[10px] font-black text-accent uppercase tracking-widest hover:text-primary transition-colors">
                                                        Track Package
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
