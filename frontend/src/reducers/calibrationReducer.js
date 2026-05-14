// ============================================================
// reducers/calibrationReducer.js — CalibrationPage state
// ============================================================

export const CAL_ACTIONS = {
  SET_USER: "SET_USER",
  SET_INS_LIST: "SET_INS_LIST",
  SET_LOADING_INS: "SET_LOADING_INS",
  SET_SELECTED_INS: "SET_SELECTED_INS",
  SET_INS_DETAIL: "SET_INS_DETAIL",
  SET_LOADING_DETAIL: "SET_LOADING_DETAIL",
  SET_X_AXIS: "SET_X_AXIS",
  SET_Y_AXIS: "SET_Y_AXIS",
  SET_CHART_DATA: "SET_CHART_DATA",
  SET_PDF_LOADING: "SET_PDF_LOADING",
  SET_API_ERROR: "SET_API_ERROR",
};

export const calibrationInitialState = {
  user: null,
  insList: [],
  loadingINS: true,
  selectedINSId: "",
  insDetail: null,
  loadingDetail: false,
  xAxis: { setName: "", colNo: "" },
  yAxis: { setName: "", colNo: "" },
  chartData: [],
  pdfLoading: false,
  apiError: "",
};

export const calibrationReducer = (state, action) => {
  switch (action.type) {
    case CAL_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case CAL_ACTIONS.SET_INS_LIST:
      return { ...state, insList: action.payload, loadingINS: false };
    case CAL_ACTIONS.SET_LOADING_INS:
      return { ...state, loadingINS: action.payload };
    case CAL_ACTIONS.SET_SELECTED_INS:
      return { ...state, selectedINSId: action.payload };
    case CAL_ACTIONS.SET_INS_DETAIL:
      return { ...state, insDetail: action.payload, loadingDetail: false };
    case CAL_ACTIONS.SET_LOADING_DETAIL:
      return { ...state, loadingDetail: action.payload };
    case CAL_ACTIONS.SET_X_AXIS:
      return { ...state, xAxis: { ...state.xAxis, ...action.payload } };
    case CAL_ACTIONS.SET_Y_AXIS:
      return { ...state, yAxis: { ...state.yAxis, ...action.payload } };
    case CAL_ACTIONS.SET_CHART_DATA:
      return { ...state, chartData: action.payload };
    case CAL_ACTIONS.SET_PDF_LOADING:
      return { ...state, pdfLoading: action.payload };
    case CAL_ACTIONS.SET_API_ERROR:
      return { ...state, apiError: action.payload };
    default:
      return state;
  }
};
