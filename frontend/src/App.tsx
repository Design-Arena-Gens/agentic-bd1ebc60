import { useState, useEffect } from 'react'
import { ShoppingCart, Search, Star, Plus, Minus, Trash2, Package, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/toaster'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
  category: string
  stock: number
  rating: number
  reviews: number
}

interface CartItem {
  product_id: string
  quantity: number
}

interface Cart {
  id: string
  items: CartItem[]
}

interface Order {
  id: string
  items: Array<{
    product_id: string
    product_name: string
    quantity: number
    price: number
  }>
  total: number
  status: string
  created_at: string
  shipping_address: string
  customer_name: string
  customer_email: string
}

function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<Cart | null>(null)
  const [cartProducts, setCartProducts] = useState<Map<string, Product>>(new Map())
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [categories, setCategories] = useState<string[]>(['All'])
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [isOrderConfirmOpen, setIsOrderConfirmOpen] = useState(false)
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const { toast } = useToast()

  const [checkoutForm, setCheckoutForm] = useState({
    name: '',
    email: '',
    address: ''
  })

  useEffect(() => {
    fetchProducts()
    fetchCategories()
    initializeCart()
  }, [])

  useEffect(() => {
    filterProducts()
  }, [products, searchQuery, selectedCategory])

  useEffect(() => {
    if (cart) {
      fetchCartProducts()
    }
  }, [cart])

  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_URL}/api/products`)
      const data = await response.json()
      setProducts(data)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load products',
        variant: 'destructive'
      })
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_URL}/api/categories`)
      const data = await response.json()
      setCategories(['All', ...data.categories])
    } catch (error) {
      console.error('Failed to load categories', error)
    }
  }

  const initializeCart = async () => {
    const savedCartId = localStorage.getItem('cartId')
    
    if (savedCartId) {
      try {
        const response = await fetch(`${API_URL}/api/cart/${savedCartId}`)
        if (response.ok) {
          const data = await response.json()
          setCart(data)
          return
        }
      } catch (error) {
        console.error('Failed to load saved cart', error)
      }
    }

    try {
      const response = await fetch(`${API_URL}/api/cart`, { method: 'POST' })
      const data = await response.json()
      setCart(data)
      localStorage.setItem('cartId', data.id)
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to initialize cart',
        variant: 'destructive'
      })
    }
  }

  const fetchCartProducts = async () => {
    if (!cart) return

    const productMap = new Map<string, Product>()
    for (const item of cart.items) {
      try {
        const response = await fetch(`${API_URL}/api/products/${item.product_id}`)
        const product = await response.json()
        productMap.set(item.product_id, product)
      } catch (error) {
        console.error('Failed to load product', error)
      }
    }
    setCartProducts(productMap)
  }

  const filterProducts = () => {
    let filtered = products

    if (selectedCategory !== 'All') {
      filtered = filtered.filter(p => p.category === selectedCategory)
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(query) || 
        p.description.toLowerCase().includes(query)
      )
    }

    setFilteredProducts(filtered)
  }

  const addToCart = async (productId: string) => {
    if (!cart) return

    try {
      const response = await fetch(`${API_URL}/api/cart/${cart.id}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, quantity: 1 })
      })

      if (response.ok) {
        const updatedCart = await response.json()
        setCart(updatedCart)
        toast({
          title: 'Added to cart',
          description: 'Product added successfully'
        })
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.detail || 'Failed to add to cart',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add to cart',
        variant: 'destructive'
      })
    }
  }

  const updateCartItemQuantity = async (productId: string, quantity: number) => {
    if (!cart) return

    try {
      const response = await fetch(`${API_URL}/api/cart/${cart.id}/items/${productId}?quantity=${quantity}`, {
        method: 'PUT'
      })

      if (response.ok) {
        const updatedCart = await response.json()
        setCart(updatedCart)
      } else {
        const error = await response.json()
        toast({
          title: 'Error',
          description: error.detail || 'Failed to update cart',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update cart',
        variant: 'destructive'
      })
    }
  }

  const removeFromCart = async (productId: string) => {
    if (!cart) return

    try {
      const response = await fetch(`${API_URL}/api/cart/${cart.id}/items/${productId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        const updatedCart = await response.json()
        setCart(updatedCart)
        toast({
          title: 'Removed from cart',
          description: 'Product removed successfully'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to remove from cart',
        variant: 'destructive'
      })
    }
  }

  const calculateCartTotal = () => {
    if (!cart) return 0
    return cart.items.reduce((total, item) => {
      const product = cartProducts.get(item.product_id)
      return total + (product ? product.price * item.quantity : 0)
    }, 0)
  }

  const handleCheckout = async () => {
    if (!cart || cart.items.length === 0) {
      toast({
        title: 'Cart is empty',
        description: 'Add some products before checking out',
        variant: 'destructive'
      })
      return
    }

    if (!checkoutForm.name || !checkoutForm.email || !checkoutForm.address) {
      toast({
        title: 'Missing information',
        description: 'Please fill in all fields',
        variant: 'destructive'
      })
      return
    }

    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cart_id: cart.id,
          customer_name: checkoutForm.name,
          customer_email: checkoutForm.email,
          shipping_address: checkoutForm.address
        })
      })

      if (response.ok) {
        const order = await response.json()
        setCurrentOrder(order)
        setIsCheckoutOpen(false)
        setIsCartOpen(false)
        setIsOrderConfirmOpen(true)
        setCheckoutForm({ name: '', email: '', address: '' })
        
        await initializeCart()
        
        toast({
          title: 'Order placed!',
          description: `Order #${order.id.slice(0, 8)} confirmed`
        })
      } else {
        const error = await response.json()
        toast({
          title: 'Order failed',
          description: error.detail || 'Failed to place order',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to place order',
        variant: 'destructive'
      })
    }
  }

  const cartItemCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) || 0

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Package className="h-8 w-8 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">ShopHub</h1>
            </div>

            <div className="flex-1 max-w-2xl mx-8">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-full"
                />
              </div>
            </div>

            <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="relative">
                  <ShoppingCart className="h-5 w-5" />
                  {cartItemCount > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-6 w-6 flex items-center justify-center p-0">
                      {cartItemCount}
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Shopping Cart</SheetTitle>
                  <SheetDescription>
                    {cartItemCount} {cartItemCount === 1 ? 'item' : 'items'} in your cart
                  </SheetDescription>
                </SheetHeader>

                <div className="mt-8 space-y-4">
                  {cart && cart.items.length === 0 ? (
                    <div className="text-center py-12">
                      <ShoppingCart className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                      <p className="text-gray-500">Your cart is empty</p>
                    </div>
                  ) : (
                    <>
                      {cart?.items.map((item) => {
                        const product = cartProducts.get(item.product_id)
                        if (!product) return null

                        return (
                          <Card key={item.product_id}>
                            <CardContent className="p-4">
                              <div className="flex gap-4">
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  className="w-20 h-20 object-cover rounded"
                                />
                                <div className="flex-1">
                                  <h3 className="font-semibold text-sm">{product.name}</h3>
                                  <p className="text-lg font-bold text-blue-600 mt-1">
                                    ${product.price.toFixed(2)}
                                  </p>
                                  <div className="flex items-center gap-2 mt-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateCartItemQuantity(product.id, item.quantity - 1)}
                                    >
                                      <Minus className="h-3 w-3" />
                                    </Button>
                                    <span className="w-8 text-center">{item.quantity}</span>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateCartItemQuantity(product.id, item.quantity + 1)}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => removeFromCart(product.id)}
                                      className="ml-auto"
                                    >
                                      <Trash2 className="h-4 w-4 text-red-500" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}

                      <Separator className="my-4" />

                      <div className="space-y-2">
                        <div className="flex justify-between text-lg font-semibold">
                          <span>Total:</span>
                          <span className="text-blue-600">${calculateCartTotal().toFixed(2)}</span>
                        </div>
                      </div>

                      <Button
                        className="w-full"
                        size="lg"
                        onClick={() => {
                          setIsCartOpen(false)
                          setIsCheckoutOpen(true)
                        }}
                      >
                        <CreditCard className="mr-2 h-5 w-5" />
                        Proceed to Checkout
                      </Button>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-8">
          <TabsList className="w-full justify-start overflow-x-auto">
            {categories.map((category) => (
              <TabsTrigger key={category} value={category}>
                {category}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <CardHeader className="p-0">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
              </CardHeader>
              <CardContent className="p-4">
                <CardTitle className="text-lg mb-2">{product.name}</CardTitle>
                <CardDescription className="text-sm mb-3 line-clamp-2">
                  {product.description}
                </CardDescription>
                
                <div className="flex items-center gap-1 mb-3">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium">{product.rating}</span>
                  <span className="text-sm text-gray-500">({product.reviews})</span>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl font-bold text-blue-600">
                    ${product.price.toFixed(2)}
                  </span>
                  <Badge variant={product.stock > 10 ? 'default' : 'destructive'}>
                    {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                  </Badge>
                </div>
              </CardContent>
              <CardFooter className="p-4 pt-0">
                <Button
                  className="w-full"
                  onClick={() => addToCart(product.id)}
                  disabled={product.stock === 0}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Add to Cart
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <Package className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No products found</p>
          </div>
        )}
      </main>

      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Checkout</DialogTitle>
            <DialogDescription>
              Complete your order by filling in your details
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={checkoutForm.name}
                onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })}
                placeholder="John Doe"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={checkoutForm.email}
                onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })}
                placeholder="john@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Shipping Address</Label>
              <Input
                id="address"
                value={checkoutForm.address}
                onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })}
                placeholder="123 Main St, City, State, ZIP"
              />
            </div>

            <Separator />

            <div className="flex justify-between text-lg font-semibold">
              <span>Total:</span>
              <span className="text-blue-600">${calculateCartTotal().toFixed(2)}</span>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCheckoutOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCheckout}>
              Place Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isOrderConfirmOpen} onOpenChange={setIsOrderConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-green-600">Order Confirmed!</DialogTitle>
            <DialogDescription>
              Thank you for your purchase
            </DialogDescription>
          </DialogHeader>

          {currentOrder && (
            <div className="space-y-4 py-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <p className="text-sm font-medium">Order ID</p>
                <p className="text-lg font-mono">{currentOrder.id.slice(0, 8)}</p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Order Details</p>
                {currentOrder.items.map((item) => (
                  <div key={item.product_id} className="flex justify-between text-sm">
                    <span>{item.product_name} x{item.quantity}</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <Separator />

              <div className="flex justify-between font-semibold">
                <span>Total:</span>
                <span className="text-blue-600">${currentOrder.total.toFixed(2)}</span>
              </div>

              <div className="text-sm text-gray-600">
                <p>Shipping to: {currentOrder.shipping_address}</p>
                <p>Status: {currentOrder.status}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setIsOrderConfirmOpen(false)} className="w-full">
              Continue Shopping
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Toaster />
    </div>
  )
}

export default App
