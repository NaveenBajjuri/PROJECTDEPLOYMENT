// ============================================================
// reducers/asyncReducer.js — GENERIC ASYNC STATE REDUCER
// Provides a reusable pattern for loading/success/error states
// ============================================================

/**
 * Initial state shape for any async data fetch
 */
export const asyncInitialState = {
  data: null,
  loading: false,
  error: null,
};

/**
 * Action types for async operations
 */
export const ASYNC_ACTIONS = {
  FETCH_START: "FETCH_START",
  FETCH_SUCCESS: "FETCH_SUCCESS",
  FETCH_ERROR: "FETCH_ERROR",
  RESET: "RESET",
};

/**
 * Generic async reducer — handles loading/success/error for a single data field
 */
export const asyncReducer = (state = asyncInitialState, action) => {
  switch (action.type) {
    case ASYNC_ACTIONS.FETCH_START:
      return { ...state, loading: true, error: null };
    case ASYNC_ACTIONS.FETCH_SUCCESS:
      return { loading: false, error: null, data: action.payload };
    case ASYNC_ACTIONS.FETCH_ERROR:
      return { ...state, loading: false, error: action.payload };
    case ASYNC_ACTIONS.RESET:
      return asyncInitialState;
    default:
      return state;
  }
};
