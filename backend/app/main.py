from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime
import uuid

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Product(BaseModel):
    id: str
    name: str
    description: str
    price: float
    image: str
    category: str
    stock: int
    rating: float
    reviews: int

class CartItem(BaseModel):
    product_id: str
    quantity: int

class Cart(BaseModel):
    id: str
    items: List[CartItem]
    
class OrderItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    price: float

class Order(BaseModel):
    id: str
    items: List[OrderItem]
    total: float
    status: str
    created_at: str
    shipping_address: str
    customer_name: str
    customer_email: str

class CreateOrderRequest(BaseModel):
    cart_id: str
    shipping_address: str
    customer_name: str
    customer_email: str

products_db: Dict[str, Product] = {}
carts_db: Dict[str, Cart] = {}
orders_db: Dict[str, Order] = {}

def init_products():
    sample_products = [
        {
            "id": "1",
            "name": "Wireless Bluetooth Headphones",
            "description": "Premium noise-cancelling wireless headphones with 30-hour battery life",
            "price": 79.99,
            "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
            "category": "Electronics",
            "stock": 50,
            "rating": 4.5,
            "reviews": 1234
        },
        {
            "id": "2",
            "name": "Smart Watch Series 5",
            "description": "Advanced fitness tracking with heart rate monitor and GPS",
            "price": 299.99,
            "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
            "category": "Electronics",
            "stock": 30,
            "rating": 4.7,
            "reviews": 892
        },
        {
            "id": "3",
            "name": "Laptop Stand Aluminum",
            "description": "Ergonomic laptop stand with adjustable height and angle",
            "price": 39.99,
            "image": "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=500",
            "category": "Accessories",
            "stock": 100,
            "rating": 4.3,
            "reviews": 567
        },
        {
            "id": "4",
            "name": "Mechanical Gaming Keyboard",
            "description": "RGB backlit mechanical keyboard with blue switches",
            "price": 89.99,
            "image": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500",
            "category": "Electronics",
            "stock": 45,
            "rating": 4.6,
            "reviews": 2341
        },
        {
            "id": "5",
            "name": "Wireless Mouse",
            "description": "Ergonomic wireless mouse with precision tracking",
            "price": 29.99,
            "image": "https://images.unsplash.com/photo-1527814050087-3793815479db?w=500",
            "category": "Electronics",
            "stock": 75,
            "rating": 4.4,
            "reviews": 1567
        },
        {
            "id": "6",
            "name": "USB-C Hub 7-in-1",
            "description": "Multi-port USB-C hub with HDMI, USB 3.0, and SD card reader",
            "price": 49.99,
            "image": "https://images.unsplash.com/photo-1625948515291-69613efd103f?w=500",
            "category": "Accessories",
            "stock": 60,
            "rating": 4.2,
            "reviews": 789
        },
        {
            "id": "7",
            "name": "Portable SSD 1TB",
            "description": "High-speed portable solid state drive with USB-C",
            "price": 129.99,
            "image": "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=500",
            "category": "Storage",
            "stock": 40,
            "rating": 4.8,
            "reviews": 1890
        },
        {
            "id": "8",
            "name": "Webcam 1080p HD",
            "description": "Full HD webcam with auto-focus and built-in microphone",
            "price": 59.99,
            "image": "https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=500",
            "category": "Electronics",
            "stock": 55,
            "rating": 4.1,
            "reviews": 432
        },
        {
            "id": "9",
            "name": "Phone Case Premium",
            "description": "Shockproof protective case with card holder",
            "price": 19.99,
            "image": "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=500",
            "category": "Accessories",
            "stock": 200,
            "rating": 4.0,
            "reviews": 3456
        },
        {
            "id": "10",
            "name": "Wireless Charger Pad",
            "description": "Fast wireless charging pad compatible with all Qi devices",
            "price": 24.99,
            "image": "https://images.unsplash.com/photo-1591290619762-c588f0e8e23a?w=500",
            "category": "Accessories",
            "stock": 80,
            "rating": 4.3,
            "reviews": 987
        },
        {
            "id": "11",
            "name": "Bluetooth Speaker",
            "description": "Portable waterproof speaker with 360-degree sound",
            "price": 69.99,
            "image": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=500",
            "category": "Electronics",
            "stock": 65,
            "rating": 4.5,
            "reviews": 1123
        },
        {
            "id": "12",
            "name": "Monitor 27-inch 4K",
            "description": "Ultra HD 4K monitor with HDR and USB-C connectivity",
            "price": 399.99,
            "image": "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500",
            "category": "Electronics",
            "stock": 25,
            "rating": 4.7,
            "reviews": 678
        }
    ]
    
    for product_data in sample_products:
        product = Product(**product_data)
        products_db[product.id] = product

init_products()

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.get("/api/products", response_model=List[Product])
async def get_products(category: Optional[str] = None, search: Optional[str] = None):
    products = list(products_db.values())
    
    if category:
        products = [p for p in products if p.category.lower() == category.lower()]
    
    if search:
        search_lower = search.lower()
        products = [p for p in products if search_lower in p.name.lower() or search_lower in p.description.lower()]
    
    return products

@app.get("/api/products/{product_id}", response_model=Product)
async def get_product(product_id: str):
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    return products_db[product_id]

@app.get("/api/categories")
async def get_categories():
    categories = list(set(p.category for p in products_db.values()))
    return {"categories": categories}

@app.post("/api/cart", response_model=Cart)
async def create_cart():
    cart_id = str(uuid.uuid4())
    cart = Cart(id=cart_id, items=[])
    carts_db[cart_id] = cart
    return cart

@app.get("/api/cart/{cart_id}", response_model=Cart)
async def get_cart(cart_id: str):
    if cart_id not in carts_db:
        raise HTTPException(status_code=404, detail="Cart not found")
    return carts_db[cart_id]

@app.post("/api/cart/{cart_id}/items")
async def add_to_cart(cart_id: str, item: CartItem):
    if cart_id not in carts_db:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    if item.product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = products_db[item.product_id]
    if product.stock < item.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")
    
    cart = carts_db[cart_id]
    
    existing_item = next((i for i in cart.items if i.product_id == item.product_id), None)
    if existing_item:
        existing_item.quantity += item.quantity
    else:
        cart.items.append(item)
    
    return cart

@app.put("/api/cart/{cart_id}/items/{product_id}")
async def update_cart_item(cart_id: str, product_id: str, quantity: int):
    if cart_id not in carts_db:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    if product_id not in products_db:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = products_db[product_id]
    if product.stock < quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")
    
    cart = carts_db[cart_id]
    item = next((i for i in cart.items if i.product_id == product_id), None)
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")
    
    if quantity <= 0:
        cart.items.remove(item)
    else:
        item.quantity = quantity
    
    return cart

@app.delete("/api/cart/{cart_id}/items/{product_id}")
async def remove_from_cart(cart_id: str, product_id: str):
    if cart_id not in carts_db:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    cart = carts_db[cart_id]
    item = next((i for i in cart.items if i.product_id == product_id), None)
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")
    
    cart.items.remove(item)
    return cart

@app.post("/api/orders", response_model=Order)
async def create_order(order_request: CreateOrderRequest):
    if order_request.cart_id not in carts_db:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    cart = carts_db[order_request.cart_id]
    
    if not cart.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    order_items = []
    total = 0.0
    
    for cart_item in cart.items:
        if cart_item.product_id not in products_db:
            raise HTTPException(status_code=404, detail=f"Product {cart_item.product_id} not found")
        
        product = products_db[cart_item.product_id]
        
        if product.stock < cart_item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.name}")
        
        product.stock -= cart_item.quantity
        
        order_item = OrderItem(
            product_id=product.id,
            product_name=product.name,
            quantity=cart_item.quantity,
            price=product.price
        )
        order_items.append(order_item)
        total += product.price * cart_item.quantity
    
    order_id = str(uuid.uuid4())
    order = Order(
        id=order_id,
        items=order_items,
        total=total,
        status="processing",
        created_at=datetime.now().isoformat(),
        shipping_address=order_request.shipping_address,
        customer_name=order_request.customer_name,
        customer_email=order_request.customer_email
    )
    
    orders_db[order_id] = order
    cart.items = []
    
    return order

@app.get("/api/orders/{order_id}", response_model=Order)
async def get_order(order_id: str):
    if order_id not in orders_db:
        raise HTTPException(status_code=404, detail="Order not found")
    return orders_db[order_id]

@app.get("/api/orders", response_model=List[Order])
async def get_orders():
    return list(orders_db.values())
