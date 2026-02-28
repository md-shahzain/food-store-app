
import { 
    auth,
    db,
    collection,
    query,
    where,
    getDocs,
    getDoc,
    doc,
    updateDoc,
    deleteDoc,
    orderBy,
    Timestamp,
    onAuthStateChanged,
    signOut
} from './firebase.js';
import { ProductManager } from './products.js';
import { OrderManager } from './orders.js';

// Initialize managers
const productManager = new ProductManager();
const orderManager = new OrderManager();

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

// Show different sections in dashboard
window.showSection = function(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show selected section
    const selectedSection = document.getElementById(`${sectionName}-section`);
    if (selectedSection) {
        selectedSection.classList.remove('hidden');
    }
    
    // Update active menu item
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Load section data
    loadSectionData(sectionName);
};

// Load data for specific section
async function loadSectionData(sectionName) {
    const user = auth.currentUser;
    if (!user) return;
    
    const url = window.location.pathname;
    
    try {
        if (url.includes('user-dashboard')) {
            await loadUserDashboardData(user, sectionName);
        } else if (url.includes('shopkeeper-dashboard')) {
            await loadShopkeeperDashboardData(user, sectionName);
        } else if (url.includes('admin-dashboard')) {
            await loadAdminDashboardData(user, sectionName);
        }
    } catch (error) {
        showToast('Error loading data: ' + error.message, 'error');
    }
}

// Load user dashboard data
async function loadUserDashboardData(user, sectionName) {
    switch(sectionName) {
        case 'overview':
            const stats = await orderManager.getUserOrderStats(user.uid);
            document.getElementById('total-orders').textContent = stats.total;
            document.getElementById('pending-orders').textContent = stats.pending;
            document.getElementById('completed-orders').textContent = stats.completed;
            break;
            
        case 'products':
            const products = await productManager.getApprovedProducts();
            const container = document.getElementById('user-products-container');
            container.innerHTML = '';
            
            products.forEach(product => {
                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                    <img src="${product.imageUrl}" alt="${product.name}" class="product-image">
                    <div class="product-info">
                        <h3>${product.name}</h3>
                        <p class="product-price">$${product.price.toFixed(2)}</p>
                        <div class="product-actions">
                            <button class="btn btn-primary" onclick="addToCart('${product.id}')">Add to Cart</button>
                            <button class="btn btn-success" onclick="buyNow('${product.id}')">Buy Now</button>
                        </div>
                    </div>
                `;
                container.appendChild(card);
            });
            break;
            
        case 'orders':
            const orders = await orderManager.getUserOrders(user.uid);
            const ordersTable = document.getElementById('orders-table-body');
            ordersTable.innerHTML = '';
            
            orders.forEach(order => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${order.id.slice(0, 8)}...</td>
                    <td>${order.productName}</td>
                    <td>${order.quantity}</td>
                    <td>$${order.totalPrice.toFixed(2)}</td>
                    <td><span class="status-badge status-${order.orderStatus}">${order.orderStatus}</span></td>
                    <td>${new Date(order.createdAt.toDate()).toLocaleDateString()}</td>
                `;
                ordersTable.appendChild(row);
            });
            break;
            
        case 'profile':
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
                const userData = userDoc.data();
                document.getElementById('profile-name').value = userData.fullName;
                document.getElementById('profile-email').value = userData.email;
            }
            break;
    }
}

// Load shopkeeper dashboard data
async function loadShopkeeperDashboardData(user, sectionName) {
    // Check if shopkeeper is approved
    const shopkeeperDoc = await getDoc(doc(db, 'shopkeepers', user.uid));
    if (!shopkeeperDoc.exists() || shopkeeperDoc.data().status !== 'approved') {
        showToast('Your account is pending approval', 'warning');
        document.querySelectorAll('.sidebar-menu a:not(:first-child)').forEach(link => {
            link.style.pointerEvents = 'none';
            link.style.opacity = '0.5';
        });
        return;
    }
    
    document.getElementById('approval-status').textContent = 'Approved';
    document.getElementById('approval-status').className = 'status-badge status-approved';
    
    switch(sectionName) {
        case 'overview':
            const products = await productManager.getShopkeeperProducts(user.uid);
            const stats = await orderManager.getShopkeeperOrderStats(user.uid);
            
            document.getElementById('total-products').textContent = products.length;
            document.getElementById('total-orders').textContent = stats.total;
            document.getElementById('pending-orders').textContent = stats.pending;
            document.getElementById('completed-orders').textContent = stats.completed;
            break;
            
        case 'products':
            const shopProducts = await productManager.getShopkeeperProducts(user.uid);
            const productsContainer = document.getElementById('shopkeeper-products-container');
            productsContainer.innerHTML = '';
            
            shopProducts.forEach(product => {
                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                    <img src="${product.imageUrl}" alt="${product.name}" class="product-image">
                    <div class="product-info">
                        <h3>${product.name}</h3>
                        <p class="product-price">$${product.price.toFixed(2)}</p>
                        <p>Stock: ${product.stock}</p>
                        <div class="product-actions">
                            <button class="btn btn-primary" onclick="editProduct('${product.id}')">Edit</button>
                            <button class="btn btn-danger" onclick="deleteProduct('${product.id}')">Delete</button>
                        </div>
                    </div>
                `;
                productsContainer.appendChild(card);
            });
            break;
            
        case 'orders':
            const orders = await orderManager.getShopkeeperOrders(user.uid);
            const ordersTable = document.getElementById('shopkeeper-orders-table');
            ordersTable.innerHTML = '';
            
            for (const order of orders) {
                // Get customer details
                const userDoc = await getDoc(doc(db, 'users', order.userId));
                const customerName = userDoc.exists() ? userDoc.data().fullName : 'Unknown';
                
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${order.id.slice(0, 8)}...</td>
                    <td>${customerName}</td>
                    <td>${order.productName}</td>
                    <td>${order.quantity}</td>
                    <td>$${order.totalPrice.toFixed(2)}</td>
                    <td><span class="status-badge status-${order.orderStatus}">${order.orderStatus}</span></td>
                    <td>${new Date(order.createdAt.toDate()).toLocaleDateString()}</td>
                    <td>
                        <select onchange="updateOrderStatus('${order.id}', this.value)" ${order.orderStatus === 'completed' ? 'disabled' : ''}>
                            <option value="pending" ${order.orderStatus === 'pending' ? 'selected' : ''}>Pending</option>
                            <option value="processing" ${order.orderStatus === 'processing' ? 'selected' : ''}>Processing</option>
                            <option value="completed" ${order.orderStatus === 'completed' ? 'selected' : ''}>Completed</option>
                        </select>
                    </td>
                `;
                ordersTable.appendChild(row);
            }
            break;
            
        case 'profile':
            const shopData = shopkeeperDoc.data();
            const profileDiv = document.getElementById('shop-profile');
            profileDiv.innerHTML = `
                <div class="form-group">
                    <label>Shop Name</label>
                    <input type="text" value="${shopData.shopName}" readonly>
                </div>
                <div class="form-group">
                    <label>Owner Name</label>
                    <input type="text" value="${shopData.fullName}" readonly>
                </div>
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" value="${shopData.email}" readonly>
                </div>
                <div class="form-group">
                    <label>Phone</label>
                    <input type="text" value="${shopData.phone}" readonly>
                </div>
                <div class="form-group">
                    <label>Address</label>
                    <textarea readonly>${shopData.address}</textarea>
                </div>
                <div class="form-group">
                    <label>Business Category</label>
                    <input type="text" value="${shopData.businessCategory}" readonly>
                </div>
                <div class="form-group">
                    <label>Shop Logo</label>
                    <img src="${shopData.shopLogo}" alt="Shop Logo" style="max-width: 200px;">
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <textarea readonly>${shopData.description}</textarea>
                </div>
            `;
            break;
    }
}

// Load admin dashboard data
async function loadAdminDashboardData(user, sectionName) {
    // Verify admin (you can add more secure verification)
    if (user.email !== 'admin@foodstore.com') {
        showToast('Unauthorized access', 'error');
        window.location.href = 'index.html';
        return;
    }
    
    switch(sectionName) {
        case 'overview':
            // Get all users
            const usersSnapshot = await getDocs(collection(db, 'users'));
            const shopkeepersSnapshot = await getDocs(collection(db, 'shopkeepers'));
            const productsSnapshot = await getDocs(collection(db, 'products'));
            const ordersSnapshot = await getDocs(collection(db, 'orders'));
            
            document.getElementById('total-users').textContent = usersSnapshot.size;
            document.getElementById('total-shopkeepers').textContent = shopkeepersSnapshot.size;
            document.getElementById('pending-shopkeepers').textContent = 
                shopkeepersSnapshot.docs.filter(doc => doc.data().status === 'pending').length;
            document.getElementById('total-products').textContent = productsSnapshot.size;
            document.getElementById('total-orders').textContent = ordersSnapshot.size;
            break;
            
        case 'users':
            const users = await getDocs(collection(db, 'users'));
            const usersTable = document.getElementById('users-table-body');
            usersTable.innerHTML = '';
            
            users.forEach(doc => {
                const user = doc.data();
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${user.fullName}</td>
                    <td>${user.email}</td>
                    <td>${user.role}</td>
                    <td>${new Date(user.createdAt.toDate()).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-danger" onclick="deleteUser('${doc.id}')">Delete</button>
                    </td>
                `;
                usersTable.appendChild(row);
            });
            break;
            
        case 'shopkeepers':
            const shopkeepers = await getDocs(collection(db, 'shopkeepers'));
            const shopkeepersTable = document.getElementById('shopkeepers-table-body');
            shopkeepersTable.innerHTML = '';
            
            shopkeepers.forEach(doc => {
                const shop = doc.data();
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${shop.shopName}</td>
                    <td>${shop.fullName}</td>
                    <td>${shop.email}</td>
                    <td>${shop.phone}</td>
                    <td>${shop.businessCategory}</td>
                    <td><span class="status-badge status-${shop.status}">${shop.status}</span></td>
                    <td>
                        ${shop.status === 'pending' ? 
                            `<button class="btn btn-success" onclick="approveShopkeeper('${doc.id}')">Approve</button>
                             <button class="btn btn-danger" onclick="rejectShopkeeper('${doc.id}')">Reject</button>` : 
                            '<span>Processed</span>'
                        }
                    </td>
                `;
                shopkeepersTable.appendChild(row);
            });
            break;
            
        case 'products':
            const products = await getDocs(collection(db, 'products'));
            const productsTable = document.getElementById('admin-products-table-body');
            productsTable.innerHTML = '';
            
            for (const doc of products.docs) {
                const product = doc.data();
                // Get shop name
                const shopDoc = await getDoc(doc(db, 'shopkeepers', product.shopkeeperId));
                const shopName = shopDoc.exists() ? shopDoc.data().shopName : 'Unknown';
                
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${product.name}</td>
                    <td>${shopName}</td>
                    <td>$${product.price.toFixed(2)}</td>
                    <td>${product.category}</td>
                    <td>${product.stock}</td>
                    <td>
                        <button class="btn btn-danger" onclick="deleteProduct('${doc.id}')">Delete</button>
                    </td>
                `;
                productsTable.appendChild(row);
            }
            break;
            
        case 'orders':
            const orders = await orderManager.getAllOrders();
            const ordersTable = document.getElementById('admin-orders-table-body');
            ordersTable.innerHTML = '';
            
            for (const order of orders) {
                // Get user and shop details
                const userDoc = await getDoc(doc(db, 'users', order.userId));
                const shopDoc = await getDoc(doc(db, 'shopkeepers', order.shopkeeperId));
                
                const userName = userDoc.exists() ? userDoc.data().fullName : 'Unknown';
                const shopName = shopDoc.exists() ? shopDoc.data().shopName : 'Unknown';
                
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${order.id.slice(0, 8)}...</td>
                    <td>${userName}</td>
                    <td>${shopName}</td>
                    <td>${order.productName}</td>
                    <td>${order.quantity}</td>
                    <td>$${order.totalPrice.toFixed(2)}</td>
                    <td><span class="status-badge status-${order.orderStatus}">${order.orderStatus}</span></td>
                    <td>${new Date(order.createdAt.toDate()).toLocaleDateString()}</td>
                `;
                ordersTable.appendChild(row);
            }
            break;
    }
}

// Add product form submission
document.addEventListener('DOMContentLoaded', () => {
    const addProductForm = document.getElementById('add-product-form');
    if (addProductForm) {
        addProductForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const user = auth.currentUser;
            if (!user) return;
            
            const productData = {
                name: document.getElementById('product-name').value,
                price: parseFloat(document.getElementById('product-price').value),
                description: document.getElementById('product-description').value,
                category: document.getElementById('product-category').value,
                stock: parseInt(document.getElementById('product-stock').value),
                shopkeeperId: user.uid
            };
            
            const imageFile = document.getElementById('product-image').files[0];
            
            try {
                await productManager.addProduct(productData, imageFile);
                showToast('Product added successfully!');
                addProductForm.reset();
                showSection('products');
            } catch (error) {
                showToast('Error adding product: ' + error.message, 'error');
            }
        });
    }
});

// Edit product
window.editProduct = async function(productId) {
    const product = await productManager.getProductById(productId);
    if (product) {
        document.getElementById('edit-product-id').value = product.id;
        document.getElementById('edit-product-name').value = product.name;
        document.getElementById('edit-product-price').value = product.price;
        document.getElementById('edit-product-description').value = product.description;
        document.getElementById('edit-product-category').value = product.category;
        document.getElementById('edit-product-stock').value = product.stock;
        
        document.getElementById('edit-product-modal').classList.remove('hidden');
    }
};

// Update product
const editProductForm = document.getElementById('edit-product-form');
if (editProductForm) {
    editProductForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const productId = document.getElementById('edit-product-id').value;
        const updates = {
            name: document.getElementById('edit-product-name').value,
            price: parseFloat(document.getElementById('edit-product-price').value),
            description: document.getElementById('edit-product-description').value,
            category: document.getElementById('edit-product-category').value,
            stock: parseInt(document.getElementById('edit-product-stock').value)
        };
        
        const newImage = document.getElementById('edit-product-image').files[0];
        
        try {
            await productManager.updateProduct(productId, updates, newImage);
            showToast('Product updated successfully!');
            closeEditModal();
            showSection('products');
        } catch (error) {
            showToast('Error updating product: ' + error.message, 'error');
        }
    });
}

// Close edit modal
window.closeEditModal = function() {
    document.getElementById('edit-product-modal').classList.add('hidden');
};

// Delete product
window.deleteProduct = async function(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await productManager.deleteProduct(productId);
            showToast('Product deleted successfully!');
            showSection('products');
        } catch (error) {
            showToast('Error deleting product: ' + error.message, 'error');
        }
    }
};

// Update order status
window.updateOrderStatus = async function(orderId, status) {
    try {
        await orderManager.updateOrderStatus(orderId, status);
        showToast('Order status updated!');
        showSection('orders');
    } catch (error) {
        showToast('Error updating order: ' + error.message, 'error');
    }
};

// Approve shopkeeper
window.approveShopkeeper = async function(shopkeeperId) {
    try {
        const shopkeeperRef = doc(db, 'shopkeepers', shopkeeperId);
        await updateDoc(shopkeeperRef, {
            status: 'approved',
            approvedAt: Timestamp.now()
        });
        showToast('Shopkeeper approved successfully!');
        showSection('shopkeepers');
    } catch (error) {
        showToast('Error approving shopkeeper: ' + error.message, 'error');
    }
};

// Reject shopkeeper
window.rejectShopkeeper = async function(shopkeeperId) {
    try {
        const shopkeeperRef = doc(db, 'shopkeepers', shopkeeperId);
        await updateDoc(shopkeeperRef, {
            status: 'rejected',
            rejectedAt: Timestamp.now()
        });
        showToast('Shopkeeper rejected');
        showSection('shopkeepers');
    } catch (error) {
        showToast('Error rejecting shopkeeper: ' + error.message, 'error');
    }
};

// Delete user
window.deleteUser = async function(userId) {
    if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        try {
            await deleteDoc(doc(db, 'users', userId));
            showToast('User deleted successfully!');
            showSection('users');
        } catch (error) {
            showToast('Error deleting user: ' + error.message, 'error');
        }
    }
};

// Check authentication for dashboards
onAuthStateChanged(auth, async (user) => {
    const url = window.location.pathname;
    
    if (!user && (
        url.includes('dashboard') || 
        url.includes('user-dashboard') || 
        url.includes('shopkeeper-dashboard') || 
        url.includes('admin-dashboard')
    )) {
        window.location.href = 'login.html';
        return;
    }
    
    if (user) {
        // Load initial section
        const hash = window.location.hash.slice(1) || 'overview';
        showSection(hash);
    }
});