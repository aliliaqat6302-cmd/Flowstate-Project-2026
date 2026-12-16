import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from "react";
import { api } from "@/api/client";
import { queryClientInstance } from "@/lib/query-client";

const AuthContext = createContext(null);

// `isLoadingPublicSettings` / `appPublicSettings` / `checkAppState` are kept
// in the context shape for compatibility with existing consumers (App.jsx,
// ProtectedRoute.jsx), but this self-hosted backend is single-app, so there
// are no per-app public settings to fetch anymore — that step is a no-op.
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isLoadingPublicSettings, setIsLoadingPublicSettings] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [appPublicSettings] = useState(null);
  const authRequest = useRef(0);

  const checkUserAuth = useCallback(async () => {
    const request = ++authRequest.current;
    setIsLoadingAuth(true);
    setAuthError(null);

    if (!api.auth.isAuthenticated()) {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoadingAuth(false);
      setAuthChecked(true);
      return;
    }

    try {
      const currentUser = await api.auth.me();
      if (authRequest.current !== request) return;
      setUser(currentUser);
      setIsAuthenticated(true);
    } catch (error) {
      if (authRequest.current !== request) return;
      setUser(null);
      setIsAuthenticated(false);
      if (error.status === 401 || error.status === 403) {
        api.auth.setToken(null);
        setAuthError({ type: "auth_required", message: "Authentication required" });
      }
    } finally {
      if (authRequest.current === request) {
        setIsLoadingAuth(false);
        setAuthChecked(true);
      }
    }
  }, []);

  // Kept for API compatibility with App.jsx; on this backend there's no
  // separate "app state" to check, so it just runs the user auth check.
  const checkAppState = useCallback(() => checkUserAuth(), [checkUserAuth]);

  useEffect(() => {
    checkUserAuth();
  }, [checkUserAuth]);

  const login = async (email, password) => {
    const { user: signedInUser } = await api.auth.loginViaEmailPassword(email, password);
    authRequest.current++;
    queryClientInstance.clear();
    setUser(signedInUser);
    setIsAuthenticated(true);
    setAuthError(null);
    setIsLoadingAuth(false);
    setAuthChecked(true);
  };

  const updateProfile = async (name) => {
    const request = authRequest.current;
    const profile = await api.auth.updateProfile(name);
    if (authRequest.current === request) setUser(profile);
    return profile;
  };

  const logout = (shouldRedirect = true) => {
    authRequest.current++;
    setIsLoadingAuth(false);
    setAuthChecked(true);
    setUser(null);
    setIsAuthenticated(false);
    api.auth.logout(shouldRedirect ? window.location.href : undefined);
  };

  const navigateToLogin = () => {
    api.auth.redirectToLogin();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoadingAuth,
        isLoadingPublicSettings,
        authError,
        appPublicSettings,
        authChecked,
        login,
        logout,
        navigateToLogin,
        checkUserAuth,
        updateProfile,
        checkAppState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
