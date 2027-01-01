import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";

import {
  ref,
  get,
  onValue,
  set,
  serverTimestamp
} from "firebase/database";

import {
  auth,
  realtimeDB
} from "../services/firebase";


const AuthContext = createContext(null);


// ========================================
// GET USER PROFILE
// ========================================

async function getUserProfile(uid) {

  const userRef = ref(
    realtimeDB,
    `userProfiles/${uid}`
  );

  const snapshot = await get(userRef);

  if (snapshot.exists()) {
    return snapshot.val();
  }

  return null;
}


// ========================================
// SAVE USER PROFILE
// ========================================

async function saveUserProfile(uid, userData) {

  const userRef = ref(
    realtimeDB,
    `userProfiles/${uid}`
  );

  await set(userRef, {
    ...userData,
    updatedAt: serverTimestamp()
  });

}


// ========================================
// AUTHENTICATION PROVIDER
// ========================================

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);


  // ========================================
  // MONITOR AUTHENTICATION
  // ========================================

  useEffect(() => {

    const unsubscribe = onAuthStateChanged(
      auth,

      async (currentUser) => {

        setUser(currentUser);

        if (!currentUser) {

          setProfile(null);
          setLoading(false);

          return;

        }

        setLoading(true);

        try {

          const userProfile = await getUserProfile(
            currentUser.uid
          );

          setProfile(userProfile);

        } catch (error) {

          console.error(
            "Profile loading error:",
            error
          );

          setProfile(null);

        } finally {

          setLoading(false);

        }

      }

    );

    return () => unsubscribe();

  }, []);

  useEffect(() => {
    if (!user) return undefined;

    const unsubscribe = onValue(
      ref(realtimeDB, `userProfiles/${user.uid}`),
      (snapshot) => {
        setProfile(snapshot.exists() ? snapshot.val() : null);
      },
      (error) => {
        console.error("Profile subscription error:", error);
        setProfile(null);
      }
    );

    return () => unsubscribe();
  }, [user]);


  // ========================================
  // CREATE ACCOUNT
  // ========================================

  const createAccount = async (
    profileData,
    email,
    password
  ) => {

    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const userData = {

      ...profileData,

      email,

      createdAt: Date.now()

    };

    try {

      await saveUserProfile(
        result.user.uid,
        userData
      );

      setUser(result.user);

      setProfile(userData);

      return result;

    } catch (error) {

      await signOut(auth);

      throw error;

    }

  };


  // ========================================
  // STUDENT REGISTRATION
  // ========================================

  const register = async (
    name,
    email,
    password
  ) => {

    return createAccount({

      name,

      role: "student",

      photoURL: "",

      phoneNumber: "",

      phoneVerified: false,

      interests: []

    }, email, password);

  };


  // ========================================
  // COLLEGE REGISTRATION
  // ========================================

  const registerCollege = async (
    collegeName,
    contactName,
    email,
    password
  ) => {

    return createAccount({

      name: contactName,

      collegeName,

      role: "college",

      photoURL: "",

      phoneNumber: "",

      phoneVerified: false,

      interests: []

    }, email, password);

  };


  // ========================================
  // EMAIL LOGIN
  // ========================================

  const login = async (
    email,
    password,
    expectedRole = "student"
  ) => {

    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    try {

      const userProfile = await getUserProfile(
        result.user.uid
      );

      if (!userProfile) {

        const error = new Error(
          "User profile not found in Realtime Database."
        );

        error.code = "auth/profile-not-found";

        throw error;

      }

      if (userProfile.disabled === true) {

        const error = new Error(
          "This college account has been suspended."
        );

        error.code = "auth/account-disabled";

        throw error;

      }

      const actualRole = userProfile.role || "student";

      if (actualRole !== expectedRole) {

        const error = new Error(
          "This account belongs to another account type."
        );

        error.code = "auth/account-type-mismatch";

        throw error;

      }

      setProfile(userProfile);

      return result;

    } catch (error) {

      await signOut(auth);

      throw error;

    }

  };


  // ========================================
  // GOOGLE LOGIN / REGISTRATION
  // ========================================

  const googleLogin = async (
    expectedRole = "student"
  ) => {

    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account"
    });

    const result = await signInWithPopup(
      auth,
      provider
    );

    try {

      let userProfile = await getUserProfile(
        result.user.uid
      );

      // Existing user
      if (userProfile) {

        if (userProfile.disabled === true) {

          const error = new Error(
            "This account has been suspended."
          );

          error.code = "auth/account-disabled";

          throw error;

        }

        if (userProfile.role !== expectedRole) {

          const error = new Error(
            "Incorrect account type."
          );

          error.code = "auth/account-type-mismatch";

          throw error;

        }

      }

      // New Google user
      else {

        userProfile = {

          name: result.user.displayName || "",

          email: result.user.email || "",

          photoURL: result.user.photoURL || "",

          phoneNumber: result.user.phoneNumber || "",

          phoneVerified: false,

          role: expectedRole,

          interests: [],

          createdAt: Date.now()

        };

        await saveUserProfile(
          result.user.uid,
          userProfile
        );

      }

      setUser(result.user);

      setProfile(userProfile);

      return result;

    } catch (error) {

      await signOut(auth);

      throw error;

    }

  };


  // ========================================
  // FORGOT PASSWORD
  // ========================================

  const resetPassword = async (email) => {

    return sendPasswordResetEmail(
      auth,
      email
    );

  };


  // ========================================
  // LOGOUT
  // ========================================

  const logout = async () => {

    setProfile(null);

    setUser(null);

    return signOut(auth);

  };


  // ========================================
  // PROVIDER
  // ========================================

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


// ========================================
// AUTHENTICATION HOOK
// ========================================

export function useAuth() {

  return useContext(AuthContext);

}