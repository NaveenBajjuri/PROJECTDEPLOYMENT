// ============================================================
// context/AuthContext.js — GLOBAL AUTH STATE PROVIDER
// ============================================================
import React, { createContext, useContext, useReducer, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { authReducer, authInitialState, AUTH_ACTIONS } from "../reducers/authReducer";
import authService from "../services/authService";
import { setToken, clearToken, getRoleFromToken } from "../utils/tokenUtils";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(authReducer, {
    ...authInitialState,
    role: getRoleFromToken(),
  });

  const login = useCallback(
    async (credentials) => {
      dispatch({ type: AUTH_ACTIONS.LOGIN_START });
      try {
        const res = await authService.login(credentials);
        const { token, role } = res.data;
        setToken(token);
        dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: { token, role } });
        // ✅ Fixed: SuperAdmin now redirects correctly
        if (role === "SuperAdmin") navigate("/super-admin");
        else if (role === "Admin") navigate("/admin");
        else navigate("/dashboard");
      } catch (err) {
        dispatch({
          type: AUTH_ACTIONS.LOGIN_ERROR,
          payload: err.response?.data?.message || "Login failed. Please check your credentials.",
        });
      }
    },
    [navigate]
  );

  const logout = useCallback(() => {
    clearToken();
    dispatch({ type: AUTH_ACTIONS.LOGOUT });
    navigate("/");
  }, [navigate]);

  const value = useMemo(
    () => ({
      ...state,
      login,
      logout,
      isAdmin: state.role === "Admin",
      isSuperAdmin: state.role === "SuperAdmin",
    }),
    [state, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within an AuthProvider");
  return ctx;
};

export default AuthContext;
