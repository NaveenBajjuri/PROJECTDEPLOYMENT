// ============================================================
// reducers/deviceListReducer.js — DEVICE LIST STATE REDUCER
// Shared reducer for INS, DCDC, IMU list pages
// Manages: list data, search, loading, delete modal, errors
// ============================================================

export const DEVICE_LIST_ACTIONS = {
  FETCH_START: "FETCH_START",
  FETCH_SUCCESS: "FETCH_SUCCESS",
  FETCH_ERROR: "FETCH_ERROR",
  SET_SEARCH: "SET_SEARCH",
  SET_USER: "SET_USER",
  CONFIRM_DELETE: "CONFIRM_DELETE",
  CANCEL_DELETE: "CANCEL_DELETE",
  DELETE_START: "DELETE_START",
  DELETE_SUCCESS: "DELETE_SUCCESS",
  DELETE_ERROR: "DELETE_ERROR",
  SET_PDF_LOADING: "SET_PDF_LOADING",
  TOGGLE_SIDEBAR: "TOGGLE_SIDEBAR",
};

export const deviceListInitialState = {
  list: [],
  loading: true,
  error: "",
  search: "",
  user: null,
  deleteId: null,
  deleting: false,
  deleteMsg: "",
  pdfLoading: null,
  sidebarOpen: true,
};

export const deviceListReducer = (state, action) => {
  switch (action.type) {
    case DEVICE_LIST_ACTIONS.FETCH_START:
      return { ...state, loading: true, error: "" };
    case DEVICE_LIST_ACTIONS.FETCH_SUCCESS:
      return { ...state, loading: false, list: action.payload };
    case DEVICE_LIST_ACTIONS.FETCH_ERROR:
      return { ...state, loading: false, error: action.payload };
    case DEVICE_LIST_ACTIONS.SET_SEARCH:
      return { ...state, search: action.payload };
    case DEVICE_LIST_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case DEVICE_LIST_ACTIONS.CONFIRM_DELETE:
      return { ...state, deleteId: action.payload, deleteMsg: "" };
    case DEVICE_LIST_ACTIONS.CANCEL_DELETE:
      return { ...state, deleteId: null, deleteMsg: "" };
    case DEVICE_LIST_ACTIONS.DELETE_START:
      return { ...state, deleting: true };
    case DEVICE_LIST_ACTIONS.DELETE_SUCCESS:
      return {
        ...state,
        deleting: false,
        deleteMsg: "✅ Deleted successfully.",
        list: state.list.filter((item) => item._id !== state.deleteId),
      };
    case DEVICE_LIST_ACTIONS.DELETE_ERROR:
      return { ...state, deleting: false, deleteMsg: "❌ Failed to delete. Please try again." };
    case DEVICE_LIST_ACTIONS.SET_PDF_LOADING:
      return { ...state, pdfLoading: action.payload };
    case DEVICE_LIST_ACTIONS.TOGGLE_SIDEBAR:
      return { ...state, sidebarOpen: !state.sidebarOpen };
    default:
      return state;
  }
};
