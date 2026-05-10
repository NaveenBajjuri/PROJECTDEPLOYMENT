// ============================================================
// context/NotificationContext.js — GLOBAL NOTIFICATION PROVIDER
// Provides toast-style success/error/info messages app-wide
// without prop drilling.  Usage: const { notify } = useNotification()
// ============================================================

import React, { createContext, useContext, useReducer, useCallback, useMemo } from "react";

const NotificationContext = createContext(null);

// ─── Reducer ─────────────────────────────────────────────────
const NOTIF_ACTIONS = {
  SHOW: "SHOW",
  HIDE: "HIDE",
};

const notifReducer = (state, action) => {
  switch (action.type) {
    case NOTIF_ACTIONS.SHOW:
      return { visible: true, message: action.payload.message, type: action.payload.type };
    case NOTIF_ACTIONS.HIDE:
      return { ...state, visible: false };
    default:
      return state;
  }
};

const initialState = { visible: false, message: "", type: "success" }; // type: "success"|"error"|"info"

// ─── Provider ─────────────────────────────────────────────────
export const NotificationProvider = ({ children }) => {
  const [state, dispatch] = useReducer(notifReducer, initialState);

  const notify = useCallback((message, type = "success", duration = 3000) => {
    dispatch({ type: NOTIF_ACTIONS.SHOW, payload: { message, type } });
    setTimeout(() => dispatch({ type: NOTIF_ACTIONS.HIDE }), duration);
  }, []);

  const value = useMemo(() => ({ ...state, notify }), [state, notify]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {/* Global Toast UI */}
      {state.visible && (
        <div
          className={`fixed bottom-6 right-6 z-[9999] px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-semibold
            transition-all duration-300 max-w-xs
            ${state.type === "success" ? "bg-green-600" : state.type === "error" ? "bg-red-600" : "bg-blue-700"}`}
        >
          {state.type === "success" ? "✅ " : state.type === "error" ? "❌ " : "ℹ️ "}
          {state.message}
        </div>
      )}
    </NotificationContext.Provider>
  );
};

// ─── Custom Hook ──────────────────────────────────────────────
export const useNotification = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotification must be used within a NotificationProvider");
  return ctx;
};

export default NotificationContext;
