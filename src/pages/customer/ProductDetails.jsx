import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../context/CartContext'
import { ShoppingBag, ChevronLeft, Minus, Plus, Loader, Share2, Heart } from 'lucide-react'

export default function ProductDetails() {
    const { id } = useParams()
    const navigate = useNavigate()
    const { addToCart } = useCart()
    const [product, setProduct] = useState(null)
    const [recommendations, setRecommendations] = useState([])
    const [loading, setLoading] = useState(true)
    const [currentImageIndex, setCurrentImageIndex] = useState(0)
    const [quantity, setQuantity] = useState(1)
    const [error, setError] = useState(null)
    const scrollContainerRef = useRef(null)

    useEffect(() => {
        fetchProductAndRecommendations()
    }, [id])

    const fetchProductAndRecommendations = async () => {
        try {
            setLoading(true)
            // Fetch current product
            const { data: productData, error: productError } = await supabase
                .from('products')
                .select('*')
                .eq('id', id)
                .single()

            if (productError) throw productError

            // Ensure at least 5 images for the UI
            const baseImages = productData.images || []
            const detailedImages = [...baseImages]
            while (detailedImages.length < 5) {
                // If fewer than 5, repeat existing or add placeholders
                detailedImages.push(baseImages[0] || 'https://via.placeholder.com/600')
            }
            productData.displayImages = detailedImages
            setProduct(productData)

            // Fetch recommendations: 4 random products from each category
            const categories = ['Rings', 'Necklaces', 'Earrings', 'Bangles']
            const recPromises = categories.map(cat =>
                supabase
                    .from('products')
                    .select('*')
                    .eq('category', cat)
                    .neq('id', id)
                    .limit(10) // Get more to randomize
            )

            const results = await Promise.all(recPromises)
            const allRecs = results.flatMap(res => {
                const data = res.data || []
                return data.sort(() => Math.random() - 0.5).slice(0, 4)
            })
            setRecommendations(allRecs)

        } catch (err) {
            console.error('Error fetching data:', err)
            setError('Product not found')
        } finally {
            setLoading(false)
        }
    }

    const handleScroll = () => {
        if (scrollContainerRef.current) {
            const { scrollLeft, offsetWidth } = scrollContainerRef.current
            const index = Math.round(scrollLeft / offsetWidth)
            setCurrentImageIndex(index)
        }
    }

    const scrollToImage = (index) => {
        if (scrollContainerRef.current) {
            const container = scrollContainerRef.current
            const scrollWidth = container.offsetWidth
            container.scrollTo({
                left: scrollWidth * index,
                behavior: 'smooth'
            })
            setCurrentImageIndex(index)
        }
    }

    const handleShare = async () => {
        if (!product) return
        const shareData = {
            title: product.name,
            text: `Check out this ${product.name} at Glam GEMS!`,
            url: window.location.href,
        }

        try {
            if (navigator.share) {
                await navigator.share(shareData)
            } else {
                await navigator.clipboard.writeText(window.location.href)
                alert('Link copied to clipboard!')
            }
        } catch (err) {
            console.error('Error sharing:', err)
        }
    }

    const handleAddToCart = () => {
        if (!product) return
        // Add same product multiple times if quantity > 1
        for (let i = 0; i < quantity; i++) {
            addToCart(product)
        }
        // Optional: Show success toast or navigate
    }

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="animate-spin text-primary">
                    <Loader size={40} />
                </div>
            </div>
        )
    }

    if (error || !product) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center">
                <h2 className="text-2xl font-serif text-primary">Product Not Found</h2>
                <p className="text-gray-500">The product you are looking for does not exist or has been removed.</p>
                <Link to="/shop" className="text-accent underline hover:text-yellow-600">
                    Back to Shop
                </Link>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto px-4 pb-20 animate-fade-in text-left">
            {/* Header / Breadcrumb */}
            <div className="flex justify-between items-center py-6 mb-4">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-2 text-primary font-medium hover:opacity-70 transition-opacity"
                >
                    <ChevronLeft size={24} /> Back
                </button>
                <div className="flex gap-4">
                    <button
                        onClick={handleShare}
                        className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                        title="Share product"
                    >
                        <Share2 size={24} className="text-primary" />
                    </button>
                    <button className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors">
                        <Heart size={24} className="text-primary" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-20">
                {/* Images Section (Carousel) */}
                <div className="lg:col-span-7 space-y-6 relative">
                    <div
                        ref={scrollContainerRef}
                        onScroll={handleScroll}
                        className="flex overflow-x-auto scrollbar-hide snap-x snap-mandatory rounded-2xl bg-gray-50 border border-gray-100 shadow-sm"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {product.displayImages.map((img, idx) => (
                            <div key={idx} className="flex-none w-full snap-center h-[500px] md:h-[650px]">
                                <img
                                    src={img}
                                    alt={`${product.name} ${idx + 1}`}
                                    className="w-full h-full object-contain p-4"
                                />
                            </div>
                        ))}
                    </div>

                    {/* Pagination Dots */}
                    <div className="flex justify-center gap-3 py-4">
                        {product.displayImages.map((_, idx) => (
                            <button
                                key={idx}
                                onClick={() => scrollToImage(idx)}
                                className={`h-2.5 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20 ${currentImageIndex === idx
                                    ? 'bg-primary w-6'
                                    : 'bg-gray-300 w-2.5 hover:bg-gray-400'
                                    }`}
                                aria-label={`Go to image ${idx + 1}`}
                            />
                        ))}
                    </div>
                </div>

                {/* Info Section */}
                <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-8 self-start">
                    <div>
                        <div className="text-sm font-bold text-accent uppercase tracking-widest mb-3">
                            {product.category}
                        </div>
                        <h1 className="text-4xl md:text-5xl font-serif text-primary leading-tight mb-4">
                            {product.name}
                        </h1>
                        <div className="flex items-baseline gap-4 mb-6">
                            {product.offer_price ? (
                                <>
                                    <span className="text-4xl font-serif text-primary font-bold">
                                        ${product.offer_price}
                                    </span>
                                    <span className="text-2xl text-gray-400 line-through">
                                        ${product.price}
                                    </span>
                                    <span className="text-red-600 font-bold ml-2">
                                        {Math.round((1 - product.offer_price / product.price) * 100)}% OFF
                                    </span>
                                </>
                            ) : (
                                <span className="text-4xl font-serif text-primary font-bold">
                                    ${product.price}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-100/50">
                        <h3 className="font-bold text-lg mb-2 text-primary">About this item</h3>
                        <p className="text-gray-600 leading-relaxed text-lg">
                            {product.description}
                        </p>
                    </div>

                    <div className="space-y-6">
                        {/* Stock Status */}
                        <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full animate-pulse ${product.stock > 0 ? 'bg-green-500' : 'bg-red-500'
                                }`} />
                            <span className={`font-bold text-lg ${product.stock > 0 ? 'text-green-700' : 'text-red-700'
                                }`}>
                                {product.stock > 0
                                    ? (product.stock - quantity) < 5
                                        ? `Hurry! Only ${Math.max(0, product.stock - quantity)} items left!`
                                        : 'In Stock'
                                    : 'Out of Stock'
                                }
                            </span>
                        </div>

                        {/* Quantity & Add to Cart */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex items-center justify-between border-2 border-primary/10 rounded-xl p-1 bg-gray-50/50">
                                <button
                                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                                    className="p-4 hover:bg-white hover:shadow-sm rounded-lg transition-all disabled:opacity-30"
                                    disabled={product.stock <= 0}
                                >
                                    <Minus size={20} />
                                </button>
                                <span className="w-12 text-center font-bold text-xl">{quantity}</span>
                                <button
                                    onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                                    className="p-4 hover:bg-white hover:shadow-sm rounded-lg transition-all disabled:opacity-30"
                                    disabled={product.stock <= 0 || quantity >= product.stock}
                                >
                                    <Plus size={20} />
                                </button>
                            </div>

                            <button
                                onClick={handleAddToCart}
                                disabled={product.stock <= 0}
                                className="flex-1 bg-primary text-secondary text-xl font-bold rounded-xl py-4 flex items-center justify-center gap-3 hover:bg-zinc-800 transition-all shadow-xl hover:shadow-primary/20 transform active:scale-[0.98] disabled:opacity-50"
                            >
                                <ShoppingBag size={24} />
                                Add to Cart
                            </button>
                        </div>
                    </div>

                    {/* Premium Perks */}
                    <div className="grid grid-cols-2 gap-6 p-6 bg-gray-50 rounded-2xl border border-gray-100">
                        {[
                            { label: 'Authentic Gold', icon: '✨' },
                            { label: 'Certified Quality', icon: '🏆' },
                            { label: 'Free Delivery', icon: '🚚' },
                            { label: 'Secure Checkout', icon: '🔒' }
                        ].map((perk, i) => (
                            <div key={i} className="flex items-center gap-3 text-sm font-medium text-gray-700">
                                <span className="text-xl">{perk.icon}</span>
                                {perk.label}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recommendations Section */}
            {recommendations.length > 0 && (
                <div className="mt-20 pt-20 border-t border-gray-100">
                    <h2 className="text-4xl font-serif text-primary mb-12 text-center">Recommended For You</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
                        {recommendations.map((item) => (
                            <Link
                                key={item.id}
                                to={`/shop/${item.id}`}
                                className="group block space-y-4"
                            >
                                <div className="aspect-square rounded-2xl overflow-hidden bg-gray-50 border border-gray-100 group-hover:shadow-xl transition-all duration-500">
                                    <img
                                        src={item.images?.[0] || 'https://via.placeholder.com/300'}
                                        alt={item.name}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <div className="text-xs font-bold text-accent uppercase tracking-widest">{item.category}</div>
                                    <h3 className="font-medium text-lg text-primary line-clamp-1 group-hover:text-accent transition-colors">
                                        {item.name}
                                    </h3>
                                    <div className="font-serif text-xl font-bold">
                                        ${item.offer_price || item.price}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
