import { auth, onAuthStateChanged } from './firebase.js';
import { ProductManager } from './products.js';
import { ShoppingCart } from './cart.js';
import { OrderManager } from './orders.js';

// Initialize managers
const productManager = new ProductManager();
const orderManager = new OrderManager();

// Global variables
let currentUser = null;
let userCart = null;

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.getElementById('toast-container').appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Load products on homepage
async function loadHomepageProducts() {
    const productsContainer = document.getElementById('products-container');
    if (!productsContainer) return;
    
    try {
        const products = await productManager.getApprovedProducts();
        
        if (products.length === 0) {
            productsContainer.innerHTML = '<p class="text-center">No products available.</p>';
            return;
        }
        
        productsContainer.innerHTML = '';
        
        for (const product of products) {
            // Get shopkeeper details
            const shopkeeper = await productManager.getShopkeeperDetails(product.shopkeeperId);
            
            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            productCard.innerHTML = `
                <img src="${product.imageUrl}" alt="${product.name}" class="product-image">
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <div class="shop-info">
                        <img src="${shopkeeper?.shopLogo || 'https://via.placeholder.com/30'}" alt="${shopkeeper?.shopName}" class="shop-logo">
                        <span>${shopkeeper?.shopName || 'Unknown Shop'}</span>
                    </div>
                    <p class="product-price">$${product.price.toFixed(2)}</p>
                    <p>${product.description.substring(0, 100)}...</p>
                    <div class="product-actions">
                        <button class="btn btn-primary" onclick="addToCart('${product.id}')">Add to Cart</button>
                        <button class="btn btn-success" onclick="buyNow('${product.id}')">Buy Now</button>
                    </div>
                </div>
            `;
            
            productsContainer.appendChild(productCard);
        }
    } catch (error) {
        showToast('Error loading products: ' + error.message, 'error');
    }
}

// Add to cart function
window.addToCart = async function(productId) {
    if (!currentUser) {
        showToast('Please login to add items to cart', 'warning');
        window.location.href = 'login.html';
        return;
    }
    
    try {
        const product = await productManager.getProductById(productId);
        if (product) {
            await userCart.addItem(product, 1);
            showToast('Product added to cart!');
            updateCartUI();
        }
    } catch (error) {
        showToast('Error adding to cart: ' + error.message, 'error');
    }
};

// Buy now function
window.buyNow = async function(productId) {
    if (!currentUser) {
        showToast('Please login to purchase', 'warning');
        window.location.href = 'login.html';
        return;
    }
    
    try {
        const product = await productManager.getProductById(productId);
        if (product) {
            const orderData = {
                userId: currentUser.uid,
                shopkeeperId: product.shopkeeperId,
                productId: product.id,
                productName: product.name,
                quantity: 1,
                unitPrice: product.price,
                totalPrice: product.price
            };
            
            await orderManager.createOrder(orderData);
            showToast('Order placed successfully!');
        }
    } catch (error) {
        showToast('Error placing order: ' + error.message, 'error');
    }
};

// Toggle cart sidebar
window.toggleCart = function() {
    const cartSidebar = document.getElementById('cart-sidebar');
    cartSidebar.classList.toggle('open');
};

// Update cart UI
async function updateCartUI() {
    if (!userCart) return;
    
    const cartItems = await userCart.loadCart();
    const cartContainer = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    
    if (cartItems.length === 0) {
        cartContainer.innerHTML = '<p class="text-center">Your cart is empty</p>';
        cartTotal.textContent = '$0.00';
        return;
    }
    
    cartContainer.innerHTML = '';
    let total = 0;
    
    cartItems.forEach(item => {
        total += item.totalPrice;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <img src="${item.productImage}" alt="${item.productName}" class="cart-item-image">
            <div class="cart-item-info">
                <div class="cart-item-title">${item.productName}</div>
                <div class="cart-item-price">$${item.productPrice.toFixed(2)}</div>
                <div class="cart-item-quantity">
                    <button onclick="updateCartQuantity('${item.id}', ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="updateCartQuantity('${item.id}', ${item.quantity + 1})">+</button>
                    <button class="btn-danger" onclick="removeFromCart('${item.id}')">Remove</button>
                </div>
            </div>
        `;
        
        cartContainer.appendChild(cartItem);
    });
    
    cartTotal.textContent = `$${total.toFixed(2)}`;
}

// Update cart quantity
window.updateCartQuantity = async function(itemId, newQuantity) {
    if (newQuantity < 1) {
        await removeFromCart(itemId);
        return;
    }
    
    try {
        await userCart.updateQuantity(itemId, newQuantity);
        await updateCartUI();
    } catch (error) {
        showToast('Error updating cart: ' + error.message, 'error');
    }
};

// Remove from cart
window.removeFromCart = async function(itemId) {
    try {
        await userCart.removeItem(itemId);
        await updateCartUI();
        showToast('Item removed from cart');
    } catch (error) {
        showToast('Error removing item: ' + error.message, 'error');
    }
};

// Checkout
document.addEventListener('DOMContentLoaded', () => {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', async () => {
            if (!userCart || userCart.items.length === 0) {
                showToast('Your cart is empty', 'warning');
                return;
            }
            
            try {
                await orderManager.createOrderFromCart(
                    userCart.items,
                    currentUser.uid,
                    userCart.getCartTotal()
                );
                
                await userCart.clearCart();
                await updateCartUI();
                toggleCart();
                showToast('Order placed successfully!');
            } catch (error) {
                showToast('Error placing order: ' + error.message, 'error');
            }
        });
    }
});

// Initialize app based on auth state
onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    
    if (user) {
        userCart = new ShoppingCart(user.uid);
        await userCart.loadCart();
        updateCartUI();
    }
    
    // Load homepage products if on index page
    if (window.location.pathname.includes('index.html') || window.location.pathname === '/') {
        loadHomepageProducts();
    }
});