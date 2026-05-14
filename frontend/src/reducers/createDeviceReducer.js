// ============================================================
// reducers/createDeviceReducer.js
// Shared reducer for CreateDCDC, CreateIMU, CreateINS pages
// Replaces multiple useState calls with a single useReducer
// ============================================================

export const CREATE_ACTIONS = {
  SET_FIELD: "SET_FIELD",
  SUBMIT_START: "SUBMIT_START",
  SUBMIT_SUCCESS: "SUBMIT_SUCCESS",
  SUBMIT_ERROR: "SUBMIT_ERROR",
  SET_LISTS: "SET_LISTS",
  RESET: "RESET",
};

export const createDeviceInitialState = (fields = {}) => ({
  fields,
  loading: false,
  error: "",
  successMsg: "",
  imuList: [],
  dcdcList: [],
});

export const createDeviceReducer = (state, action) => {
  switch (action.type) {
    case CREATE_ACTIONS.SET_FIELD:
      return {
        ...state,
        fields: { ...state.fields, [action.payload.key]: action.payload.value },
        error: "",
      };
    case CREATE_ACTIONS.SUBMIT_START:
      return { ...state, loading: true, error: "", successMsg: "" };
    case CREATE_ACTIONS.SUBMIT_SUCCESS:
      return { ...state, loading: false, successMsg: action.payload || "Created successfully." };
    case CREATE_ACTIONS.SUBMIT_ERROR:
      return { ...state, loading: false, error: action.payload || "An error occurred." };
    case CREATE_ACTIONS.SET_LISTS:
      return {
        ...state,
        imuList: action.payload.imuList ?? state.imuList,
        dcdcList: action.payload.dcdcList ?? state.dcdcList,
      };
    case CREATE_ACTIONS.RESET:
      return createDeviceInitialState(action.payload || state.fields);
    default:
      return state;
  }
};
