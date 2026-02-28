import { 
    auth, 
    db,
    storage,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    doc,
    setDoc,
    Timestamp,
    ref,
    uploadBytes,
    getDownloadURL
} from './firebase.js';

// ✅ SIGNUP FORM HANDLER - Aapke form ke saath
const signupForm = document.getElementById('signup-form');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const role = document.getElementById('role').value;
        const fullName = document.getElementById('fullName').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            // 1. Firebase Auth mein user create
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // 2. Data prepare karo
            let userData = {
                fullName,
                email,
                uid: user.uid,
                role: role,
                createdAt: Timestamp.now(),
                status: role === 'user' ? 'approved' : 'pending'
            };
            
            // 3. Shopkeeper hai to extra fields
            if (role === 'shopkeeper') {
                const logoFile = document.getElementById('shopLogo').files[0];
                let logoUrl = '';
                
                if (logoFile) {
                    const storageRef = ref(storage, `shop-logos/${user.uid}/${logoFile.name}`);
                    await uploadBytes(storageRef, logoFile);
                    logoUrl = await getDownloadURL(storageRef);
                }
                
                userData = {
                    ...userData,
                    shopName: document.getElementById('shopName').value,
                    phone: document.getElementById('phone').value,
                    address: document.getElementById('address').value,
                    shopLogo: logoUrl,
                    description: document.getElementById('description').value,
                    businessCategory: document.getElementById('businessCategory').value
                };
                
                // Shopkeepers collection mein save
                await setDoc(doc(db, 'shopkeepers', user.uid), userData);
                alert('Shopkeeper account created! Waiting for admin approval.');
                
            } else {
                // Users collection mein save
                await setDoc(doc(db, 'users', user.uid), userData);
                alert('Account created successfully!');
            }
            
            window.location.href = 'login.html';
            
        } catch (error) {
            alert('Error: ' + error.message);
        }
    });
}

// ✅ LOGIN FORM HANDLER
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            alert('Login successful!');
            window.location.href = 'index.html';
        } catch (error) {
            alert('Error: ' + error.message);
        }
    });
}