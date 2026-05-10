// ============================================================
// reducers/dashboardReducer.js
// Covers Dashboard, AdminDashboard, SuperAdminDashboard
// ============================================================

// -- Simple Dashboard -----------------------------------------
export const DASHBOARD_ACTIONS = {
  SET_USER: "SET_USER",
  SET_ACTIVE_MODULE: "SET_ACTIVE_MODULE",
};

export const dashboardInitialState = {
  activeModule: "home",
  user: null,
};

export const dashboardReducer = (state, action) => {
  switch (action.type) {
    case DASHBOARD_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case DASHBOARD_ACTIONS.SET_ACTIVE_MODULE:
      return { ...state, activeModule: action.payload };
    default:
      return state;
  }
};

// -- Admin Dashboard ------------------------------------------
export const ADMIN_ACTIONS = {
  SET_USER: "SET_USER",
  SET_ACTIVE_MODULE: "SET_ACTIVE_MODULE",
  SET_PENDING_USERS: "SET_PENDING_USERS",
  SET_APPROVALS_LOADING: "SET_APPROVALS_LOADING",
  SET_APPROVALS_MSG: "SET_APPROVALS_MSG",
  SET_ALL_USERS: "SET_ALL_USERS",
  SET_USERS_LOADING: "SET_USERS_LOADING",
  SET_USERS_MSG: "SET_USERS_MSG",
  SET_USER_SEARCH: "SET_USER_SEARCH",
  SET_ROLE_CHANGING: "SET_ROLE_CHANGING",
  SET_SELECTED_ROLES: "SET_SELECTED_ROLES",
  UPDATE_SELECTED_ROLE: "UPDATE_SELECTED_ROLE",
  SET_DEMANDS: "SET_DEMANDS",
  SHOW_DEMAND_FORM: "SHOW_DEMAND_FORM",
  HIDE_DEMAND_FORM: "HIDE_DEMAND_FORM",
  SET_DEMAND_FORM_FIELD: "SET_DEMAND_FORM_FIELD",
  SET_DEMAND_FORM_ERRORS: "SET_DEMAND_FORM_ERRORS",
  SET_DEMAND_SUCCESS: "SET_DEMAND_SUCCESS",
  ADD_DEMAND: "ADD_DEMAND",
  MARK_DEMAND_COMPLETED: "MARK_DEMAND_COMPLETED",
  DELETE_DEMAND: "DELETE_DEMAND",
  SET_INFO_DEMAND: "SET_INFO_DEMAND",
};

const loadAdminDemands = () => {
  try {
    const saved = localStorage.getItem("demandsList");
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const adminInitialState = (locationState) => ({
  activeModule: locationState?.module || "home",
  user: null,
  pendingUsers: [],
  approvalsLoading: false,
  approvalsMsg: "",
  allUsers: [],
  usersLoading: false,
  usersMsg: "",
  userSearch: "",
  roleChanging: {},
  selectedRoles: {},
  demands: loadAdminDemands(),
  showDemandForm: false,
  demandForm: { items: "", vendor: "", who: "", date: "" },
  demandFormErrors: {},
  demandSuccessMsg: "",
  infoDemand: null,
});

export const adminReducer = (state, action) => {
  switch (action.type) {
    case ADMIN_ACTIONS.SET_USER:
      return { ...state, user: action.payload };
    case ADMIN_ACTIONS.SET_ACTIVE_MODULE:
      return { ...state, activeModule: action.payload };
    case ADMIN_ACTIONS.SET_PENDING_USERS:
      return { ...state, pendingUsers: action.payload };
    case ADMIN_ACTIONS.SET_APPROVALS_LOADING:
      return { ...state, approvalsLoading: action.payload };
    case ADMIN_ACTIONS.SET_APPROVALS_MSG:
      return { ...state, approvalsMsg: action.payload };
    case ADMIN_ACTIONS.SET_ALL_USERS:
      return { ...state, allUsers: action.payload };
    case ADMIN_ACTIONS.SET_USERS_LOADING:
      return { ...state, usersLoading: action.payload };
    case ADMIN_ACTIONS.SET_USERS_MSG:
      return { ...state, usersMsg: action.payload };
    case ADMIN_ACTIONS.SET_USER_SEARCH:
      return { ...state, userSearch: action.payload };
    case ADMIN_ACTIONS.SET_ROLE_CHANGING:
      return { ...state, roleChanging: { ...state.roleChanging, ...action.payload } };
    case ADMIN_ACTIONS.SET_SELECTED_ROLES:
      return { ...state, selectedRoles: action.payload };
    case ADMIN_ACTIONS.UPDATE_SELECTED_ROLE:
      return {
        ...state,
        selectedRoles: { ...state.selectedRoles, [action.payload.id]: action.payload.role },
      };
    case ADMIN_ACTIONS.SET_DEMANDS:
      return { ...state, demands: action.payload };
    case ADMIN_ACTIONS.SHOW_DEMAND_FORM:
      return { ...state, showDemandForm: true };
    case ADMIN_ACTIONS.HIDE_DEMAND_FORM:
      return { ...state, showDemandForm: false, demandFormErrors: {} };
    case ADMIN_ACTIONS.SET_DEMAND_FORM_FIELD: {
      const { name, value } = action.payload;
      return {
        ...state,
        demandForm: { ...state.demandForm, [name]: value },
        demandFormErrors: { ...state.demandFormErrors, [name]: "" },
      };
    }
    case ADMIN_ACTIONS.SET_DEMAND_FORM_ERRORS:
      return { ...state, demandFormErrors: action.payload };
    case ADMIN_ACTIONS.SET_DEMAND_SUCCESS:
      return { ...state, demandSuccessMsg: action.payload };
    case ADMIN_ACTIONS.ADD_DEMAND: {
      const updated = [...state.demands, action.payload];
      return {
        ...state,
        demands: updated,
        demandForm: { items: "", vendor: "", who: "", date: "" },
        demandFormErrors: {},
        showDemandForm: false,
        demandSuccessMsg: `${action.payload.label} created successfully!`,
      };
    }
    case ADMIN_ACTIONS.MARK_DEMAND_COMPLETED:
      return {
        ...state,
        demands: state.demands.map((d) =>
          d.id === action.payload ? { ...d, status: "completed" } : d
        ),
      };
    case ADMIN_ACTIONS.DELETE_DEMAND:
      return {
        ...state,
        demands: state.demands.filter((d) => d.id !== action.payload),
        infoDemand: state.infoDemand?.id === action.payload ? null : state.infoDemand,
      };
    case ADMIN_ACTIONS.SET_INFO_DEMAND:
      return { ...state, infoDemand: action.payload };
    default:
      return state;
  }
};

// -- Super Admin Dashboard ------------------------------------
export const SA_ACTIONS = {
  SET_USER: "SET_USER",
  SET_ACTIVE_MODULE: "SET_ACTIVE_MODULE",
  SET_STATS: "SET_STATS",
  SET_ADMINS: "SET_ADMINS",
  SET_ADMINS_LOADING: "SET_ADMINS_LOADING",
  SET_ADMINS_MSG: "SET_ADMINS_MSG",
  SET_DELETE_CONFIRM: "SET_DELETE_CONFIRM",
  SET_CREATE_FORM: "SET_CREATE_FORM",
  SET_CREATING: "SET_CREATING",
  SET_CREATE_MSG: "SET_CREATE_MSG",
  SET_CREATE_IS_ERROR: "SET_CREATE_IS_ERROR",
  TOGGLE_SHOW_PASSWORD: "TOGGLE_SHOW_PASSWORD",
  SET_ALL_USERS: "SET_ALL_USERS",
  SET_USERS_LOADING: "SET_USERS_LOADING",
  SET_USERS_MSG: "SET_USERS_MSG",
  SET_USER_SEARCH: "SET_USER_SEARCH",
  SET_SELECTED_ROLES: "SET_SELECTED_ROLES",
  UPDATE_SELECTED_ROLE: "UPDATE_SELECTED_ROLE",
  SET_ROLE_CHANGING: "SET_ROLE_CHANGING",
  SET_PENDING_USERS: "SET_PENDING_USERS",
  SET_PENDING_LOADING: "SET_PENDING_LOADING",
  SET_PENDING_MSG: "SET_PENDING_MSG",
  SET_ACTION_LOADING: "SET_ACTION_LOADING",
  SET_PWD_FORM: "SET_PWD_FORM",
  SET_PWD_MSG: "SET_PWD_MSG",
  SET_PWD_IS_ERROR: "SET_PWD_IS_ERROR",
  SET_PWD_LOADING: "SET_PWD_LOADING",
  TOGGLE_SHOW_PWDS: "TOGGLE_SHOW_PWDS",
};

export const saInitialState = (locationState) => ({
  activeModule: locationState?.module || "home",
  saUser: null,
  stats: { totalAdmins: 0, totalUsers: 0, pendingUsers: 0 },
  admins: [],
  adminsLoading: false,
  adminsMsg: "",
  deleteConfirm: null,
  createForm: { username: "", email: "", password: "", mobile: "", fullName: "" },
  creating: false,
  createMsg: "",
  createIsError: false,
  showPassword: false,
  allUsers: [],
  usersLoading: false,
  usersMsg: "",
  userSearch: "",
  selectedRoles: {},
  roleChanging: {},
  pendingUsers: [],
  pendingLoading: false,
  pendingMsg: "",
  actionLoading: {},
  pwdForm: { currentPassword: "", newPassword: "", confirmPassword: "" },
  pwdMsg: "",
  pwdIsError: false,
  pwdLoading: false,
  showPwds: { current: false, new: false, confirm: false },
});

export const saReducer = (state, action) => {
  switch (action.type) {
    case SA_ACTIONS.SET_USER:
      return { ...state, saUser: action.payload };
    case SA_ACTIONS.SET_ACTIVE_MODULE:
      return { ...state, activeModule: action.payload };
    case SA_ACTIONS.SET_STATS:
      return { ...state, stats: { ...state.stats, ...action.payload } };
    case SA_ACTIONS.SET_ADMINS:
      return { ...state, admins: action.payload };
    case SA_ACTIONS.SET_ADMINS_LOADING:
      return { ...state, adminsLoading: action.payload };
    case SA_ACTIONS.SET_ADMINS_MSG:
      return { ...state, adminsMsg: action.payload };
    case SA_ACTIONS.SET_DELETE_CONFIRM:
      return { ...state, deleteConfirm: action.payload };
    case SA_ACTIONS.SET_CREATE_FORM:
      return { ...state, createForm: { ...state.createForm, ...action.payload } };
    case SA_ACTIONS.SET_CREATING:
      return { ...state, creating: action.payload };
    case SA_ACTIONS.SET_CREATE_MSG:
      return { ...state, createMsg: action.payload };
    case SA_ACTIONS.SET_CREATE_IS_ERROR:
      return { ...state, createIsError: action.payload };
    case SA_ACTIONS.TOGGLE_SHOW_PASSWORD:
      return { ...state, showPassword: !state.showPassword };
    case SA_ACTIONS.SET_ALL_USERS:
      return { ...state, allUsers: action.payload };
    case SA_ACTIONS.SET_USERS_LOADING:
      return { ...state, usersLoading: action.payload };
    case SA_ACTIONS.SET_USERS_MSG:
      return { ...state, usersMsg: action.payload };
    case SA_ACTIONS.SET_USER_SEARCH:
      return { ...state, userSearch: action.payload };
    case SA_ACTIONS.SET_SELECTED_ROLES:
      return { ...state, selectedRoles: action.payload };
    case SA_ACTIONS.UPDATE_SELECTED_ROLE:
      return {
        ...state,
        selectedRoles: { ...state.selectedRoles, [action.payload.id]: action.payload.role },
      };
    case SA_ACTIONS.SET_ROLE_CHANGING:
      return { ...state, roleChanging: { ...state.roleChanging, ...action.payload } };
    case SA_ACTIONS.SET_PENDING_USERS:
      return { ...state, pendingUsers: action.payload };
    case SA_ACTIONS.SET_PENDING_LOADING:
      return { ...state, pendingLoading: action.payload };
    case SA_ACTIONS.SET_PENDING_MSG:
      return { ...state, pendingMsg: action.payload };
    case SA_ACTIONS.SET_ACTION_LOADING:
      return { ...state, actionLoading: { ...state.actionLoading, ...action.payload } };
    case SA_ACTIONS.SET_PWD_FORM:
      return { ...state, pwdForm: { ...state.pwdForm, ...action.payload } };
    case SA_ACTIONS.SET_PWD_MSG:
      return { ...state, pwdMsg: action.payload };
    case SA_ACTIONS.SET_PWD_IS_ERROR:
      return { ...state, pwdIsError: action.payload };
    case SA_ACTIONS.SET_PWD_LOADING:
      return { ...state, pwdLoading: action.payload };
    case SA_ACTIONS.TOGGLE_SHOW_PWDS:
      return {
        ...state,
        showPwds: { ...state.showPwds, [action.payload]: !state.showPwds[action.payload] },
      };
    default:
      return state;
  }
};
