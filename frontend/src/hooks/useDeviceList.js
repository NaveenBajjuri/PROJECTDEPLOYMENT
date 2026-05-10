// ============================================================
// hooks/useDeviceList.js — SHARED DEVICE LIST HOOK
// Encapsulates fetch, delete, search, and sidebar state
// Used by INSPage, DCDCPage, IMUPage
// ============================================================

import { useReducer, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  deviceListReducer,
  deviceListInitialState,
  DEVICE_LIST_ACTIONS,
} from "../reducers/deviceListReducer";
import { profileService } from "../services/profileService";
import { MODULE_ROUTES } from "../constants";
import { clearToken } from "../utils/tokenUtils";

/**
 * @param {Function} fetchFn  - service.getAll() call
 * @param {Function} deleteFn - service.delete(id) call
 * @param {string}   module   - current module key (e.g. "ins")
 */
const useDeviceList = (fetchFn, deleteFn, module) => {
  const [state, dispatch] = useReducer(deviceListReducer, deviceListInitialState);
  const navigate = useNavigate();

  // Fetch device list and current user on mount
  useEffect(() => {
    fetchList();
    profileService
      .getMe()
      .then((res) => dispatch({ type: DEVICE_LIST_ACTIONS.SET_USER, payload: res.data }))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchList = useCallback(async () => {
    dispatch({ type: DEVICE_LIST_ACTIONS.FETCH_START });
    try {
      const res = await fetchFn();
      dispatch({ type: DEVICE_LIST_ACTIONS.FETCH_SUCCESS, payload: res.data });
    } catch (err) {
      dispatch({
        type: DEVICE_LIST_ACTIONS.FETCH_ERROR,
        payload: "Failed to load data. Please login again.",
      });
    }
  }, [fetchFn]);

  const handleDelete = useCallback(async () => {
    if (!state.deleteId) return;
    dispatch({ type: DEVICE_LIST_ACTIONS.DELETE_START });
    try {
      await deleteFn(state.deleteId);
      dispatch({ type: DEVICE_LIST_ACTIONS.DELETE_SUCCESS });
      setTimeout(() => dispatch({ type: DEVICE_LIST_ACTIONS.CANCEL_DELETE }), 1500);
    } catch {
      dispatch({ type: DEVICE_LIST_ACTIONS.DELETE_ERROR });
    }
  }, [state.deleteId, deleteFn]);

  const handleModuleClick = useCallback(
    (mod) => {
      if (mod === module) return;
      navigate(MODULE_ROUTES[mod] || "/dashboard");
    },
    [module, navigate]
  );

  const handleLogout = useCallback(() => {
    clearToken();
    navigate("/");
  }, [navigate]);

  return {
    ...state,
    dispatch,
    fetchList,
    handleDelete,
    handleModuleClick,
    handleLogout,
  };
};

export default useDeviceList;
