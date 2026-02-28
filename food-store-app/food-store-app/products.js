import { 
    db, 
    storage,
    collection,
    addDoc,
    query,
    where,
    getDocs,
    getDoc,
    doc,
    updateDoc,
    deleteDoc,
    orderBy,
    Timestamp,
    ref,
    uploadBytes,
    getDownloadURL
} from './firebase.js';

// Product Management Class
class ProductManager {
    constructor() {
        this.productsRef = collection(db, 'products');
    }

    // Add new product
    async addProduct(productData, imageFile) {
        try {
            // Upload image to storage
            const imageRef = ref(storage, `products/${Date.now()}_${imageFile.name}`);
            await uploadBytes(imageRef, imageFile);
            const imageUrl = await getDownloadURL(imageRef);

            // Add product to Firestore
            const product = {
                ...productData,
                imageUrl,
                createdAt: Timestamp.now(),
                updatedAt: Timestamp.now()
            };

            const docRef = await addDoc(this.productsRef, product);
            return { id: docRef.id, ...product };
        } catch (error) {
            throw error;
        }
    }

    // Get all products from approved shopkeepers
    async getApprovedProducts() {
        try {
            // First get approved shopkeepers
            const shopkeepersRef = collection(db, 'shopkeepers');
            const approvedQuery = query(shopkeepersRef, where('status', '==', 'approved'));
            const approvedShopkeepers = await getDocs(approvedQuery);
            
            const shopkeeperIds = approvedShopkeepers.docs.map(doc => doc.id);
            
            if (shopkeeperIds.length === 0) return [];

            // Get products from approved shopkeepers
            const productsQuery = query(
                this.productsRef,
                where('shopkeeperId', 'in', shopkeeperIds),
                orderBy('createdAt', 'desc')
            );
            
            const productsSnapshot = await getDocs(productsQuery);
            return productsSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            throw error;
        }
    }

    // Get products by shopkeeper
    async getShopkeeperProducts(shopkeeperId) {
        try {
            const productsQuery = query(
                this.productsRef,
                where('shopkeeperId', '==', shopkeeperId),
                orderBy('createdAt', 'desc')
            );
            
            const productsSnapshot = await getDocs(productsQuery);
            return productsSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            throw error;
        }
    }

    // Update product
    async updateProduct(productId, updates, newImage = null) {
        try {
            const productRef = doc(db, 'products', productId);
            
            if (newImage) {
                // Upload new image
                const imageRef = ref(storage, `products/${Date.now()}_${newImage.name}`);
                await uploadBytes(imageRef, newImage);
                const imageUrl = await getDownloadURL(imageRef);
                updates.imageUrl = imageUrl;
            }

            updates.updatedAt = Timestamp.now();
            await updateDoc(productRef, updates);
            return true;
        } catch (error) {
            throw error;
        }
    }

    // Delete product
    async deleteProduct(productId) {
        try {
            const productRef = doc(db, 'products', productId);
            await deleteDoc(productRef);
            return true;
        } catch (error) {
            throw error;
        }
    }

    // Get product by ID
    async getProductById(productId) {
        try {
            const productRef = doc(db, 'products', productId);
            const productDoc = await getDoc(productRef);
            
            if (productDoc.exists()) {
                return {
                    id: productDoc.id,
                    ...productDoc.data()
                };
            }
            return null;
        } catch (error) {
            throw error;
        }
    }

    // Get shopkeeper details
    async getShopkeeperDetails(shopkeeperId) {
        try {
            const shopkeeperRef = doc(db, 'shopkeepers', shopkeeperId);
            const shopkeeperDoc = await getDoc(shopkeeperRef);
            
            if (shopkeeperDoc.exists()) {
                return {
                    id: shopkeeperDoc.id,
                    ...shopkeeperDoc.data()
                };
            }
            return null;
        } catch (error) {
            throw error;
        }
    }
}

export { ProductManager };