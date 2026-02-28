import { 
    db,
    collection,
    addDoc,
    query,
    where,
    getDocs,
    getDoc,
    doc,
    updateDoc,
    orderBy,
    Timestamp
} from './firebase.js';

// Order Management Class
class OrderManager {
    constructor() {
        this.ordersRef = collection(db, 'orders');
    }

    // Create new order
    async createOrder(orderData) {
        try {
            const order = {
                ...orderData,
                orderStatus: 'pending',
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            };
            
            const docRef = await addDoc(this.ordersRef, order);
            return { id: docRef.id, ...order };
        } catch (error) {
            throw error;
        }
    }

    // Create order from cart items
    async createOrderFromCart(cartItems, userId, totalAmount) {
        try {
            const orders = [];
            
            for (const item of cartItems) {
                const order = {
                    userId: userId,
                    shopkeeperId: item.shopkeeperId,
                    productId: item.productId,
                    productName: item.productName,
                    quantity: item.quantity,
                    unitPrice: item.productPrice,
                    totalPrice: item.totalPrice,
                    orderStatus: 'pending',
                    createdAt: Timestamp.now()
                };
                
                const docRef = await addDoc(this.ordersRef, order);
                orders.push({ id: docRef.id, ...order });
            }
            
            return orders;
        } catch (error) {
            throw error;
        }
    }

    // Get user orders
    async getUserOrders(userId) {
        try {
            const ordersQuery = query(
                this.ordersRef,
                where('userId', '==', userId),
                orderBy('createdAt', 'desc')
            );
            
            const ordersSnapshot = await getDocs(ordersQuery);
            return ordersSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            throw error;
        }
    }

    // Get shopkeeper orders
    async getShopkeeperOrders(shopkeeperId) {
        try {
            const ordersQuery = query(
                this.ordersRef,
                where('shopkeeperId', '==', shopkeeperId),
                orderBy('createdAt', 'desc')
            );
            
            const ordersSnapshot = await getDocs(ordersQuery);
            return ordersSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            throw error;
        }
    }

    // Get all orders (admin)
    async getAllOrders() {
        try {
            const ordersQuery = query(
                this.ordersRef,
                orderBy('createdAt', 'desc')
            );
            
            const ordersSnapshot = await getDocs(ordersQuery);
            return ordersSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            throw error;
        }
    }

    // Update order status
    async updateOrderStatus(orderId, status) {
        try {
            const orderRef = doc(db, 'orders', orderId);
            await updateDoc(orderRef, {
                orderStatus: status,
                updatedAt: Timestamp.now()
            });
            return true;
        } catch (error) {
            throw error;
        }
    }

    // Get order by ID
    async getOrderById(orderId) {
        try {
            const orderRef = doc(db, 'orders', orderId);
            const orderDoc = await getDoc(orderRef);
            
            if (orderDoc.exists()) {
                return {
                    id: orderDoc.id,
                    ...orderDoc.data()
                };
            }
            return null;
        } catch (error) {
            throw error;
        }
    }

    // Get order statistics for user
    async getUserOrderStats(userId) {
        try {
            const orders = await this.getUserOrders(userId);
            
            const stats = {
                total: orders.length,
                pending: orders.filter(o => o.orderStatus === 'pending').length,
                completed: orders.filter(o => o.orderStatus === 'completed').length,
                totalSpent: orders.reduce((sum, o) => sum + o.totalPrice, 0)
            };
            
            return stats;
        } catch (error) {
            throw error;
        }
    }

    // Get order statistics for shopkeeper
    async getShopkeeperOrderStats(shopkeeperId) {
        try {
            const orders = await this.getShopkeeperOrders(shopkeeperId);
            
            const stats = {
                total: orders.length,
                pending: orders.filter(o => o.orderStatus === 'pending').length,
                completed: orders.filter(o => o.orderStatus === 'completed').length,
                totalRevenue: orders.reduce((sum, o) => sum + o.totalPrice, 0)
            };
            
            return stats;
        } catch (error) {
            throw error;
        }
    }
}

export { OrderManager };