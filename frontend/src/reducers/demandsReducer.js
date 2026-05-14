// ============================================================
// reducers/demandsReducer.js
// For DemandsPage — API-backed demands list
// ============================================================

export const DEMANDS_ACTIONS = {
  SET_USER: "SET_USER",
  FETCH_START: "FETCH_START",
  FETCH_SUCCESS: "FETCH_SUCCESS",
  FETCH_ERROR: "FETCH_ERROR",
  SET_DEMANDS_LIST: "SET_DEMANDS_LIST",
  ADD_DEMAND: "ADD_DEMAND",
  MARK_COMPLETED: "MARK_COMPLETED",
  DELETE_DEMAND: "DELETE_DEMAND",
  SHOW_FORM: "SHOW_FORM",
  HIDE_FORM: "HIDE_FORM",
  SET_FORM_FIELD: "SET_FORM_FIELD",
  SET_FORM_ERRORS: "SET_FORM_ERRORS",
  SET_SUCCESS_MSG: "SET_SUCCESS_MSG",
  SET_SUBMITTING: "SET_SUBMITTING",
  SET_API_ERROR: "SET_API_ERROR",
  SHOW_INFO: "SHOW_INFO",
  HIDE_INFO: "HIDE_INFO",
};

export const demandsInitialState = {
  demands: [],
  user: null,
  loading: true,
  showForm: false,
  infoDemand: null,
  formData: { items: "", vendor: "", who: "", date: "" },
  formErrors: {},
  successMsg: "",
  submitting: false,
  apiError: "",
};

export const demandsReducer = (state, action) => {
  switch (action.type) {
    case DEMANDS_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case DEMANDS_ACTIONS.FETCH_START:
      return { ...state, loading: true, apiError: "" };
    case DEMANDS_ACTIONS.FETCH_SUCCESS:
      return { ...state, loading: false, demands: action.payload };
    case DEMANDS_ACTIONS.SET_DEMANDS_LIST:
      return { ...state, demands: action.payload };
    case DEMANDS_ACTIONS.FETCH_ERROR:
      return { ...state, loading: false, apiError: action.payload };
    case DEMANDS_ACTIONS.ADD_DEMAND:
      return {
        ...state,
        demands: [...state.demands, action.payload],
        formData: { items: "", vendor: "", who: "", date: "" },
        formErrors: {},
        showForm: false,
        submitting: false,
        successMsg: `${action.payload.label} created successfully!`,
      };
    case DEMANDS_ACTIONS.MARK_COMPLETED:
      return {
        ...state,
        demands: state.demands.map((d) =>
          d._id === action.payload ? { ...d, status: "completed" } : d
        ),
      };
    case DEMANDS_ACTIONS.DELETE_DEMAND:
      return {
        ...state,
        demands: state.demands.filter((d) => d._id !== action.payload),
        infoDemand: state.infoDemand?._id === action.payload ? null : state.infoDemand,
      };
    case DEMANDS_ACTIONS.SHOW_FORM:
      return { ...state, showForm: true };
    case DEMANDS_ACTIONS.HIDE_FORM:
      return { ...state, showForm: false, formErrors: {} };
    case DEMANDS_ACTIONS.SET_FORM_FIELD: {
      const { name, value } = action.payload;
      return {
        ...state,
        formData: { ...state.formData, [name]: value },
        formErrors: { ...state.formErrors, [name]: "" },
      };
    }
    case DEMANDS_ACTIONS.SET_FORM_ERRORS:
      return { ...state, formErrors: action.payload };
    case DEMANDS_ACTIONS.SET_SUCCESS_MSG:
      return { ...state, successMsg: action.payload };
    case DEMANDS_ACTIONS.SET_SUBMITTING:
      return { ...state, submitting: action.payload };
    case DEMANDS_ACTIONS.SET_API_ERROR:
      return { ...state, apiError: action.payload };
    case DEMANDS_ACTIONS.SHOW_INFO:
      return { ...state, infoDemand: action.payload };
    case DEMANDS_ACTIONS.HIDE_INFO:
      return { ...state, infoDemand: null };
    default:
      return state;
  }
};
