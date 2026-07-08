import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { sendOrderConfirmation } from '../../lib/emailService'

export default function Checkout() {
    const { user, profile } = useAuth()
    const { cartItems, cartTotal, clearCart } = useCart()
    const navigate = useNavigate()
    const [loading, setLoading] = useState(false)
    const [address, setAddress] = useState(profile?.shipping_address || '')

    const generateOrderNumber = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
        const gen = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
        return `${gen()}-${gen()}-${gen()}`
    }

    const handleCheckout = async (e) => {
        e.preventDefault()
        const orderAddress = address || profile?.shipping_address

        if (!orderAddress) {
            alert('Please provide a shipping address.')
            return
        }

        setLoading(true)

        try {
            const orderNumber = generateOrderNumber()

            // 1. Create Order
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert([{
                    user_id: user.id,
                    total_amount: cartTotal,
                    status: 'completed', // Mocking success
                    shipping_address: orderAddress,
                    order_number: orderNumber
                }])
                .select()
                .single()

            if (orderError) throw orderError

            // 2. Create Order Items (Saving detailed snapshot)
            const orderItems = cartItems.map(item => ({
                order_id: order.id,
                product_id: item.id,
                quantity: item.quantity,
                price_at_purchase: item.offer_price || item.price
            }))

            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(orderItems)

            if (itemsError) {
                console.error('Error saving order items:', itemsError)
                alert('Order placed, but we couldn\'t save the item details. Please ensure your database tables are correctly set up.')
            }

            // --- NEW: Decrement Stock ---
            for (const item of cartItems) {
                const { data: currentProduct, error: stockFetchError } = await supabase
                    .from('products')
                    .select('stock')
                    .eq('id', item.id)
                    .single()

                if (stockFetchError) {
                    console.error(`Error fetching stock for ${item.name}:`, stockFetchError)
                    continue
                }

                const newStock = Math.max(0, currentProduct.stock - item.quantity)
                const { error: stockUpdateError } = await supabase
                    .from('products')
                    .update({ stock: newStock })
                    .eq('id', item.id)

                if (stockUpdateError) {
                    console.error(`Error updating stock for ${item.name}:`, stockUpdateError)
                }
            }
            // ---------------------------

            // 3. Send Confirmation Email
            try {
                const enrichedItems = cartItems.map(item => ({
                    ...item,
                    name: item.name, // Ensure name is passed
                    price: item.offer_price || item.price
                }))

                await sendOrderConfirmation(user.email, {
                    orderNumber: orderNumber,
                    totalAmount: cartTotal,
                    items: enrichedItems,
                    customerName: profile?.full_name || user.email.split('@')[0]
                })
            } catch (emailErr) {
                console.error('Silent email failure:', emailErr)
                // Don't alert the user, as the order was successful
            }

            clearCart()
            alert('Order placed successfully! You can view it in your Purchase History.')
            navigate('/orders')
        } catch (error) {
            console.error('Checkout error:', error)
            alert('Checkout failed: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-xl mx-auto bg-white p-8 rounded-lg shadow">
            <h1 className="text-3xl font-serif text-center mb-8">Checkout</h1>

            <div className="mb-8 p-4 bg-gray-50 rounded">
                <div className="flex justify-between font-bold mb-2">
                    <span>Total Amount</span>
                    <span className="text-xl">${cartTotal.toFixed(2)}</span>
                </div>
                <p className="text-sm text-gray-500">{cartItems.length} items</p>
            </div>

            <form onSubmit={handleCheckout} className="space-y-6">
                {!profile?.shipping_address ? (
                    <div>
                        <label className="block text-sm font-medium mb-1">Shipping Address</label>
                        <textarea
                            required
                            rows="3"
                            className="w-full p-3 border rounded focus:ring-2 focus:ring-accent outline-none"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Enter your delivery address..."
                        ></textarea>
                    </div>
                ) : (
                    <div className="p-4 bg-gray-50 rounded border border-gray-100">
                        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Shipping to:</label>
                        <p className="text-gray-700">{profile.shipping_address}</p>
                    </div>
                )}

                <div className="p-4 border border-dashed border-accent bg-yellow-50 rounded text-sm text-center text-yellow-800">
                    Payment integration would go here. (Mocked for Demo)
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-primary text-secondary py-3 rounded font-bold hover:bg-black transition-colors"
                >
                    {loading ? 'Processing...' : 'Place Order'}
                </button>
            </form>
        </div>
    )
}
