import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../services/firebase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Monitor authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        setUser(currentUser);

        try {
          if (currentUser) {
            const userRef = doc(db, "users", currentUser.uid);
            const userSnap = await getDoc(userRef);

            setProfile(
              userSnap.exists() ? userSnap.data() : null
            );
          } else {
            setProfile(null);
          }
        } catch (error) {
          console.error("Profile loading error:", error);
          setProfile(null);
        } finally {
          setLoading(false);
        }
      }
    );

    return () => unsubscribe();
  }, []);

  // Email registration
  const register = async (name, email, password) => {
    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const userRef = doc(db, "users", result.user.uid);

    const userData = {
      name,
      email,
      photoURL: "",
      phoneNumber: "",
      phoneVerified: false,
      role: "student",
      interests: [],
      createdAt: serverTimestamp()
    };

    await setDoc(userRef, userData);

    setProfile(userData);

    return result;
  };

  // Email login
  const login = async (email, password) => {
    return signInWithEmailAndPassword(
      auth,
      email,
      password
    );
  };

  // Google login and registration
  const googleLogin = async () => {
    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account"
    });

    const result = await signInWithPopup(auth, provider);

    const userRef = doc(db, "users", result.user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const userData = {
        name: result.user.displayName || "",
        email: result.user.email || "",
        photoURL: result.user.photoURL || "",
        phoneNumber: result.user.phoneNumber || "",
        phoneVerified: false,
        role: "student",
        interests: [],
        createdAt: serverTimestamp()
      };

      await setDoc(userRef, userData);
      setProfile(userData);
    } else {
      setProfile(userSnap.data());
    }

    return result;
  };

  // Forgot password
  const resetPassword = async (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  // Logout
  const logout = async () => {
    return signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        register,
        login,
        googleLogin,
        resetPassword,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Authentication hook
export function useAuth() {
  return useContext(AuthContext);
}