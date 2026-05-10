// ============================================================
// src/pages/Register.js — REGISTRATION PAGE
// REFACTORED: useReducer (formReducer) replaces multiple useState
// ============================================================
import React, { useReducer } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../../services/authService";
import { formReducer, createFormInitialState, FORM_ACTIONS } from "../../reducers/formReducer";
import { REGISTERABLE_ROLES } from "../../constants";

function Register() {
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(
    formReducer,
    createFormInitialState({
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      mobile: "",
      role: "",
    })
  );

  const handleChange = (e) =>
    dispatch({
      type: FORM_ACTIONS.SET_FIELD,
      payload: { key: e.target.name, value: e.target.value },
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { username, email, password, confirmPassword, mobile, role } = state.fields;

    // Client-side pre-validation (mirrors backend for UX)
    if (username.length < 4) {
      dispatch({
        type: FORM_ACTIONS.SUBMIT_ERROR,
        payload: "Username must be at least 4 characters",
      });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      dispatch({ type: FORM_ACTIONS.SUBMIT_ERROR, payload: "Invalid email format" });
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/.test(password)) {
      dispatch({
        type: FORM_ACTIONS.SUBMIT_ERROR,
        payload: "Password must have 8+ chars, uppercase, lowercase, number & special char",
      });
      return;
    }
    if (password !== confirmPassword) {
      dispatch({ type: FORM_ACTIONS.SUBMIT_ERROR, payload: "Passwords do not match" });
      return;
    }
    if (!/^[0-9]{10}$/.test(mobile)) {
      dispatch({ type: FORM_ACTIONS.SUBMIT_ERROR, payload: "Mobile must be exactly 10 digits" });
      return;
    }
    if (!role) {
      dispatch({ type: FORM_ACTIONS.SUBMIT_ERROR, payload: "Please select a role" });
      return;
    }

    dispatch({ type: FORM_ACTIONS.SUBMIT_START });
    try {
      const res = await authService.register(state.fields);
      dispatch({ type: FORM_ACTIONS.SUBMIT_SUCCESS, payload: res.data.message });
      dispatch({
        type: FORM_ACTIONS.RESET,
        payload: {
          username: "",
          email: "",
          password: "",
          confirmPassword: "",
          mobile: "",
          role: "",
        },
      });
    } catch (err) {
      dispatch({
        type: FORM_ACTIONS.SUBMIT_ERROR,
        payload: err.response?.data?.message || "Registration failed",
      });
    }
  };

  return (
    <div className="w-full flex justify-center py-4 sm:py-8 px-4">
      <div className="bg-white w-full max-w-lg p-6 sm:p-8 rounded-2xl shadow-xl mx-4">
        <h2 className="text-2xl font-bold text-center text-blue-900 mb-6">Create Account</h2>
        {(state.error || state.success) && (
          <p
            className={`text-sm text-center mb-4 p-2 rounded-lg ${state.error ? "text-red-600 bg-red-50" : "text-green-700 bg-green-50"}`}
          >
            {state.error || state.success}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="username"
            placeholder="Username"
            value={state.fields.username}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={state.fields.email}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={state.fields.password}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <input
            type="password"
            name="confirmPassword"
            placeholder="Confirm Password"
            value={state.fields.confirmPassword}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <input
            type="text"
            name="mobile"
            placeholder="Mobile Number"
            value={state.fields.mobile}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          />
          <select
            name="role"
            value={state.fields.role}
            onChange={handleChange}
            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            required
          >
            <option value="">Select Role</option>
            {REGISTERABLE_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={state.submitting}
            className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition disabled:opacity-50"
          >
            {state.submitting ? "Creating..." : "Create Account"}
          </button>
        </form>
        <p className="text-center mt-5 text-sm text-gray-600">
          Already have an account?{" "}
          <span
            onClick={() => navigate("/")}
            className="text-blue-900 font-semibold cursor-pointer hover:underline"
          >
            Login
          </span>
        </p>
      </div>
    </div>
  );
}

export default Register;
