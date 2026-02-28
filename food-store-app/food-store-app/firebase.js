import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    getFirestore, 
    doc,
    setDoc,
    Timestamp 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { 
    getStorage, 
    ref, 
    uploadBytes, 
    getDownloadURL 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// ✅ SIRF APNA FIREBASE CONFIG YAHAN DALO
const firebaseConfig = {
    apiKey: "AIzaSyBZ2glPd4xTVNy1f6DUtVnEK2Atpy41n6I",
    authDomain: "foodstoreapp-4088c.firebaseapp.com",
    projectId: "foodstoreapp-4088c",
    storageBucket: "foodstoreapp-4088c.firebasestorage.app",
    messagingSenderId: "605770617259",
    appId: "1:605770617259:web:c03d18e891f0910229c2ee"
  };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { 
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
};