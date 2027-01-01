import { Navigate, Routes, Route } from "react-router-dom";

import { useAuth } from "./context/AuthContext";

import Home from "./pages/home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CollegeRegister from "./pages/CollegeRegister";
import Admin from "./pages/admin";
import DeveloperAdmin from "./pages/DeveloperAdmin";
import Events from "./pages/Events";


// ========================================
// LOADING SCREEN
// ========================================

function LoadingScreen() {
  return (
    <main className="college-route-loading">
      <h2>NammaEvents</h2>
      <p>Verifying your account...</p>
    </main>
  );
}


// ========================================
// COLLEGE ADMIN PROTECTION
// ========================================

function CollegeRoute({ children }) {

  const { user, profile, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/college/login" replace />;
  }

  if (!profile || profile.role !== "college") {
    return <Navigate to="/" replace />;
  }

  if (profile.disabled === true) {
    return <Navigate to="/" replace />;
  }

  return children;
}


// ========================================
// DEVELOPER ADMIN PROTECTION
// ========================================

function DeveloperRoute({ children }) {

  const { user, profile, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  // Not logged in
  if (!user) {
    return (
      <Navigate
        to="/developer/login"
        replace
      />
    );
  }

  // Profile unavailable
  if (!profile) {
    return <Navigate to="/" replace />;
  }

  // Only developer accounts allowed
  if (profile.role !== "developer") {
    return <Navigate to="/" replace />;
  }

  return children;
}


// ========================================
// MAIN APPLICATION
// ========================================

function App() {

  return (

    <Routes>

      {/* HOME */}

      <Route
        path="/"
        element={<Home />}
      />


      {/* EVENTS */}

      <Route
        path="/events"
        element={<Events />}
      />


      {/* STUDENT LOGIN */}

      <Route
        path="/login"
        element={<Login />}
      />


      {/* COLLEGE LOGIN */}

      <Route
        path="/college/login"
        element={<Login />}
      />


      {/* DEVELOPER LOGIN */}

      <Route
        path="/developer/login"
        element={<Login />}
      />


      {/* STUDENT REGISTRATION */}

      <Route
        path="/register"
        element={<Register />}
      />


      {/* COLLEGE REGISTRATION */}

      <Route
        path="/college/register"
        element={<CollegeRegister />}
      />


      {/* COLLEGE ADMIN */}

      <Route
        path="/admin"
        element={
          <CollegeRoute>
            <Admin />
          </CollegeRoute>
        }
      />


      {/* DEVELOPER ADMIN */}

      <Route
        path="/developer/admin"
        element={
          <DeveloperRoute>
            <DeveloperAdmin />
          </DeveloperRoute>
        }
      />


      {/* OLD DEVELOPER ADMIN URL */}

      <Route
        path="/DeveloperAdmin"
        element={
          <DeveloperRoute>
            <DeveloperAdmin />
          </DeveloperRoute>
        }
      />


      {/* INVALID URL */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>

  );

}


export default App;