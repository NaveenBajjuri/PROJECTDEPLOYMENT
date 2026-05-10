// ============================================================
// reducers/formReducer.js — FORM STATE REDUCER
// Generic reducer for form state: values, submitting, errors
// ============================================================

export const FORM_ACTIONS = {
  SET_FIELD: "SET_FIELD",
  SET_FIELDS: "SET_FIELDS",
  SUBMIT_START: "SUBMIT_START",
  SUBMIT_SUCCESS: "SUBMIT_SUCCESS",
  SUBMIT_ERROR: "SUBMIT_ERROR",
  RESET: "RESET",
};

/**
 * Create initial state for a form
 * @param {Object} fields - default field values
 */
export const createFormInitialState = (fields = {}) => ({
  fields,
  submitting: false,
  success: "",
  error: "",
});

export const formReducer = (state, action) => {
  switch (action.type) {
    case FORM_ACTIONS.SET_FIELD:
      return { ...state, fields: { ...state.fields, [action.payload.key]: action.payload.value } };
    case FORM_ACTIONS.SET_FIELDS:
      return { ...state, fields: { ...state.fields, ...action.payload } };
    case FORM_ACTIONS.SUBMIT_START:
      return { ...state, submitting: true, success: "", error: "" };
    case FORM_ACTIONS.SUBMIT_SUCCESS:
      return { ...state, submitting: false, success: action.payload || "Saved successfully." };
    case FORM_ACTIONS.SUBMIT_ERROR:
      return { ...state, submitting: false, error: action.payload || "An error occurred." };
    case FORM_ACTIONS.RESET:
      return createFormInitialState(action.payload || state.fields);
    default:
      return state;
  }
};
