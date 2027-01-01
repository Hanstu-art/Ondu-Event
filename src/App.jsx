import { Navigate, Routes, Route } from "react-router-dom";

import { useAuth } from "./context/AuthContext";
import Home from "./pages/home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CollegeRegister from "./pages/CollegeRegister";
import Admin from "./pages/admin";
import DeveloperAdmin from "./pages/DeveloperAdmin";
import Events from "./pages/Events";

function CollegeRoute({ children }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <main aria-busy="true" className="college-route-loading">Loading...</main>;
  }

  if (!user) {
    return <Navigate to="/college/login" replace />;
  }

  if (profile?.role !== "college" || profile.disabled === true) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function DeveloperRoute({ children }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <main aria-busy="true" className="college-route-loading">Loading...</main>;
  }

  if (!user) {
    return <Navigate to="/developer/login" replace />;
  }

  if (profile?.role !== "developer") {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/events" element={<Events />} />
      <Route path="/login" element={<Login />} />
      <Route path="/college/login" element={<Login />} />
      <Route path="/developer/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/DeveloperAdmin" element={<DeveloperAdmin />} />
      <Route path="/college/register" element={<CollegeRegister />} />
      <Route
        path="/admin"
        element={
          <CollegeRoute>
            <Admin />
          </CollegeRoute>
        }
      />
      <Route
        path="/developer/admin"
        element={
          <DeveloperRoute>
            <DeveloperAdmin />
          </DeveloperRoute>
        }
      />
    </Routes>
  );
}

export default App;