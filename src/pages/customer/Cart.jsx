import { useCart } from '../../context/CartContext'
import { Trash2, Plus, Minus, ArrowRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

export default function Cart() {
    const { cartItems, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart()
    const navigate = useNavigate()

    if (cartItems.length === 0) {
        return (
            <div className="text-center py-20 space-y-6">
                <h2 className="text-3xl font-serif">Your Cart is Empty</h2>
                <p className="text-gray-500">Looks like you haven't added any gems yet.</p>
                <Link
                    to="/shop"
                    className="inline-block bg-primary text-secondary px-8 py-3 rounded-full font-medium hover:bg-black transition-colors"
                >
                    Start Shopping
                </Link>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <h1 className="text-3xl font-serif text-primary">Shopping Cart</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-4">
                    {cartItems.map((item) => (
                        <div key={item.id} className="flex gap-4 p-4 bg-white rounded-lg shadow-sm border border-gray-100">
                            <img
                                src={item.images?.[0] || 'https://via.placeholder.com/100'}
                                alt={item.name}
                                className="w-24 h-24 object-cover rounded"
                            />
                            <div className="flex-1 space-y-1">
                                <div className="flex justify-between">
                                    <h3 className="font-medium text-lg">{item.name}</h3>
                                    <span className="font-serif">
                                        ${(item.offer_price || item.price) * item.quantity}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <p className="text-sm text-gray-500">
                                        ${item.offer_price || item.price} each
                                    </p>
                                    {item.offer_price && (
                                        <span className="text-xs text-gray-400 line-through">
                                            ${item.price}
                                        </span>
                                    )}
                                </div>

                                {/* Stock Warning - Shows remaining available */}
                                {item.stock < 6 && (
                                    <p className="text-xs text-red-600 font-medium">
                                        Only {item.stock - item.quantity} available in stock
                                    </p>
                                )}

                                <div className="flex justify-between items-end pt-2">
                                    <div className="flex items-center gap-3 bg-gray-50 rounded px-2">
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                            className="p-1 hover:text-accent"
                                        >
                                            <Minus size={14} />
                                        </button>
                                        <span className="text-sm font-medium w-4 text-center">{item.quantity}</span>
                                        <button
                                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                            disabled={item.quantity >= item.stock}
                                            className="p-1 hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed"
                                            title={item.quantity >= item.stock ? `Only ${item.stock} available` : ''}
                                        >
                                            <Plus size={14} />
                                        </button>
                                    </div>

                                    <button
                                        onClick={() => removeFromCart(item.id)}
                                        className="text-red-400 hover:text-red-600 p-1"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="md:col-span-1">
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 space-y-6 sticky top-24">
                        <h3 className="font-serif text-xl border-b pb-4">Order Summary</h3>

                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span>${cartTotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-gray-500">
                                <span>Shipping</span>
                                <span>Calculated at checkout</span>
                            </div>
                        </div>

                        <div className="border-t pt-4 flex justify-between font-bold text-lg">
                            <span>Total</span>
                            <span>${cartTotal.toFixed(2)}</span>
                        </div>

                        <button
                            onClick={() => navigate('/checkout')}
                            className="w-full bg-accent text-primary py-3 rounded font-bold hover:bg-yellow-500 transition-colours flex justify-center items-center gap-2"
                        >
                            Checkout
                            <ArrowRight size={18} />
                        </button>

                        <button
                            onClick={clearCart}
                            className="w-full text-xs text-gray-400 hover:text-red-500"
                        >
                            Clear Cart
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
