import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import AdminDashboard from './pages/admin/Dashboard'
import ProductForm from './pages/admin/ProductForm'
import LandingPage from './pages/customer/LandingPage'
import ShopPage from './pages/customer/ShopPage'
import Cart from './pages/customer/Cart'
import Checkout from './pages/customer/Checkout'
import Orders from './pages/customer/Orders'
import ProductDetails from './pages/customer/ProductDetails'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ProtectionWrapper } from './components/ProtectionWrapper'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen bg-secondary text-primary font-sans">
            <Navbar />
            <main className="container mx-auto p-4 py-8">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/shop/:id" element={<ProductDetails />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<ProtectionWrapper><Checkout /></ProtectionWrapper>} />
                <Route path="/orders" element={<ProtectionWrapper><Orders /></ProtectionWrapper>} />
                <Route path="/login" element={<Login />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectionWrapper requireAdmin>
                      <AdminDashboard />
                    </ProtectionWrapper>
                  }
                />
                <Route
                  path="/admin/products/new"
                  element={
                    <ProtectionWrapper requireAdmin>
                      <ProductForm />
                    </ProtectionWrapper>
                  }
                />
                <Route
                  path="/admin/products/edit/:id"
                  element={
                    <ProtectionWrapper requireAdmin>
                      <ProductForm />
                    </ProtectionWrapper>
                  }
                />
              </Routes>
            </main>
          </div>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
