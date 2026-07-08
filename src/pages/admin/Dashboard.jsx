import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { Plus, Edit, Trash2, ShoppingBag, Package } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import AdminOrders from './AdminOrders'

export default function AdminDashboard() {
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('products')
    const navigate = useNavigate()

    useEffect(() => {
        fetchProducts()
    }, [])

    const fetchProducts = async () => {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            setProducts(data || [])
        } catch (error) {
            console.error('Error fetching products:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return

        try {
            const response = await supabase
                .from('products')
                .delete()
                .eq('id', id)
                .select()

            if (response.error) throw response.error

            if (!response.data || response.data.length === 0) {
                throw new Error('No product was deleted. This usually means you don\'t have permission (RLS Policy).')
            }

            setProducts(products.filter(p => p.id !== id))
        } catch (error) {
            console.error('Error deleting product:', error)
            alert('Error deleting product: ' + error.message)
        }
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h1 className="text-3xl font-serif text-primary">Admin Dashboard</h1>
                <div className="flex items-center gap-4">
                    <div className="bg-gray-100 p-1 rounded-lg flex items-center">
                        <button
                            onClick={() => setActiveTab('products')}
                            className={`px-4 py-2 rounded-md text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'products' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-primary'}`}
                        >
                            <ShoppingBag size={18} />
                            Products
                        </button>
                        <button
                            onClick={() => setActiveTab('orders')}
                            className={`px-4 py-2 rounded-md text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'orders' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-primary'}`}
                        >
                            <Package size={18} />
                            Orders
                        </button>
                    </div>
                    <button
                        onClick={() => navigate('/admin/products/new')}
                        className="bg-accent text-primary px-4 py-2 rounded font-semibold hover:bg-white border border-accent transition-colors flex items-center gap-2 shadow-sm"
                    >
                        <Plus size={20} />
                        Add Product
                    </button>
                </div>
            </div>

            {activeTab === 'products' ? (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600">Product Name</th>
                                <th className="p-4 font-semibold text-gray-600">Price</th>
                                <th className="p-4 font-semibold text-gray-600">Stock</th>
                                <th className="p-4 font-semibold text-gray-600">Category</th>
                                <th className="p-4 font-semibold text-gray-600 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-500 animate-pulse">Loading products...</td>
                                </tr>
                            ) : products.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-500">No products found.</td>
                                </tr>
                            ) : (
                                products.map((product) => (
                                    <tr key={product.id} className="hover:bg-gray-50">
                                        <td className="p-4">
                                            <div className="font-medium text-primary">{product.name}</div>
                                        </td>
                                        <td className="p-4">
                                            {product.offer_price ? (
                                                <div className="flex flex-col">
                                                    <span className="text-accent font-bold">${product.offer_price}</span>
                                                    <span className="text-gray-400 line-through text-xs">${product.price}</span>
                                                </div>
                                            ) : (
                                                <span className="font-bold text-primary">${product.price}</span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${product.stock < 5 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                                {product.stock} in stock
                                            </span>
                                        </td>
                                        <td className="p-4 text-gray-500 text-sm">{product.category}</td>
                                        <td className="p-4">
                                            <div className="flex justify-end gap-3">
                                                <button
                                                    onClick={() => navigate(`/admin/products/edit/${product.id}`)}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                                                    title="Edit Product"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(product.id, product.name)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                                    title="Delete Product"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
                <AdminOrders />
            )}
        </div>
    )
}
