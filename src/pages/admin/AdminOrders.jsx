import { useState, useEffect, Fragment } from 'react'
import { supabase } from '../../lib/supabase'
import { Package, Calendar, User, ChevronDown, ChevronUp, ExternalLink, Clock, Truck, CheckCircle2, AlertCircle } from 'lucide-react'

export default function AdminOrders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [expandedOrders, setExpandedOrders] = useState(new Set())
    const [orderItemsMap, setOrderItemsMap] = useState({}) // Cache for items: { orderId: [items] }
    const [itemsLoading, setItemsLoading] = useState({}) // Loading state per order: { orderId: true/false }
    const [itemsError, setItemsError] = useState({}) // Error state per order: { orderId: 'error msg' }

    useEffect(() => {
        fetchOrders()
    }, [])

    const fetchOrders = async () => {
        setLoading(true)
        setError(null)
        try {
            // 1. Fetch orders
            const { data: ordersData, error: ordersError } = await supabase
                .from('orders')
                .select('*')
                .order('created_at', { ascending: false })

            if (ordersError) throw ordersError

            // 2. Fetch profiles (batch)
            const { data: profilesData, error: profilesError } = await supabase
                .from('profiles')
                .select('id, email')

            if (profilesError) console.warn('Could not fetch profiles:', profilesError)

            // Merge profile data
            const enrichedOrders = ordersData.map(order => ({
                ...order,
                profiles: profilesData?.find(p => p.id === order.user_id)
            }))

            setOrders(enrichedOrders || [])
        } catch (error) {
            console.error('Error fetching orders:', error)
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    const fetchOrderItems = async (orderId) => {
        if (orderItemsMap[orderId]) return // Already cached

        setItemsLoading(prev => ({ ...prev, [orderId]: true }))
        setItemsError(prev => ({ ...prev, [orderId]: null }))

        try {
            // 1. Fetch order items
            const { data: itemsData, error: itemsError } = await supabase
                .from('order_items')
                .select('*')
                .eq('order_id', orderId)

            if (itemsError) throw itemsError

            if (!itemsData || itemsData.length === 0) {
                setOrderItemsMap(prev => ({ ...prev, [orderId]: [] }))
                return
            }

            // 2. Fetch products for these items (batch)
            const productIds = Array.from(new Set(itemsData.map(item => item.product_id)))
            const { data: productsData, error: productsError } = await supabase
                .from('products')
                .select('id, name, images')
                .in('id', productIds)

            if (productsError) console.warn('Could not fetch products for items:', productsError)

            // 3. Merge products into items
            const enrichedItems = itemsData.map(item => ({
                ...item,
                products: productsData?.find(p => p.id === item.product_id)
            }))

            setOrderItemsMap(prev => ({ ...prev, [orderId]: enrichedItems }))
        } catch (err) {
            console.error(`Error fetching items for order ${orderId}:`, err)
            setItemsError(prev => ({ ...prev, [orderId]: err.message }))
        } finally {
            setItemsLoading(prev => ({ ...prev, [orderId]: false }))
        }
    }

    const toggleExpand = (orderId) => {
        setExpandedOrders(prev => {
            const next = new Set(prev)
            if (next.has(orderId)) {
                next.delete(orderId)
            } else {
                next.add(orderId)
                fetchOrderItems(orderId)
            }
            return next
        })
    }

    const updateStatus = async (orderId, newStatus) => {
        try {
            const { error } = await supabase
                .from('orders')
                .update({ status: newStatus })
                .eq('id', orderId)

            if (error) throw error
            setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
        } catch (error) {
            alert('Error updating status: ' + error.message)
        }
    }

    const getStatusStyle = (status) => {
        switch (status?.toLowerCase()) {
            case 'completed': return 'bg-green-100 text-green-700 border-green-200'
            case 'dispatched': return 'bg-blue-100 text-blue-700 border-blue-200'
            case 'failed': return 'bg-red-100 text-red-700 border-red-200'
            default: return 'bg-yellow-100 text-yellow-700 border-yellow-200'
        }
    }

    if (loading) return <div className="p-8 text-center text-gray-500 animate-pulse">Loading all orders...</div>

    if (error) {
        return (
            <div className="p-8 text-center bg-red-50 rounded-lg border border-red-100">
                <AlertCircle className="mx-auto text-red-500 mb-2" size={32} />
                <h3 className="text-red-800 font-bold">Error Loading Orders</h3>
                <p className="text-red-600 text-sm mb-4">{error}</p>
                <button
                    onClick={fetchOrders}
                    className="bg-red-600 text-white px-4 py-2 rounded text-sm font-bold hover:bg-red-700 transition-colors"
                >
                    Try Again
                </button>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-end">
                <button
                    onClick={fetchOrders}
                    className="text-gray-400 hover:text-primary text-xs flex items-center gap-1 transition-colors"
                >
                    <Clock size={12} /> Refresh List
                </button>
            </div>
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="p-4 font-semibold text-gray-600">Order ID</th>
                            <th className="p-4 font-semibold text-gray-600">Customer</th>
                            <th className="p-4 font-semibold text-gray-600">Date</th>
                            <th className="p-4 font-semibold text-gray-600">Total</th>
                            <th className="p-4 font-semibold text-gray-600">Status</th>
                            <th className="p-4 font-semibold text-gray-600">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {orders.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="p-8 text-center text-gray-500">No orders found.</td>
                            </tr>
                        ) : (
                            orders.map((order) => (
                                <Fragment key={order.id}>
                                    <tr className={`hover:bg-gray-50/50 transition-colors ${expandedOrders.has(order.id) ? 'bg-gray-50' : ''}`}>
                                        <td className="p-4 font-mono text-xs font-bold text-accent">
                                            {order.order_number || order.id.slice(0, 8).toUpperCase()}
                                        </td>
                                        <td className="p-4 text-sm">
                                            <div className="flex items-center gap-2">
                                                <User size={14} className="text-gray-400" />
                                                {order.profiles?.email || 'Guest/Unknown'}
                                            </div>
                                        </td>
                                        <td className="p-4 text-sm text-gray-600">
                                            {new Date(order.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="p-4 text-sm font-bold text-primary">
                                            ${order.total_amount?.toFixed(2)}
                                        </td>
                                        <td className="p-4">
                                            <select
                                                value={order.status}
                                                onChange={(e) => updateStatus(order.id, e.target.value)}
                                                className={`text-[10px] uppercase tracking-widest font-black px-3 py-1 rounded-full border outline-none cursor-pointer ${getStatusStyle(order.status)}`}
                                            >
                                                <option value="received">Received</option>
                                                <option value="dispatched">Dispatched</option>
                                                <option value="completed">Delivered</option>
                                                <option value="failed">Failed</option>
                                            </select>
                                        </td>
                                        <td className="p-4">
                                            <button
                                                onClick={() => toggleExpand(order.id)}
                                                className="flex items-center gap-1 text-xs font-bold text-gray-400 hover:text-primary transition-colors"
                                            >
                                                {expandedOrders.has(order.id) ? (
                                                    <><ChevronUp size={16} /> Hide</>
                                                ) : (
                                                    <><ChevronDown size={16} /> View Details</>
                                                )}
                                            </button>
                                        </td>
                                    </tr>
                                    {expandedOrders.has(order.id) && (
                                        <tr>
                                            <td colSpan="6" className="p-0">
                                                <div className="bg-gray-50/50 p-6 border-b border-t border-gray-100 animate-in fade-in duration-300">
                                                    <div className="max-w-4xl grid md:grid-cols-2 gap-8">
                                                        {/* Items List */}
                                                        <div className="space-y-4">
                                                            <h4 className="text-[10px] uppercase tracking-widest font-black text-gray-400">Order Items</h4>
                                                            <div className="space-y-3">
                                                                {itemsLoading[order.id] ? (
                                                                    <div className="p-4 text-center text-xs text-gray-400 animate-pulse">Loading items...</div>
                                                                ) : itemsError[order.id] ? (
                                                                    <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-red-700 text-xs">
                                                                        <p className="font-bold mb-1">Error loading items:</p>
                                                                        <p>{itemsError[order.id]}</p>
                                                                        <p className="mt-2 text-[10px] uppercase font-bold">Check Supabase RLS policies for "order_items" table.</p>
                                                                    </div>
                                                                ) : orderItemsMap[order.id] && orderItemsMap[order.id].length > 0 ? (
                                                                    orderItemsMap[order.id].map((item) => (
                                                                        <div key={item.id} className="flex gap-4 items-center bg-white p-2 rounded-lg border border-gray-100 shadow-sm">
                                                                            <img
                                                                                src={item.products?.images?.[0] || 'https://via.placeholder.com/50'}
                                                                                className="w-12 h-12 object-cover rounded-md"
                                                                                alt=""
                                                                            />
                                                                            <div className="flex-1">
                                                                                <p className="text-sm font-bold text-primary">{item.products?.name || 'Unknown Product'}</p>
                                                                                <p className="text-xs text-gray-500">${item.price_at_purchase} x {item.quantity}</p>
                                                                            </div>
                                                                            <p className="text-sm font-black text-accent">${(item.price_at_purchase * item.quantity).toFixed(2)}</p>
                                                                        </div>
                                                                    ))
                                                                ) : (
                                                                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-orange-700 text-xs italic">
                                                                        No items found for this order. This may happen if the table relationship is missing or data was manually modified.
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Shipping Info */}
                                                        <div className="space-y-4">
                                                            <h4 className="text-[10px] uppercase tracking-widest font-black text-gray-400">Shipping Details</h4>
                                                            <div className="bg-white p-4 rounded-xl border border-gray-100 text-sm">
                                                                <p className="text-gray-600 leading-relaxed font-medium">
                                                                    {order.shipping_address}
                                                                </p>
                                                            </div>
                                                            <div className="pt-2 flex items-center gap-4 text-xs text-gray-400">
                                                                <span className="flex items-center gap-1">
                                                                    <Clock size={12} /> Ordered: {new Date(order.created_at).toLocaleTimeString()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </Fragment>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
