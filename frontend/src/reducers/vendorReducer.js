// ============================================================
// reducers/vendorReducer.js
// Covers VendorPage and VendorDetail
// ============================================================

// -- VendorPage -----------------------------------------------
export const VENDOR_ACTIONS = {
  SET_USER: "SET_USER",
  SET_VENDORS: "SET_VENDORS",
  FETCH_START: "FETCH_START",
  FETCH_ERROR: "FETCH_ERROR",
  ADD_VENDOR: "ADD_VENDOR",
  DELETE_VENDOR: "DELETE_VENDOR",
  SET_SEARCH: "SET_SEARCH",
  SHOW_FORM: "SHOW_FORM",
  HIDE_FORM: "HIDE_FORM",
  SET_FORM_FIELD: "SET_FORM_FIELD",
  SET_FORM_ERRORS: "SET_FORM_ERRORS",
  SET_CREATED_VENDOR: "SET_CREATED_VENDOR",
  CONFIRM_DELETE: "CONFIRM_DELETE",
  CANCEL_DELETE: "CANCEL_DELETE",
  DELETE_START: "DELETE_START",
  DELETE_SUCCESS: "DELETE_SUCCESS",
  SET_SUBMITTING: "SET_SUBMITTING",
  SET_API_ERROR: "SET_API_ERROR",
};

const EMPTY_FORM = { name: "", gstNo: "", location: "", mobileNo: "", email: "" };

export const vendorInitialState = {
  vendors: [],
  search: "",
  user: null,
  loading: true,
  showForm: false,
  formData: EMPTY_FORM,
  formErrors: {},
  createdVendor: null,
  deleteId: null,
  deleting: false,
  deleteMsg: "",
  submitting: false,
  apiError: "",
};

export const vendorReducer = (state, action) => {
  switch (action.type) {
    case VENDOR_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case VENDOR_ACTIONS.FETCH_START:
      return { ...state, loading: true, apiError: "" };
    case VENDOR_ACTIONS.SET_VENDORS:
      return { ...state, vendors: action.payload, loading: false };
    case VENDOR_ACTIONS.FETCH_ERROR:
      return { ...state, loading: false, apiError: action.payload };
    case VENDOR_ACTIONS.ADD_VENDOR:
      return {
        ...state,
        vendors: [action.payload, ...state.vendors],
        createdVendor: action.payload,
        formData: EMPTY_FORM,
        formErrors: {},
        showForm: false,
        submitting: false,
      };
    case VENDOR_ACTIONS.DELETE_VENDOR:
      return { ...state, vendors: state.vendors.filter((v) => v._id !== action.payload) };
    case VENDOR_ACTIONS.SET_SEARCH:
      return { ...state, search: action.payload };
    case VENDOR_ACTIONS.SHOW_FORM:
      return { ...state, showForm: true, createdVendor: null };
    case VENDOR_ACTIONS.HIDE_FORM:
      return { ...state, showForm: false, formData: EMPTY_FORM, formErrors: {} };
    case VENDOR_ACTIONS.SET_FORM_FIELD: {
      const { name, value } = action.payload;
      return {
        ...state,
        formData: { ...state.formData, [name]: value },
        formErrors: { ...state.formErrors, [name]: "" },
      };
    }
    case VENDOR_ACTIONS.SET_FORM_ERRORS:
      return { ...state, formErrors: action.payload };
    case VENDOR_ACTIONS.SET_CREATED_VENDOR:
      return { ...state, createdVendor: action.payload };
    case VENDOR_ACTIONS.CONFIRM_DELETE:
      return { ...state, deleteId: action.payload, deleteMsg: "" };
    case VENDOR_ACTIONS.CANCEL_DELETE:
      return { ...state, deleteId: null, deleteMsg: "" };
    case VENDOR_ACTIONS.DELETE_START:
      return { ...state, deleting: true };
    case VENDOR_ACTIONS.DELETE_SUCCESS:
      return {
        ...state,
        deleting: false,
        deleteMsg: "OK Vendor deleted successfully.",
        vendors: state.vendors.filter((v) => v._id !== state.deleteId),
        deleteId: null,
      };
    case VENDOR_ACTIONS.SET_SUBMITTING:
      return { ...state, submitting: action.payload };
    case VENDOR_ACTIONS.SET_API_ERROR:
      return { ...state, apiError: action.payload };
    default:
      return state;
  }
};

// -- VendorDetail ---------------------------------------------
export const VENDOR_DETAIL_ACTIONS = {
  SET_USER: "SET_USER",
  SET_VENDOR: "SET_VENDOR",
  SET_LOADING: "SET_LOADING",
  SET_API_ERROR: "SET_API_ERROR",
  CONFIRM_DELETE: "CONFIRM_DELETE",
  CANCEL_DELETE: "CANCEL_DELETE",
  DELETE_START: "DELETE_START",
};

export const vendorDetailInitialState = {
  vendor: null,
  loading: true,
  user: null,
  showDeleteModal: false,
  deleting: false,
  apiError: "",
};

export const vendorDetailReducer = (state, action) => {
  switch (action.type) {
    case VENDOR_DETAIL_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case VENDOR_DETAIL_ACTIONS.SET_VENDOR:
      return { ...state, vendor: action.payload, loading: false };
    case VENDOR_DETAIL_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    case VENDOR_DETAIL_ACTIONS.SET_API_ERROR:
      return { ...state, apiError: action.payload, loading: false };
    case VENDOR_DETAIL_ACTIONS.CONFIRM_DELETE:
      return { ...state, showDeleteModal: true };
    case VENDOR_DETAIL_ACTIONS.CANCEL_DELETE:
      return { ...state, showDeleteModal: false, deleting: false };
    case VENDOR_DETAIL_ACTIONS.DELETE_START:
      return { ...state, deleting: true };
    default:
      return state;
  }
};
