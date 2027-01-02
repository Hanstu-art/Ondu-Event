import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";

import {
  ref,
  get,
  onValue,
  set,
  update,
  serverTimestamp,
} from "firebase/database";

import {
  auth,
  realtimeDB,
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

  if (!snapshot.exists()) {
    return null;
  }

  const profile = snapshot.val();

  if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
    return profile;
  }

  if (profile.uid !== uid) {
    await update(userRef, { uid });
    return { ...profile, uid };
  }

  return profile;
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
    uid,
    updatedAt: serverTimestamp(),
  });
}


// ========================================
// CHECK ACCOUNT ACCESS
// ========================================

function validateAccount(profile, expectedRole) {
  if (!profile) {
    const error = new Error(
      "Your account profile could not be found."
    );

    error.code = "auth/profile-not-found";

    throw error;
  }

  // Prevent logging into the wrong account type.
  if (profile.role !== expectedRole) {
    const error = new Error(
      "This account belongs to another account type."
    );

    error.code = "auth/account-type-mismatch";

    throw error;
  }

  // Suspended college accounts.
  if (profile.disabled === true) {
    const error = new Error(
      "Your college account has been suspended. Contact the platform administrator."
    );

    error.code = "auth/account-disabled";

    throw error;
  }

  // College approval system.
  if (profile.role === "college") {
    if (profile.status === "pending" || !profile.status) {
      const error = new Error(
        "Your college application is awaiting developer approval."
      );

      error.code = "auth/college-pending";

      throw error;
    }

    if (profile.status === "rejected") {
      const error = new Error(
        "Your college application was rejected."
      );

      error.code = "auth/college-rejected";

      throw error;
    }

    if (profile.status !== "approved") {
      const error = new Error(
        "Your college account does not have access."
      );

      error.code = "auth/college-unavailable";

      throw error;
    }
  }

  return true;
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


  // ========================================
  // LIVE PROFILE SYNCHRONISATION
  // ========================================

  useEffect(() => {
    if (!user) return undefined;

    const unsubscribe = onValue(
      ref(
        realtimeDB,
        `userProfiles/${user.uid}`
      ),

      (snapshot) => {
        setProfile(
          snapshot.exists()
            ? snapshot.val()
            : null
        );
      },

      (error) => {
        console.error(
          "Profile subscription error:",
          error
        );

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
      uid: result.user.uid,
      email,
      createdAt: Date.now(),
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
    return createAccount(
      {
        name,

        role: "student",

        photoURL: "",

        phoneNumber: "",

        phoneVerified: false,

        interests: [],
      },

      email,
      password
    );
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
    return createAccount(
      {
        name: contactName,

        collegeName,

        role: "college",

        status: "pending",

        disabled: false,

        photoURL: "",

        phoneNumber: "",

        phoneVerified: false,

        interests: [],
      },

      email,
      password
    );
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

      validateAccount(
        userProfile,
        expectedRole
      );

      setProfile(userProfile);

      return result;
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  };


  // ========================================
  // GOOGLE LOGIN
  // ========================================

  const googleLogin = async (
    expectedRole = "student"
  ) => {
    // Google registration is currently student-only.
    if (expectedRole !== "student") {
      const error = new Error(
        "Google login is currently available for student accounts only."
      );

      error.code = "auth/unsupported-google-role";

      throw error;
    }

    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account",
    });

    const result = await signInWithPopup(
      auth,
      provider
    );

    try {
      let userProfile = await getUserProfile(
        result.user.uid
      );

      // Existing account.
      if (userProfile) {
        validateAccount(
          userProfile,
          expectedRole
        );
      }

      // New student account.
      else {
        userProfile = {
          name: result.user.displayName || "",

          email: result.user.email || "",

          photoURL: result.user.photoURL || "",

          phoneNumber: result.user.phoneNumber || "",

          phoneVerified: false,

          role: "student",

          interests: [],

          uid: result.user.uid,

          createdAt: Date.now(),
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
  // AUTHENTICATION CONTEXT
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
        logout,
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