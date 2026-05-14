// ============================================================
// src/pages/Login.js — LOGIN PAGE
// REFACTORED: useReducer (authReducer) replaces multiple useState
// ============================================================
import React, { useReducer } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../../services/authService";
import { setToken } from "../../utils/tokenUtils";
import { authReducer, authInitialState, AUTH_ACTIONS } from "../../reducers/authReducer";
import { formReducer, createFormInitialState, FORM_ACTIONS } from "../../reducers/formReducer";

function Login() {
  const navigate = useNavigate();

  // Form state (fields) — useReducer replaces 2x useState
  const [formState, formDispatch] = useReducer(
    formReducer,
    createFormInitialState({ username: "", password: "" })
  );

  // Auth state (loading/error) — useReducer replaces 2x useState
  const [authState, authDispatch] = useReducer(authReducer, authInitialState);

  const handleChange = (e) =>
    formDispatch({
      type: FORM_ACTIONS.SET_FIELD,
      payload: { key: e.target.name, value: e.target.value },
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    authDispatch({ type: AUTH_ACTIONS.LOGIN_START });
    try {
      const res = await authService.login(formState.fields);
      setToken(res.data.token);
      authDispatch({
        type: AUTH_ACTIONS.LOGIN_SUCCESS,
        payload: { token: res.data.token, role: res.data.role },
      });
      if (res.data.role === "SuperAdmin") navigate("/super-admin");
      else if (res.data.role === "Admin") navigate("/admin");
      else navigate("/dashboard");
    } catch (err) {
      authDispatch({
        type: AUTH_ACTIONS.LOGIN_ERROR,
        payload: err.response?.data?.message || "Login failed. Check your credentials.",
      });
    }
  };

  return (
    <div className="w-full flex justify-center pt-6 sm:pt-10 px-4">
      <div className="bg-white w-full max-w-sm p-6 sm:p-8 rounded-2xl shadow-xl mx-4">
        <h2 className="text-2xl font-bold text-center text-blue-900 mb-6">Login</h2>

        {authState.error && (
          <p className="text-red-500 text-sm text-center mb-4 bg-red-50 p-2 rounded-lg">
            {authState.error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="username"
            placeholder="Username"
            value={formState.fields.username}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formState.fields.password}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <button
            type="submit"
            disabled={authState.loading}
            className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition disabled:opacity-50"
          >
            {authState.loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="text-center mt-5 text-sm text-gray-600">
          Don't have an account?{" "}
          <span
            onClick={() => navigate("/signup")}
            className="text-blue-900 font-semibold cursor-pointer hover:underline"
          >
            Signup
          </span>
        </p>
      </div>
    </div>
  );
}

export default Login;
