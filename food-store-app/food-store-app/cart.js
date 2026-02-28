import { 
    db,
    collection,
    addDoc,
    query,
    where,
    getDocs,
    deleteDoc,
    doc,
    updateDoc,
    Timestamp
} from './firebase.js';

// Shopping Cart Class
class ShoppingCart {
    constructor(userId) {
        this.userId = userId;
        this.cartRef = collection(db, 'cart');
        this.items = [];
    }

    // Load cart items
    async loadCart() {
        try {
            const cartQuery = query(
                this.cartRef,
                where('userId', '==', this.userId)
            );
            
            const cartSnapshot = await getDocs(cartQuery);
            this.items = cartSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            return this.items;
        } catch (error) {
            throw error;
        }
    }

    // Add item to cart
    async addItem(product, quantity = 1) {
        try {
            // Check if item already exists in cart
            const existingItem = this.items.find(item => item.productId === product.id);
            
            if (existingItem) {
                // Update quantity
                const itemRef = doc(db, 'cart', existingItem.id);
                const newQuantity = existingItem.quantity + quantity;
                await updateDoc(itemRef, {
                    quantity: newQuantity,
                    totalPrice: product.price * newQuantity
                });
            } else {
                // Add new item
                const cartItem = {
                    userId: this.userId,
                    productId: product.id,
                    productName: product.name,
                    productPrice: product.price,
                    productImage: product.imageUrl,
                    shopkeeperId: product.shopkeeperId,
                    shopName: product.shopName,
                    quantity: quantity,
                    totalPrice: product.price * quantity,
                    addedAt: Timestamp.now()
                };
                
                await addDoc(this.cartRef, cartItem);
            }
            
            // Reload cart
            await this.loadCart();
            return this.items;
        } catch (error) {
            throw error;
        }
    }

    // Remove item from cart
    async removeItem(itemId) {
        try {
            const itemRef = doc(db, 'cart', itemId);
            await deleteDoc(itemRef);
            
            // Reload cart
            await this.loadCart();
            return this.items;
        } catch (error) {
            throw error;
        }
    }

    // Update item quantity
    async updateQuantity(itemId, newQuantity) {
        try {
            const item = this.items.find(i => i.id === itemId);
            if (item) {
                const itemRef = doc(db, 'cart', itemId);
                await updateDoc(itemRef, {
                    quantity: newQuantity,
                    totalPrice: item.productPrice * newQuantity
                });
                
                // Reload cart
                await this.loadCart();
            }
            return this.items;
        } catch (error) {
            throw error;
        }
    }

    // Clear cart
    async clearCart() {
        try {
            for (const item of this.items) {
                const itemRef = doc(db, 'cart', item.id);
                await deleteDoc(itemRef);
            }
            
            this.items = [];
            return this.items;
        } catch (error) {
            throw error;
        }
    }

    // Get cart total
    getCartTotal() {
        return this.items.reduce((total, item) => total + item.totalPrice, 0);
    }

    // Get cart count
    getCartCount() {
        return this.items.length;
    }
}

export { ShoppingCart };