import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'

export default function ProductForm() {
    const navigate = useNavigate()
    const { id } = useParams()
    const isEditing = !!id
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(isEditing)
    const [error, setError] = useState(null)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        offer_price: '',
        stock: '',
        category: 'Rings',
        images: ['', '', '', '', '']
    })

    useEffect(() => {
        if (id) {
            fetchProduct()
        }
    }, [id])

    const withTimeout = (promise, ms = 15000) => {
        return Promise.race([
            promise,
            new Promise((_, reject) => setTimeout(() => reject(new Error(`Request timed out after ${ms / 1000} seconds`)), ms))
        ])
    }

    const fetchProduct = async () => {
        setFetching(true)
        console.log('Fetching product details for ID:', id)
        try {
            const { data, error } = await withTimeout(
                supabase
                    .from('products')
                    .select('*')
                    .eq('id', id)
                    .single()
            )

            if (error) {
                console.error('Supabase fetch error:', error)
                throw error
            }

            if (data) {
                console.log('Product data received:', data)
                setFormData({
                    name: data.name || '',
                    description: data.description || '',
                    price: data.price?.toString() || '',
                    offer_price: data.offer_price?.toString() || '',
                    stock: data.stock?.toString() || '',
                    category: data.category || '',
                    images: data.images && data.images.length === 5
                        ? data.images
                        : (data.images || []).concat(Array(5).fill('')).slice(0, 5)
                })
            } else {
                console.warn('No product data found for ID:', id)
                throw new Error('Product not found')
            }
        } catch (error) {
            console.error('Fetch error details:', error)
            alert('Error fetching product: ' + (error.message || 'Check your connection'))
            navigate('/admin')
        } finally {
            setFetching(false)
        }
    }

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleImageChange = (index, value) => {
        const newImages = [...formData.images]
        newImages[index] = value
        setFormData({ ...formData, images: newImages })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        console.log('--- Start Saving Product ---', { isEditing, id })

        try {
            // Validate basic data
            const price = parseFloat(formData.price)
            const offerPrice = formData.offer_price ? parseFloat(formData.offer_price) : null
            const stock = parseInt(formData.stock)

            if (isNaN(price)) throw new Error('Invalid price value')
            if (isNaN(stock)) throw new Error('Invalid stock value')

            const imageList = formData.images
                .map(img => typeof img === 'string' ? img.trim() : '')
                .filter(img => img !== '')

            if (imageList.length === 0) {
                throw new Error('At least one image URL is required')
            }

            const productData = {
                name: formData.name,
                description: formData.description,
                price: price,
                offer_price: offerPrice,
                stock: stock,
                category: formData.category,
                images: imageList
            }

            // --- DEEP DIAGNOSTIC LOGGING ---
            console.log('--- Deep Diagnostic: Checking State ---')
            console.log('Supabase JS Version:', supabase.version || 'UNKNOWN')
            console.log('Supabase Params:', { url: supabase.supabaseUrl, hasKey: !!supabase.supabaseKey })

            try {
                console.log('Testing DIRECT FETCH to rest endpoint (5s timeout)...')
                const fetchTest = await withTimeout(fetch(`${supabase.supabaseUrl}/rest/v1/products?select=id&limit=1`, {
                    headers: { 'apikey': supabase.supabaseKey, 'Authorization': `Bearer ${supabase.supabaseKey}` }
                }), 5000)
                console.log('DIRECT FETCH status:', fetchTest.status)
                const text = await fetchTest.text()
                console.log('DIRECT FETCH body length:', text.length)
            } catch (e) {
                console.error('DIRECT FETCH failed/timed out:', e.message)
            }

            try {
                console.log('Testing CLIENT SELECT (5s timeout)...')
                const selectTest = await withTimeout(supabase.from('products').select('id').limit(1), 5000)
                console.log('CLIENT SELECT success:', { status: selectTest.status, hasData: !!selectTest.data })
            } catch (e) {
                console.error('CLIENT SELECT failed/timed out:', e.message)
            }
            // --------------------------

            let response
            if (isEditing) {
                console.log('Preparing UPDATE builder...')
                const builder = supabase.from('products').update(productData).eq('id', id).select()
                console.log('Executing UPDATE (20s timeout)...')
                response = await withTimeout(builder, 20000)
            } else {
                console.log('Preparing INSERT builder...')
                const builder = supabase.from('products').insert([productData]).select()
                console.log('Executing INSERT (20s timeout)...')
                response = await withTimeout(builder, 20000)
            }

            console.log('Supabase Response Received:', response)
            const { data, error, status, statusText } = response || {}

            if (error) {
                console.error('Supabase error object:', error)
                throw new Error(`${error.message || 'Unknown DB error'} (${error.code || 'no code'})`)
            }

            if (status >= 200 && status < 300) {
                console.log('Success status detected:', status)
            } else {
                console.warn('Unexpected status:', status, statusText)
            }

            alert(`Product ${isEditing ? 'updated' : 'saved'} successfully!`)
            navigate('/admin')
        } catch (err) {
            console.error('--- CRITICAL SAVE ERROR ---', err)
            const errorMsg = err.message || 'An unexpected error occurred'
            setError(errorMsg)
            alert(`Error saving product: ${errorMsg}`)
        } finally {
            console.log('--- Finally: Resetting Loading ---')
            setLoading(false)
        }
    }

    return (
        <div className="max-w-2xl mx-auto">
            <button
                onClick={() => navigate('/admin')}
                className="flex items-center gap-2 text-gray-500 hover:text-primary mb-6"
            >
                <ArrowLeft size={20} />
                Back to Dashboard
            </button>

            <h1 className="text-3xl font-serif text-primary mb-8">
                {isEditing ? 'Edit Product' : 'Add New Product'}
            </h1>

            {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded shadow-sm">
                    <div className="flex items-center gap-3 text-red-700">
                        <span className="text-xl">⚠️</span>
                        <span>{error}</span>
                    </div>
                </div>
            )}

            {fetching ? (
                <div className="bg-white p-8 rounded-lg shadow text-center text-gray-500">
                    Loading product details...
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow space-y-6">
                    <div>
                        <label className="block text-sm font-medium mb-1">Product Name</label>
                        <input
                            type="text"
                            name="name"
                            required
                            className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none"
                            value={formData.name}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium mb-1">Price ($)</label>
                            <input
                                type="number"
                                name="price"
                                step="0.01"
                                required
                                className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none"
                                value={formData.price}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Offer Price ($)</label>
                            <input
                                type="number"
                                name="offer_price"
                                step="0.01"
                                placeholder="Optional"
                                className="w-full px-4 py-2 border border-accent/20 rounded focus:ring-2 focus:ring-accent outline-none bg-accent/5"
                                value={formData.offer_price}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium mb-1">Stock</label>
                            <input
                                type="number"
                                name="stock"
                                required
                                className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none"
                                value={formData.stock}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Category</label>
                            <select
                                name="category"
                                required
                                className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none bg-white"
                                value={formData.category}
                                onChange={handleChange}
                            >
                                <option value="">Select Category</option>
                                <option value="Rings">Rings</option>
                                <option value="Necklaces">Necklaces</option>
                                <option value="Earrings">Earrings</option>
                                <option value="Bangles">Bangles</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1">Description</label>
                        <textarea
                            name="description"
                            rows="4"
                            required
                            className="w-full px-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none"
                            value={formData.description}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="space-y-4">
                        <label className="block text-sm font-medium mb-1">Product Images (Up to 5)</label>
                        {formData.images.map((url, index) => (
                            <div key={index} className="flex gap-2">
                                <span className="bg-gray-100 px-3 py-2 rounded border text-gray-500 text-sm flex items-center">{index + 1}</span>
                                <input
                                    type="url"
                                    placeholder={`Image URL ${index + 1}`}
                                    className="flex-1 px-4 py-2 border rounded focus:ring-2 focus:ring-accent outline-none"
                                    value={url}
                                    onChange={(e) => handleImageChange(index, e.target.value)}
                                />
                            </div>
                        ))}
                        <p className="text-xs text-gray-400">Provide at least one image URL. Exactly 5 are recommended for the best carousel experience.</p>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary text-secondary py-3 rounded font-semibold hover:bg-black transition-colors flex justify-center items-center gap-2"
                    >
                        <Save size={20} />
                        {loading ? 'Saving...' : (isEditing ? 'Update Product' : 'Save Product')}
                    </button>
                </form>
            )}
        </div>
    )
}
