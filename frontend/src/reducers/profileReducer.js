// ============================================================
// reducers/profileReducer.js — Profile page state
// ============================================================

export const PROFILE_ACTIONS = {
  SET_USER: "SET_USER",
  SET_LOADING: "SET_LOADING",
  SET_ACTIVE_TAB: "SET_ACTIVE_TAB",
  SET_FULL_NAME: "SET_FULL_NAME",
  SET_MOBILE: "SET_MOBILE",
  SET_INFO_MSG: "SET_INFO_MSG",
  SET_INFO_SAVING: "SET_INFO_SAVING",
  SET_PHOTO_PREVIEW: "SET_PHOTO_PREVIEW",
  SET_PHOTO_UPLOADING: "SET_PHOTO_UPLOADING",
  SET_PHOTO_MSG: "SET_PHOTO_MSG",
  SET_DRAG_OVER: "SET_DRAG_OVER",
  SET_PW_FIELD: "SET_PW_FIELD",
  SET_PW_MSG: "SET_PW_MSG",
  SET_PW_SAVING: "SET_PW_SAVING",
  TOGGLE_SHOW_PW: "TOGGLE_SHOW_PW",
};

export const profileInitialState = {
  user: null,
  loading: true,
  activeTab: "info",
  fullName: "",
  mobile: "",
  infoMsg: { text: "", ok: true },
  infoSaving: false,
  photoPreview: "",
  photoUploading: false,
  photoMsg: { text: "", ok: true },
  dragOver: false,
  pwForm: { currentPassword: "", newPassword: "", confirmNewPassword: "" },
  pwMsg: { text: "", ok: true },
  pwSaving: false,
  showPw: { current: false, new: false, confirm: false },
};

export const profileReducer = (state, action) => {
  switch (action.type) {
    case PROFILE_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case PROFILE_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    case PROFILE_ACTIONS.SET_ACTIVE_TAB:
      return { ...state, activeTab: action.payload };
    case PROFILE_ACTIONS.SET_FULL_NAME:
      return { ...state, fullName: action.payload };
    case PROFILE_ACTIONS.SET_MOBILE:
      return { ...state, mobile: action.payload };
    case PROFILE_ACTIONS.SET_INFO_MSG:
      return { ...state, infoMsg: action.payload };
    case PROFILE_ACTIONS.SET_INFO_SAVING:
      return { ...state, infoSaving: action.payload };
    case PROFILE_ACTIONS.SET_PHOTO_PREVIEW:
      return { ...state, photoPreview: action.payload };
    case PROFILE_ACTIONS.SET_PHOTO_UPLOADING:
      return { ...state, photoUploading: action.payload };
    case PROFILE_ACTIONS.SET_PHOTO_MSG:
      return { ...state, photoMsg: action.payload };
    case PROFILE_ACTIONS.SET_DRAG_OVER:
      return { ...state, dragOver: action.payload };
    case PROFILE_ACTIONS.SET_PW_FIELD:
      return { ...state, pwForm: { ...state.pwForm, [action.payload.key]: action.payload.value } };
    case PROFILE_ACTIONS.SET_PW_MSG:
      return { ...state, pwMsg: action.payload };
    case PROFILE_ACTIONS.SET_PW_SAVING:
      return { ...state, pwSaving: action.payload };
    case PROFILE_ACTIONS.TOGGLE_SHOW_PW:
      return {
        ...state,
        showPw: { ...state.showPw, [action.payload]: !state.showPw[action.payload] },
      };
    default:
      return state;
  }
};
