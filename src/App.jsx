import React, { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import LoginCard from "./components/LoginCard";
import DashboardPage from "./components/dashboard/DashboardPage";
import { login, logout, tryRestoreSession } from "./auth";

function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);

  // Reload: silently restore the session from the httpOnly refresh cookie.
  useEffect(() => {
    tryRestoreSession().then(setIsAuthenticated);
  }, []);

  useEffect(() => {
    if (retryAfterSeconds <= 0) return undefined;
    const timer = window.setInterval(() => {
      setRetryAfterSeconds((prev) => {
        if (prev <= 1) {
          setErrorMessage("");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAfterSeconds]);

  const handleLoginSubmit = async ({ email, password }) => {
    if (isSigningIn || retryAfterSeconds > 0) return;
    setIsSigningIn(true);
    setErrorMessage("");
    try {
      await login(email.trim(), password);
      setRetryAfterSeconds(0);
      setIsAuthenticated(true);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err.retryAfterSeconds > 0) {
        setRetryAfterSeconds(err.retryAfterSeconds);
      }
      setErrorMessage(err.message || "Email atau password salah.");
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setIsAuthenticated(false);
    setErrorMessage("");
    setRetryAfterSeconds(0);
    navigate("/login");
  };

  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginCard
              onSubmit={handleLoginSubmit}
              errorMessage={errorMessage}
              isSubmitting={isSigningIn}
              retryAfterSeconds={retryAfterSeconds}
            />
          )
        }
      />

      <Route
        path="/dashboard/*"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated}>
            <main className="dashboard-page">
              <DashboardPage onLogout={handleLogout} />
            </main>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

export default App;
