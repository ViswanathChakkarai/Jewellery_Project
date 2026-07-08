import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../context/CartContext'
import { ShoppingBag, ChevronRight, ChevronLeft, X, CheckCircle, Minus, Plus } from 'lucide-react'
import { useSearchParams, Link } from 'react-router-dom'

export default function ShopPage() {
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [totalCount, setTotalCount] = useState(0)
    const [currentPage, setCurrentPage] = useState(1)
    const [showModal, setShowModal] = useState(false)
    const [addedProduct, setAddedProduct] = useState(null)
    const [similarProducts, setSimilarProducts] = useState([])
    const [scrollPosition, setScrollPosition] = useState(0)
    const carouselRef = useRef(null)
    const { addToCart, cartItems, updateQuantity, removeFromCart } = useCart()
    const [searchParams, setSearchParams] = useSearchParams()
    const currentCategory = searchParams.get('category')

    const ITEMS_PER_PAGE = 24

    useEffect(() => {
        setCurrentPage(1) // Reset to page 1 when category changes
        fetchProducts(1)
    }, [currentCategory])

    useEffect(() => {
        fetchProducts(currentPage)
    }, [currentPage])

    const fetchProducts = async (page) => {
        setLoading(true)
        try {
            const from = (page - 1) * ITEMS_PER_PAGE
            const to = from + ITEMS_PER_PAGE - 1

            let query = supabase.from('products').select('*', { count: 'exact' })

            if (currentCategory) {
                query = query.eq('category', currentCategory)
            }

            query = query.range(from, to)

            const { data, error, count } = await query
            if (error) throw error
            setProducts(data || [])
            setTotalCount(count || 0)
        } catch (error) {
            console.error('Error fetching products:', error)
        } finally {
            setLoading(false)
        }
    }

    const fetchSimilarProducts = async (product) => {
        try {
            // Fetch 12 random products from all categories (excluding the added product)
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .neq('id', product.id)
                .gt('stock', 0)
                .limit(50) // Get more to randomize from

            if (error) throw error

            // Shuffle and take 12 random products
            const shuffled = (data || []).sort(() => Math.random() - 0.5)
            setSimilarProducts(shuffled.slice(0, 12))
            setScrollPosition(0) // Reset scroll position
        } catch (error) {
            console.error('Error fetching similar products:', error)
            setSimilarProducts([])
        }
    }

    const handleAddToCart = async (product) => {
        addToCart(product)
        setAddedProduct(product)
        await fetchSimilarProducts(product)
        setShowModal(true)
    }

    const categories = ['All', 'Rings', 'Necklaces', 'Earrings', 'Bangles']
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE)

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage)
            window.scrollTo({ top: 0, behavior: 'smooth' })
        }
    }

    const getPageNumbers = () => {
        const pages = []
        const maxVisible = 5

        if (totalPages <= maxVisible) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i)
            }
        } else {
            if (currentPage <= 3) {
                for (let i = 1; i <= 4; i++) pages.push(i)
                pages.push('...')
                pages.push(totalPages)
            } else if (currentPage >= totalPages - 2) {
                pages.push(1)
                pages.push('...')
                for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i)
            } else {
                pages.push(1)
                pages.push('...')
                pages.push(currentPage - 1)
                pages.push(currentPage)
                pages.push(currentPage + 1)
                pages.push('...')
                pages.push(totalPages)
            }
        }
        return pages
    }

    return (
        <div className="space-y-8">
            <div className="text-center space-y-4">
                <h1 className="text-4xl font-serif text-primary">Our Collection</h1>
                <div className="flex flex-wrap justify-center gap-4 text-sm">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => {
                                if (cat === 'All') {
                                    searchParams.delete('category')
                                } else {
                                    searchParams.set('category', cat)
                                }
                                setSearchParams(searchParams)
                            }}
                            className={`px-4 py-1.5 rounded-full border transition-all ${(cat === 'All' && !currentCategory) || currentCategory === cat
                                ? 'bg-primary text-secondary border-primary shadow-md'
                                : 'border-gray-200 text-gray-500 hover:border-primary hover:text-primary'
                                }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
                {!loading && totalCount > 0 && (
                    <p className="text-sm text-gray-500">
                        Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} products
                    </p>
                )}
            </div>

            {loading ? (
                <div className="text-center py-20 bg-white/50 rounded-xl">
                    <div className="animate-pulse flex flex-col items-center gap-4">
                        <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                        <div className="h-4 w-32 bg-gray-200 rounded"></div>
                    </div>
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-dashed border-gray-300">
                    <div className="max-w-xs mx-auto space-y-4">
                        <ShoppingBag size={48} className="mx-auto text-gray-300" />
                        <h3 className="text-xl font-serif text-primary">No {currentCategory} Available</h3>
                        <p className="text-gray-500">We are re-stocking it soon! Please check back later or explore our other collections.</p>
                        <button
                            onClick={() => setSearchParams({})}
                            className="text-accent hover:underline flex items-center gap-1 mx-auto"
                        >
                            View All Products <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
                        {products.map((product) => (
                            <div key={product.id} className="bg-white rounded-lg shadow-sm hover:shadow-xl transition-all duration-300 group overflow-hidden flex flex-col">
                                <div className="h-64 overflow-hidden bg-gray-100 relative group-hover:opacity-90 transition-opacity cursor-pointer">
                                    <Link to={`/shop/${product.id}`}>
                                        <img
                                            src={product.images?.[0] || 'https://via.placeholder.com/300'}
                                            alt={product.name}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        />
                                    </Link>
                                    {(product.stock < 1) && (
                                        <div className="absolute inset-0 bg-white/60 flex items-center justify-center font-bold text-red-500 uppercase tracking-widest text-sm pointer-events-none">
                                            Out of Stock
                                        </div>
                                    )}
                                    {(product.stock > 0 && product.stock < 6) && (
                                        <div className="absolute bottom-2 left-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded shadow-lg pointer-events-none">
                                            Only {product.stock} left in stock!
                                        </div>
                                    )}
                                </div>

                                <div className="p-4 space-y-2 flex-grow flex flex-col">
                                    <div className="flex justify-between items-start gap-2">
                                        <Link to={`/shop/${product.id}`} className="flex-grow">
                                            <h3 className="font-medium text-lg text-primary line-clamp-1 hover:text-accent transition-colors">{product.name}</h3>
                                        </Link>
                                        <div className="flex items-center gap-2">
                                            {product.offer_price ? (
                                                <>
                                                    <span className="font-serif text-accent text-lg font-bold">
                                                        ${product.offer_price}
                                                    </span>
                                                    <span className="text-gray-400 line-through text-sm">
                                                        ${product.price}
                                                    </span>
                                                    <span className="bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded font-bold">
                                                        {Math.round((1 - product.offer_price / product.price) * 100)}% OFF
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="font-serif text-accent text-lg">${product.price}</span>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-500 line-clamp-2 flex-grow">{product.description}</p>
                                    <div className="text-xs text-primary/60 font-medium uppercase tracking-wider">{product.category}</div>


                                    {cartItems.find(item => item.id === product.id) ? (
                                        <div className="w-full mt-4 flex items-center justify-between border border-primary rounded-full overflow-hidden bg-white">
                                            <button
                                                onClick={() => {
                                                    const item = cartItems.find(i => i.id === product.id)
                                                    if (item.quantity > 1) {
                                                        updateQuantity(product.id, item.quantity - 1)
                                                    } else {
                                                        removeFromCart(product.id)
                                                    }
                                                }}
                                                className="p-2 px-4 hover:bg-gray-100 transition-colors text-primary"
                                            >
                                                <Minus size={16} />
                                            </button>
                                            <span className="font-bold text-primary">
                                                {cartItems.find(i => i.id === product.id).quantity}
                                            </span>
                                            <button
                                                onClick={() => {
                                                    const item = cartItems.find(i => i.id === product.id)
                                                    updateQuantity(product.id, item.quantity + 1)
                                                }}
                                                disabled={product.stock <= cartItems.find(i => i.id === product.id).quantity}
                                                className="p-2 px-4 hover:bg-gray-100 transition-colors text-primary disabled:opacity-30"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => handleAddToCart(product)}
                                            disabled={product.stock < 1}
                                            className="w-full mt-4 bg-primary text-secondary py-2 rounded flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors disabled:opacity-50"
                                        >
                                            <ShoppingBag size={18} />
                                            Add to Cart
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="flex justify-center items-center gap-2 mt-12 pb-8">
                            <button
                                onClick={() => handlePageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={20} />
                            </button>

                            <div className="flex gap-2">
                                {getPageNumbers().map((page, index) => (
                                    page === '...' ? (
                                        <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-400">
                                            ...
                                        </span>
                                    ) : (
                                        <button
                                            key={page}
                                            onClick={() => handlePageChange(page)}
                                            className={`px-4 py-2 rounded-lg border transition-all ${currentPage === page
                                                ? 'bg-primary text-secondary border-primary font-bold'
                                                : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    )
                                ))}
                            </div>

                            <button
                                onClick={() => handlePageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className="p-2 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                aria-label="Next page"
                            >
                                <ChevronRight size={20} />
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* Add to Cart Modal */}
            {showModal && addedProduct && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
                        onClick={() => setShowModal(false)}
                    />

                    {/* Modal */}
                    <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
                        {/* Close Button (Outside - Extreme Right) */}
                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute -top-14 right-6 p-2.5 bg-white/20 hover:bg-white/40 text-white rounded-full transition-colors backdrop-blur-md shadow-lg border border-white/20"
                            aria-label="Close modal"
                        >
                            <X size={30} />
                        </button>

                        <div className="bg-white rounded-t-2xl shadow-2xl max-h-[80vh] overflow-y-auto w-full">
                            <div className="p-6 space-y-6">
                                {/* Success Message */}
                                <div className="flex items-center gap-3 pb-4 border-b">
                                    <div className="bg-green-100 p-2 rounded-full">
                                        <CheckCircle className="text-green-600" size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-green-600">Added to cart</h3>
                                        <p className="text-sm text-gray-600">Item successfully added to your cart</p>
                                    </div>
                                </div>

                                {/* Added Product */}
                                <div className="flex gap-4 items-center pb-6 border-b">
                                    <img
                                        src={addedProduct.images?.[0] || 'https://via.placeholder.com/100'}
                                        alt={addedProduct.name}
                                        className="w-20 h-20 object-cover rounded-lg border"
                                    />
                                    <div className="flex-1">
                                        <h4 className="font-medium text-gray-900 line-clamp-2">{addedProduct.name}</h4>
                                        <p className="text-sm text-gray-500 mt-1">{addedProduct.category}</p>
                                        <p className="font-serif text-accent font-bold mt-1">
                                            ${addedProduct.offer_price || addedProduct.price}
                                        </p>
                                    </div>
                                </div>

                                {/* Similar Products Carousel */}
                                {similarProducts.length > 0 && (
                                    <div>
                                        <h4 className="font-serif text-xl mb-4 text-primary">
                                            You may also like
                                        </h4>
                                        <div className="relative">
                                            {/* Left Arrow */}
                                            {scrollPosition > 0 && (
                                                <button
                                                    onClick={() => {
                                                        const container = carouselRef.current
                                                        const scrollAmount = container.offsetWidth * 0.8
                                                        container.scrollBy({ left: -scrollAmount, behavior: 'smooth' })
                                                    }}
                                                    className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2 transition-all border border-gray-100"
                                                    aria-label="Scroll left"
                                                >
                                                    <ChevronLeft size={24} />
                                                </button>
                                            )}

                                            {/* Carousel Container */}
                                            <div
                                                ref={carouselRef}
                                                id="product-carousel"
                                                className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth"
                                                onScroll={(e) => setScrollPosition(e.target.scrollLeft)}
                                                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                                            >
                                                {similarProducts.map((product) => (
                                                    <div key={product.id} className="flex-none w-[calc((100%-5rem)/5.5)] bg-white border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
                                                        <div className="relative h-40 bg-gray-100">
                                                            <img
                                                                src={product.images?.[0] || 'https://via.placeholder.com/150'}
                                                                alt={product.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                            {product.offer_price && (
                                                                <span className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded font-bold">
                                                                    {Math.round((1 - product.offer_price / product.price) * 100)}% off
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="p-3 space-y-2">
                                                            <h5 className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">{product.name}</h5>
                                                            <p className="text-xs text-gray-500">{product.category}</p>
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold text-accent">
                                                                    ${product.offer_price || product.price}
                                                                </span>
                                                                {product.offer_price && (
                                                                    <span className="text-xs text-gray-400 line-through">
                                                                        ${product.price}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <button
                                                                onClick={() => {
                                                                    handleAddToCart(product)
                                                                }}
                                                                className="w-full bg-accent text-primary py-2 rounded text-sm font-bold hover:bg-yellow-500 transition-colors"
                                                            >
                                                                Add to cart
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Right Arrow */}
                                            {similarProducts.length > 5 && scrollPosition < (carouselRef.current?.scrollWidth - carouselRef.current?.offsetWidth - 10 || 1) && (
                                                <button
                                                    onClick={() => {
                                                        const container = carouselRef.current
                                                        const scrollAmount = container.offsetWidth * 0.8
                                                        container.scrollBy({ left: scrollAmount, behavior: 'smooth' })
                                                    }}
                                                    className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 bg-white/90 hover:bg-white shadow-lg rounded-full p-2 transition-all border border-gray-100"
                                                    aria-label="Scroll right"
                                                >
                                                    <ChevronRight size={24} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="flex gap-3 pt-4">
                                    <Link
                                        to="/cart"
                                        className="flex-1 bg-primary text-secondary py-3 rounded-lg font-bold text-center hover:bg-zinc-800 transition-colors"
                                        onClick={() => setShowModal(false)}
                                    >
                                        Go to Cart
                                    </Link>
                                    <button
                                        onClick={() => setShowModal(false)}
                                        className="flex-1 border-2 border-primary text-primary py-3 rounded-lg font-bold hover:bg-gray-50 transition-colors"
                                    >
                                        Continue Shopping
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}
