// ============================================================
// hooks/useAuth.js — AUTH HOOK
// ============================================================
import { useReducer, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { authReducer, authInitialState, AUTH_ACTIONS } from "../reducers/authReducer";
import authService from "../services/authService";
import { setToken, clearToken } from "../utils/tokenUtils";

const useAuth = () => {
  const [state, dispatch] = useReducer(authReducer, authInitialState);
  const navigate = useNavigate();

  const login = useCallback(
    async (credentials) => {
      dispatch({ type: AUTH_ACTIONS.LOGIN_START });
      try {
        const res = await authService.login(credentials);
        const { token, role } = res.data;
        setToken(token);
        dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: { token, role } });
        // ✅ Fixed: all three roles redirect correctly
        if (role === "SuperAdmin") navigate("/super-admin");
        else if (role === "Admin") navigate("/admin");
        else navigate("/dashboard");
      } catch (err) {
        dispatch({
          type: AUTH_ACTIONS.LOGIN_ERROR,
          payload: err.response?.data?.message || "Login failed",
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

  return { ...state, login, logout };
};

export default useAuth;
