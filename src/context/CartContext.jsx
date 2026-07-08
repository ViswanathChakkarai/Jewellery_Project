import { createContext, useContext, useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const CartContext = createContext({})

export const useCart = () => useContext(CartContext)

export const CartProvider = ({ children }) => {
    const { user, isAdmin } = useAuth()
    const [cartItems, setCartItems] = useState(() => {
        try {
            const localData = localStorage.getItem('cart')
            console.log('CartProvider: Initializing from localStorage:', localData ? 'Found' : 'Empty')
            return localData ? JSON.parse(localData) : []
        } catch (e) {
            console.error('CartProvider: Error reading localStorage:', e)
            return []
        }
    })

    // Sync state to localStorage whenever it changes
    useEffect(() => {
        console.log('CartProvider: Saving to localStorage:', cartItems.length, 'items')
        localStorage.setItem('cart', JSON.stringify(cartItems))
    }, [cartItems])

    // Handle Auth Changes (Login/Logout)
    useEffect(() => {
        console.log('CartProvider: Auth change detected. User:', user?.id || 'Guest', 'IsAdmin:', isAdmin)

        if (user && !isAdmin) {
            // User logged in: Sync with server and merge
            syncWithServer()
        } else if (!user) {
            // User logged out: CLEAR everything for privacy
            console.log('CartProvider: User logged out. Clearing local cart for privacy.')
            setCartItems([])
            localStorage.removeItem('cart')
        }

        if (isAdmin) {
            console.log('CartProvider: Admin detected. Clearing cart state.')
            setCartItems([])
            localStorage.removeItem('cart')
        }
    }, [user, isAdmin])

    const syncWithServer = async () => {
        if (!user || isAdmin) return

        try {
            console.log('CartProvider: Syncing with server...')

            // 1. Fetch current server cart
            const { data: serverItems, error: fetchError } = await supabase
                .from('cart_items')
                .select('product_id, quantity, products(*)')
                .eq('user_id', user.id)

            if (fetchError && fetchError.code !== '42P01') throw fetchError
            if (fetchError?.code === '42P01') {
                console.warn('CartProvider: cart_items table missing.')
                return
            }

            console.log('CartProvider: Server items found:', serverItems?.length || 0)

            // 2. Merge logic
            const currentLocal = [...cartItems]
            const merged = [...currentLocal]

            serverItems?.forEach(sItem => {
                const localIdx = merged.findIndex(lItem => lItem.id === sItem.product_id)
                if (localIdx === -1 && sItem.products) {
                    // Only on server, add to local
                    merged.push({ ...sItem.products, quantity: sItem.quantity })
                }
                // If on both, we currently keep the local one as it represents the most recent active session
            })

            console.log('CartProvider: Final merged items count:', merged.length)
            setCartItems(merged)

            // 3. Update server with the merged state
            for (const item of merged) {
                await supabase.from('cart_items').upsert({
                    user_id: user.id,
                    product_id: item.id,
                    quantity: item.quantity
                }, { onConflict: 'user_id, product_id' })
            }
        } catch (error) {
            console.error('CartProvider: Sync error:', error)
        }
    }

    const addToCart = async (product) => {
        console.log('CartProvider: Adding to cart:', product.name)
        const updated = [...cartItems]
        const existing = updated.find(i => i.id === product.id)

        // Check stock availability
        const currentQuantity = existing ? existing.quantity : 0
        if (currentQuantity >= product.stock) {
            console.warn('CartProvider: Cannot add more items. Stock limit reached.')
            alert(`Sorry, only ${product.stock} items available in stock.`)
            return
        }

        if (existing) {
            existing.quantity += 1
        } else {
            updated.push({ ...product, quantity: 1 })
        }

        setCartItems(updated)

        if (user && !isAdmin) {
            await supabase.from('cart_items').upsert({
                user_id: user.id,
                product_id: product.id,
                quantity: existing ? existing.quantity : 1
            }, { onConflict: 'user_id, product_id' })
        }
    }

    const removeFromCart = async (productId) => {
        console.log('CartProvider: Removing from cart:', productId)
        setCartItems(prev => prev.filter(i => i.id !== productId))
        if (user && !isAdmin) {
            await supabase.from('cart_items').delete().eq('user_id', user.id).eq('product_id', productId)
        }
    }

    const updateQuantity = async (productId, quantity) => {
        console.log('CartProvider: Updating quantity:', productId, quantity)
        if (quantity < 1) return removeFromCart(productId)

        // Check stock availability
        const item = cartItems.find(i => i.id === productId)
        if (item && quantity > item.stock) {
            console.warn('CartProvider: Cannot update quantity. Stock limit reached.')
            alert(`Sorry, only ${item.stock} items available in stock.`)
            return
        }

        setCartItems(prev => prev.map(i => i.id === productId ? { ...i, quantity } : i))

        if (user && !isAdmin) {
            await supabase.from('cart_items').update({ quantity }).eq('user_id', user.id).eq('product_id', productId)
        }
    }

    const clearCart = async () => {
        console.log('CartProvider: Clearing cart')
        setCartItems([])
        localStorage.removeItem('cart')
        if (user && !isAdmin) {
            await supabase.from('cart_items').delete().eq('user_id', user.id)
        }
    }

    const cartTotal = cartItems.reduce((sum, item) => {
        const activePrice = item.offer_price || item.price
        return sum + (activePrice * item.quantity)
    }, 0)
    const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0)

    return (
        <CartContext.Provider value={{
            cartItems,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            cartTotal,
            cartCount
        }}>
            {children}
        </CartContext.Provider>
    )
}
