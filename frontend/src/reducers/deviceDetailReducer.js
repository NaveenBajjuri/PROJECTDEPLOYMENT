// ============================================================
// reducers/deviceDetailReducer.js
// Shared reducer for DCDCDetail, IMUDetail, INSDetail pages
// Replaces multiple useState calls with a single useReducer
// ============================================================

export const DETAIL_ACTIONS = {
  SET_DEVICE: "SET_DEVICE",
  SET_LOADING: "SET_LOADING",
  SET_USER: "SET_USER",
  SET_SAVE_CAL_MSG: "SET_SAVE_CAL_MSG",
  SET_ACTIVE_SET: "SET_ACTIVE_SET",
  SET_EDIT_READINGS: "SET_EDIT_READINGS",
  SET_SAVING: "SET_SAVING",
  SET_ADDING_SET: "SET_ADDING_SET",
  SET_MSG: "SET_MSG",
  SET_ACTIVE_TAB: "SET_ACTIVE_TAB",
  CONFIRM_DELETE: "CONFIRM_DELETE",
  CANCEL_DELETE: "CANCEL_DELETE",
  DELETE_START: "DELETE_START",
  DELETE_SUCCESS: "DELETE_SUCCESS",
  DELETE_ERROR: "DELETE_ERROR",
  SET_PDF_GENERATING: "SET_PDF_GENERATING",
  SET_SHOW_UPLOAD: "SET_SHOW_UPLOAD",
  SET_UPLOAD_FILES: "SET_UPLOAD_FILES",
  SET_UPLOADING: "SET_UPLOADING",
  SET_UPLOAD_MSG: "SET_UPLOAD_MSG",
  SET_UPLOAD_DATES: "SET_UPLOAD_DATES",
  SET_HIGHLIGHT_VALUE: "SET_HIGHLIGHT_VALUE",
  SET_FILTER_AXIS: "SET_FILTER_AXIS",
  SET_AXIS_CONFIGS: "SET_AXIS_CONFIGS",
  // INS-specific
  SET_SHOW_IMPORT_SET: "SET_SHOW_IMPORT_SET",
  SET_IMPORT_SET_FILES: "SET_IMPORT_SET_FILES",
  SET_IMPORT_SET_DATA: "SET_IMPORT_SET_DATA",
  SET_IMPORT_SET_MSG: "SET_IMPORT_SET_MSG",
  SET_ANN_LOADING: "SET_ANN_LOADING",
  SET_ANN_ERROR: "SET_ANN_ERROR",
  SET_EXPANDED_FILE_KEY: "SET_EXPANDED_FILE_KEY",
  SET_SAVED_SETS: "SET_SAVED_SETS",
  SET_OUTPUT_DATA: "SET_OUTPUT_DATA",
  SET_ACTIVE_OUTPUT_SET: "SET_ACTIVE_OUTPUT_SET",
  SET_ACTIVE_IMPORT_SET: "SET_ACTIVE_IMPORT_SET",
  SET_CHART_DATA: "SET_CHART_DATA",
  SET_PDF_LOADING: "SET_PDF_LOADING",
};

const loadFromStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};

export const deviceDetailInitialState = {
  device: null,
  loading: true,
  user: null,
  saveCalMsg: { text: "", ok: false },
  activeSet: 0,
  editReadings: [],
  saving: false,
  addingSet: false,
  msg: "",
  activeTab: "table",
  showDeleteModal: false,
  deleting: false,
  pdfGenerating: false,
  // Upload
  showUploadPanel: false,
  uploadFiles: [],
  uploading: false,
  uploadMsg: "",
  uploadDates: {},
  // Highlight / filter
  highlightValue: "",
  filterAxis: "",
  axisConfigs: null,
  // INS-specific
  showImportSetPanel: false,
  importSetFiles: [],
  importSetData: [],
  importSetMsg: "",
  annLoading: false,
  annError: null,
  expandedFileKey: null,
  savedSets: {},
  outputData: [],
  activeOutputSet: 0,
  activeImportSet: 0,
  chartData: [],
  pdfLoading: false,
};

export const deviceDetailReducer = (state, action) => {
  switch (action.type) {
    case DETAIL_ACTIONS.SET_DEVICE:
      return { ...state, device: action.payload, loading: false };
    case DETAIL_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    case DETAIL_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case DETAIL_ACTIONS.SET_SAVE_CAL_MSG:
      return { ...state, saveCalMsg: action.payload };
    case DETAIL_ACTIONS.SET_ACTIVE_SET:
      return { ...state, activeSet: action.payload };
    case DETAIL_ACTIONS.SET_EDIT_READINGS:
      return { ...state, editReadings: action.payload };
    case DETAIL_ACTIONS.SET_SAVING:
      return { ...state, saving: action.payload };
    case DETAIL_ACTIONS.SET_ADDING_SET:
      return { ...state, addingSet: action.payload };
    case DETAIL_ACTIONS.SET_MSG:
      return { ...state, msg: action.payload };
    case DETAIL_ACTIONS.SET_ACTIVE_TAB:
      return { ...state, activeTab: action.payload };
    case DETAIL_ACTIONS.CONFIRM_DELETE:
      return { ...state, showDeleteModal: true };
    case DETAIL_ACTIONS.CANCEL_DELETE:
      return { ...state, showDeleteModal: false, deleting: false };
    case DETAIL_ACTIONS.DELETE_START:
      return { ...state, deleting: true };
    case DETAIL_ACTIONS.DELETE_SUCCESS:
      return { ...state, deleting: false, showDeleteModal: false };
    case DETAIL_ACTIONS.DELETE_ERROR:
      return { ...state, deleting: false };
    case DETAIL_ACTIONS.SET_PDF_GENERATING:
      return { ...state, pdfGenerating: action.payload };
    case DETAIL_ACTIONS.SET_SHOW_UPLOAD:
      return { ...state, showUploadPanel: action.payload };
    case DETAIL_ACTIONS.SET_UPLOAD_FILES:
      return { ...state, uploadFiles: action.payload };
    case DETAIL_ACTIONS.SET_UPLOADING:
      return { ...state, uploading: action.payload };
    case DETAIL_ACTIONS.SET_UPLOAD_MSG:
      return { ...state, uploadMsg: action.payload };
    case DETAIL_ACTIONS.SET_UPLOAD_DATES:
      return { ...state, uploadDates: action.payload };
    case DETAIL_ACTIONS.SET_HIGHLIGHT_VALUE:
      return { ...state, highlightValue: action.payload };
    case DETAIL_ACTIONS.SET_FILTER_AXIS:
      return { ...state, filterAxis: action.payload };
    case DETAIL_ACTIONS.SET_AXIS_CONFIGS:
      return { ...state, axisConfigs: action.payload };
    case DETAIL_ACTIONS.SET_SHOW_IMPORT_SET:
      return { ...state, showImportSetPanel: action.payload };
    case DETAIL_ACTIONS.SET_IMPORT_SET_FILES:
      return { ...state, importSetFiles: action.payload };
    case DETAIL_ACTIONS.SET_IMPORT_SET_DATA:
      return { ...state, importSetData: action.payload };
    case DETAIL_ACTIONS.SET_IMPORT_SET_MSG:
      return { ...state, importSetMsg: action.payload };
    case DETAIL_ACTIONS.SET_ANN_LOADING:
      return { ...state, annLoading: action.payload };
    case DETAIL_ACTIONS.SET_ANN_ERROR:
      return { ...state, annError: action.payload };
    case DETAIL_ACTIONS.SET_EXPANDED_FILE_KEY:
      return { ...state, expandedFileKey: action.payload };
    case DETAIL_ACTIONS.SET_SAVED_SETS:
      return { ...state, savedSets: action.payload };
    case DETAIL_ACTIONS.SET_OUTPUT_DATA:
      return { ...state, outputData: action.payload };
    case DETAIL_ACTIONS.SET_ACTIVE_OUTPUT_SET:
      return { ...state, activeOutputSet: action.payload };
    case DETAIL_ACTIONS.SET_ACTIVE_IMPORT_SET:
      return { ...state, activeImportSet: action.payload };
    case DETAIL_ACTIONS.SET_CHART_DATA:
      return { ...state, chartData: action.payload };
    case DETAIL_ACTIONS.SET_PDF_LOADING:
      return { ...state, pdfLoading: action.payload };
    default:
      return state;
  }
};
