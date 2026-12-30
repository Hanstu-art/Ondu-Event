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

async function getProfileForRole(currentUser, expectedRole) {
  let userSnap;

  try {
    userSnap = await getDoc(doc(db, "users", currentUser.uid));
  } catch (error) {
    await signOut(auth);
    throw error;
  }

  const profile = userSnap.exists() ? userSnap.data() : null;
  const actualRole = profile?.role || "student";

  if (actualRole !== expectedRole) {
    await signOut(auth);
    const error = new Error("This account belongs to a different account type.");
    error.code = "auth/account-type-mismatch";
    throw error;
  }

  return profile;
}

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

  const createAccount = async (profileData, email, password) => {
    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const userRef = doc(db, "users", result.user.uid);

    const userData = {
      ...profileData,
      email,
      createdAt: serverTimestamp()
    };

    await setDoc(userRef, userData);

    setUser(result.user);
    setProfile(userData);

    return result;
  };

  // Email registration
  const register = async (name, email, password) => {
    return createAccount({
      name,
      photoURL: "",
      phoneNumber: "",
      phoneVerified: false,
      role: "student",
      interests: []
    }, email, password);
  };

  const registerCollege = async (collegeName, contactName, email, password) => {
    return createAccount({
      name: contactName,
      collegeName,
      photoURL: "",
      phoneNumber: "",
      phoneVerified: false,
      role: "college",
      interests: []
    }, email, password);
  };

  // Email login
  const login = async (email, password, expectedRole = "student") => {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const accountProfile = await getProfileForRole(result.user, expectedRole);
    setProfile(accountProfile);
    return result;
  };

  // Google login and registration
  const googleLogin = async (expectedRole = "student") => {
    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account"
    });

    const result = await signInWithPopup(auth, provider);

    const userRef = doc(db, "users", result.user.uid);
    const existingProfile = await getProfileForRole(result.user, expectedRole);

    if (!existingProfile) {
      const userData = {
        name: result.user.displayName || "",
        email: result.user.email || "",
        photoURL: result.user.photoURL || "",
        phoneNumber: result.user.phoneNumber || "",
        phoneVerified: false,
        role: expectedRole,
        interests: [],
        createdAt: serverTimestamp()
      };

      await setDoc(userRef, userData);
      setProfile(userData);
    } else {
      setProfile(existingProfile);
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
        registerCollege,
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