import {
  Navigate,
  Routes,
  Route
} from "react-router-dom";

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

  const {
    user,
    profile,
    loading
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {

    return (
      <Navigate
        to="/college/login"
        replace
      />
    );

  }

  if (!profile) {

    return (
      <Navigate
        to="/college/login"
        replace
      />
    );

  }

  if (profile.role !== "college") {

    return (
      <Navigate
        to="/"
        replace
      />
    );

  }

  if (profile.disabled === true) {

    return (
      <main className="college-route-loading">

        <h2>Account suspended</h2>

        <p>
          Your college account has been suspended.
          Please contact the platform administrator.
        </p>

      </main>

    );

  }

  if (profile.status !== "approved") {

    return (

      <main className="college-route-loading">

        <h2>Approval pending</h2>

        <p>
          Your college registration has not yet
          been approved by the NammaEvents administrator.
        </p>

        <p>
          Please try again after approval.
        </p>

        <button
          onClick={() => window.location.href = "/college/login"}
        >
          Back to login
        </button>

      </main>

    );

  }

  return children;

}


// ========================================
// DEVELOPER ADMIN PROTECTION
// ========================================

function DeveloperRoute({ children }) {

  const {
    user,
    profile,
    loading
  } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {

    return (
      <Navigate
        to="/developer/login"
        replace
      />
    );

  }

  if (!profile) {

    return (

      <main className="college-route-loading">

        <h2>Profile unavailable</h2>

        <p>
          Your developer profile could not be found.
          Check that your Firebase Authentication UID
          matches the userProfiles database key.
        </p>

      </main>

    );

  }

  if (profile.role !== "developer") {

    return (

      <main className="college-route-loading">

        <h2>Access denied</h2>

        <p>
          This account is not authorized to access
          developer administration.
        </p>

      </main>

    );

  }

  if (profile.disabled === true) {

    return (

      <main className="college-route-loading">

        <h2>Account suspended</h2>

        <p>
          Developer access has been disabled.
        </p>

      </main>

    );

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


      {/* COLLEGE DASHBOARD */}

      <Route

        path="/admin"

        element={

          <CollegeRoute>

            <Admin />

          </CollegeRoute>

        }

      />


      {/* DEVELOPER DASHBOARD */}

      <Route

        path="/developer/admin"

        element={

          <DeveloperRoute>

            <DeveloperAdmin />

          </DeveloperRoute>

        }

      />


      {/* OLD DEVELOPER DASHBOARD URL */}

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

        element={
          <Navigate
            to="/"
            replace
          />
        }

      />

    </Routes>

  );

}

export default App;