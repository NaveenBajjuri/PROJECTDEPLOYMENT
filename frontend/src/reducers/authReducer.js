// ============================================================
// reducers/authReducer.js — AUTH STATE REDUCER
// Manages login loading/success/error and logout
// ============================================================

import { getToken } from "../utils/tokenUtils";

export const AUTH_ACTIONS = {
  LOGIN_START: "LOGIN_START",
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  LOGIN_ERROR: "LOGIN_ERROR",
  LOGOUT: "LOGOUT",
};

export const authInitialState = {
  loading: false,
  error: null,
  token: getToken() || null,
  role: null,
};

export const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_START:
      return { ...state, loading: true, error: null };
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        loading: false,
        error: null,
        token: action.payload.token,
        role: action.payload.role,
      };
    case AUTH_ACTIONS.LOGIN_ERROR:
      return { ...state, loading: false, error: action.payload };
    case AUTH_ACTIONS.LOGOUT:
      return { ...authInitialState, token: null, role: null };
    default:
      return state;
  }
};
