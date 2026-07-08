import { Link } from 'react-router-dom'
import { ArrowRight, Star } from 'lucide-react'

export default function LandingPage() {
    return (
        <div className="space-y-16">
            {/* Hero Section */}
            <section className="relative h-[500px] flex items-center justify-center bg-primary text-secondary overflow-hidden rounded-2xl">
                <div className="absolute inset-0 opacity-40 mix-blend-overlay">
                    <img
                        src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=2070&auto=format&fit=crop"
                        alt="Jewellery Background"
                        className="w-full h-full object-cover"
                    />
                </div>

                <div className="relative z-10 text-center max-w-2xl px-4 animate-fade-in">
                    <h1 className="text-5xl md:text-7xl font-serif mb-6 text-accent">Timeless Elegance</h1>
                    <p className="text-xl md:text-2xl mb-8 font-light text-gray-300">
                        Discover our exclusive collection of handcrafted jewellery.
                    </p>
                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 bg-accent text-primary px-8 py-3 rounded-full font-bold text-lg hover:bg-white hover:scale-105 transition-all mb-8"
                    >
                        Shop Collection
                        <ArrowRight size={20} />
                    </Link>
                </div>

                {/* Animated Mouse Scroll Icon - Positioned at bottom */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 animate-mouse cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
                    onClick={() => window.scrollTo({ top: 600, behavior: 'smooth' })}>
                    <div className="w-6 h-10 border-2 border-accent rounded-full relative">
                        <div className="w-1 h-2 bg-accent rounded-full absolute top-2 left-1/2 -translate-x-1/2" />
                    </div>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-accent">Scroll</span>
                </div>
            </section>

            {/* Categories / Featured */}
            <section className="container mx-auto">
                <h2 className="text-3xl font-serif text-center mb-10 text-primary">Our Collections</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                        {
                            name: 'Rings',
                            img: 'https://www.freepnglogos.com/uploads/wedding-ring-png/wedding-ring-ring-png-transparent-images-png-only-17.png'
                        },
                        {
                            name: 'Necklaces',
                            img: 'https://www.freeiconspng.com/uploads/gold-jewellery-background-images-7.png'
                        },
                        {
                            name: 'Earrings',
                            img: 'https://i.pinimg.com/originals/38/a7/cf/38a7cfdeddccf44fd5b68c70d807b354.jpg'
                        }
                    ].map((cat) => (
                        <Link
                            key={cat.name}
                            to={`/shop?category=${cat.name}`}
                            className="group relative h-64 rounded-lg overflow-hidden cursor-pointer shadow-lg block bg-white"
                        >
                            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors z-10" />
                            <img
                                src={cat.img}
                                alt={cat.name}
                                className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                                onError={(e) => {
                                    e.target.src = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=2070&auto=format&fit=crop'
                                }}
                            />
                            <div className="absolute inset-0 z-20 flex items-center justify-center">
                                <h3 className="text-3xl font-serif text-white border-2 border-white/50 px-6 py-2 bg-black/20 backdrop-blur-sm">
                                    {cat.name}
                                </h3>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Trust Indicators */}
            <section className="bg-white py-12 rounded-xl text-center grid grid-cols-1 md:grid-cols-3 gap-8 shadow-sm">
                <div className="space-y-2">
                    <Star className="w-10 h-10 mx-auto text-accent" />
                    <h4 className="font-serif text-xl">Premium Quality</h4>
                    <p className="text-gray-500 text-sm">Certified genuine materials.</p>
                </div>
                <div className="space-y-2">
                    <Star className="w-10 h-10 mx-auto text-accent" />
                    <h4 className="font-serif text-xl">Lifetime Warranty</h4>
                    <p className="text-gray-500 text-sm">We stand by our craftsmanship.</p>
                </div>
                <div className="space-y-2">
                    <Star className="w-10 h-10 mx-auto text-accent" />
                    <h4 className="font-serif text-xl">Secure Shipping</h4>
                    <p className="text-gray-500 text-sm">Insured delivery worldwide.</p>
                </div>
            </section>
        </div>
    )
}
