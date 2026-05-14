// ============================================================
// src/pages/profile/Profile.js — USER PROFILE PAGE
// REFACTORED: useReducer (profileReducer) replaces all useState
// All functionality preserved exactly
// ============================================================

import React, { useReducer, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Sidebar from "../../components/Sidebar";
import { profileService } from "../../services/profileService";
import {
  profileReducer,
  profileInitialState,
  PROFILE_ACTIONS,
} from "../../reducers/profileReducer";
import { clearToken } from "../../utils/tokenUtils";

function Profile() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(profileReducer, profileInitialState);
  const {
    user,
    loading,
    activeTab,
    fullName,
    mobile,
    infoMsg,
    infoSaving,
    photoPreview,
    photoUploading,
    photoMsg,
    dragOver,
    pwForm,
    pwMsg,
    pwSaving,
    showPw,
  } = state;
  const fileInputRef = useRef(null);

  // -- FETCH PROFILE ON MOUNT -----------------------------------
  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    dispatch({ type: PROFILE_ACTIONS.SET_LOADING, payload: true });
    try {
      const res = await profileService.getMe();
      dispatch({ type: PROFILE_ACTIONS.SET_USER, payload: res.data });
      dispatch({ type: PROFILE_ACTIONS.SET_FULL_NAME, payload: res.data.fullName || "" });
      dispatch({ type: PROFILE_ACTIONS.SET_MOBILE, payload: res.data.mobile || "" });
      dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_PREVIEW, payload: res.data.profilePhoto || "" });
    } catch (err) {
      // 401 is handled globally by api.js interceptor (redirects to login)
    } finally {
      dispatch({ type: PROFILE_ACTIONS.SET_LOADING, payload: false });
    }
  };

  const handleLogout = () => {
    clearToken();
    navigate("/");
  };

  // -- PHOTO HANDLING -------------------------------------------
  // Compress and convert the selected File to a base64 data URL
  // We draw it onto a canvas at max 400×400 and export as JPEG
  // quality=0.85 — good quality, small file size
  const compressAndPreview = (file) => {
    if (!file) return;

    // Check file type
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      dispatch({
        type: PROFILE_ACTIONS.SET_PHOTO_MSG,
        payload: { text: "Please select a JPEG, PNG, or WebP image.", ok: false },
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Resize to max 400×400 maintaining aspect ratio
        const MAX = 400;
        let { width, height } = img;
        if (width > MAX || height > MAX) {
          if (width > height) {
            height = Math.round((height * MAX) / width);
            width = MAX;
          } else {
            width = Math.round((width * MAX) / height);
            height = MAX;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);

        // Export as JPEG with quality 0.85
        const compressed = canvas.toDataURL("image/jpeg", 0.85);
        dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_PREVIEW, payload: compressed });
        dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_MSG, payload: { text: "", ok: true } });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e) => compressAndPreview(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    dispatch({ type: PROFILE_ACTIONS.SET_DRAG_OVER, payload: false });
    compressAndPreview(e.dataTransfer.files[0]);
  };

  const handlePhotoUpload = async () => {
    if (!photoPreview || photoPreview === user?.profilePhoto) {
      dispatch({
        type: PROFILE_ACTIONS.SET_PHOTO_MSG,
        payload: { text: "Please select a new photo first.", ok: false },
      });
      return;
    }

    dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_UPLOADING, payload: true });
    dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_MSG, payload: { text: "", ok: true } });
    try {
      const res = await profileService.updatePhoto(photoPreview);
      dispatch({ type: PROFILE_ACTIONS.SET_USER, payload: res.data.user });
      dispatch({
        type: PROFILE_ACTIONS.SET_PHOTO_MSG,
        payload: { text: "OK Photo updated successfully!", ok: true },
      });
    } catch (err) {
      dispatch({
        type: PROFILE_ACTIONS.SET_PHOTO_MSG,
        payload: { text: err.response?.data?.message || "X Failed to upload photo.", ok: false },
      });
    } finally {
      dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_UPLOADING, payload: false });
    }
  };

  const handleRemovePhoto = async () => {
    dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_UPLOADING, payload: true });
    dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_MSG, payload: { text: "", ok: true } });
    try {
      const res = await profileService.updatePhoto("");
      dispatch({ type: PROFILE_ACTIONS.SET_USER, payload: res.data.user });
      dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_PREVIEW, payload: "" });
      dispatch({
        type: PROFILE_ACTIONS.SET_PHOTO_MSG,
        payload: { text: "OK Photo removed.", ok: true },
      });
    } catch (err) {
      dispatch({
        type: PROFILE_ACTIONS.SET_PHOTO_MSG,
        payload: { text: "X Failed to remove photo.", ok: false },
      });
    } finally {
      dispatch({ type: PROFILE_ACTIONS.SET_PHOTO_UPLOADING, payload: false });
    }
  };

  // -- INFO UPDATE ----------------------------------------------
  const handleInfoSave = async () => {
    dispatch({ type: PROFILE_ACTIONS.SET_INFO_SAVING, payload: true });
    dispatch({ type: PROFILE_ACTIONS.SET_INFO_MSG, payload: { text: "", ok: true } });
    try {
      const res = await profileService.update({ fullName, mobile });
      dispatch({ type: PROFILE_ACTIONS.SET_USER, payload: res.data.user });
      dispatch({
        type: PROFILE_ACTIONS.SET_INFO_MSG,
        payload: { text: "OK Profile updated successfully!", ok: true },
      });
    } catch (err) {
      dispatch({
        type: PROFILE_ACTIONS.SET_INFO_MSG,
        payload: { text: err.response?.data?.message || "X Update failed.", ok: false },
      });
    } finally {
      dispatch({ type: PROFILE_ACTIONS.SET_INFO_SAVING, payload: false });
    }
  };

  // -- PASSWORD CHANGE ------------------------------------------
  const handlePwChange = (e) =>
    dispatch({
      type: PROFILE_ACTIONS.SET_PW_FIELD,
      payload: { key: e.target.name, value: e.target.value },
    });

  const handlePwSave = async () => {
    dispatch({ type: PROFILE_ACTIONS.SET_PW_SAVING, payload: true });
    dispatch({ type: PROFILE_ACTIONS.SET_PW_MSG, payload: { text: "", ok: true } });
    try {
      await profileService.changePassword(pwForm);
      dispatch({
        type: PROFILE_ACTIONS.SET_PW_MSG,
        payload: { text: "OK Password changed successfully!", ok: true },
      });
      dispatch({
        type: PROFILE_ACTIONS.SET_PW_FIELD,
        payload: { key: "currentPassword", value: "" },
      });
      dispatch({ type: PROFILE_ACTIONS.SET_PW_FIELD, payload: { key: "newPassword", value: "" } });
      dispatch({
        type: PROFILE_ACTIONS.SET_PW_FIELD,
        payload: { key: "confirmNewPassword", value: "" },
      });
    } catch (err) {
      dispatch({
        type: PROFILE_ACTIONS.SET_PW_MSG,
        payload: { text: err.response?.data?.message || "X Failed to change password.", ok: false },
      });
    } finally {
      dispatch({ type: PROFILE_ACTIONS.SET_PW_SAVING, payload: false });
    }
  };

  const togglePw = (field) => dispatch({ type: PROFILE_ACTIONS.TOGGLE_SHOW_PW, payload: field });

  // -- PASSWORD STRENGTH INDICATOR ------------------------------
  const getStrength = (pw) => {
    if (!pw) return { level: 0, label: "", color: "" };
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[@$!%*?&]/.test(pw)) score++;
    if (score <= 2) return { level: score, label: "Weak", color: "bg-red-500" };
    if (score === 3) return { level: score, label: "Fair", color: "bg-yellow-500" };
    if (score === 4) return { level: score, label: "Good", color: "bg-blue-500" };
    return { level: score, label: "Strong", color: "bg-green-500" };
  };
  const strength = getStrength(pwForm.newPassword);

  // -- RENDER ---------------------------------------------------
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-gray-400">
          <div className="text-5xl mb-4 animate-spin">⚙️</div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  // Display name and initials
  const displayName = user?.fullName || user?.username || "";
  const initials =
    displayName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />

      <div className="flex flex-1">
        {/* Render sidebar only for non-SuperAdmin users */}
        {user?.role !== "SuperAdmin" && (
          <Sidebar
            activeModule="profile"
            onModuleClick={(mod) => {
              if (mod === "ins") navigate("/ins");
              else if (mod === "dcdc") navigate("/dcdc");
              else if (mod === "imu") navigate("/imu");
              else if (mod === "calibration") navigate("/calibration");
              else if (mod==="cableHarness") navigate("/cable-harness");
              else if (mod === "approvals") navigate("/admin", { state: { module: "approvals" } });
              else if (mod === "users") navigate("/admin", { state: { module: "users" } });
              else navigate(user?.role === "Admin" ? "/admin" : "/dashboard");
            }}
            isAdmin={user?.role === "Admin"}
          />
        )}

        {/* MAIN CONTENT */}
        <div className="flex-1 bg-gray-100 p-4 md:p-8 overflow-y-auto md:ml-64">
          {/* PAGE HEADER */}
          <div className="mb-8">
            <button
              onClick={() => {
                if (user?.role === "SuperAdmin") navigate("/super-admin");
                else navigate(-1);
              }}
              className="text-blue-900 text-sm hover:underline mb-2 block"
            >
              ← Back
            </button>
            <h2 className="text-2xl sm:text-3xl font-bold text-blue-900">My Profile</h2>
            <p className="text-gray-500 text-sm mt-1">
              Manage your account information and security settings
            </p>
          </div>

          <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* -- LEFT CARD: Photo + static info -- */}
            <div className="lg:col-span-1 space-y-4">
              {/* Profile photo card */}
              <div className="bg-white rounded-2xl shadow p-6 text-center">
                {/* Avatar display */}
                <div className="relative inline-block mb-4">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="profile"
                      className="w-28 h-28 rounded-full object-cover border-4 border-blue-200 mx-auto"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-full bg-blue-900 border-4 border-blue-200 flex items-center justify-center mx-auto">
                      <span className="text-white text-3xl font-bold">{initials}</span>
                    </div>
                  )}
                </div>

                <h3 className="font-bold text-gray-800 text-lg">
                  {user?.fullName || user?.username}
                </h3>
                <p className="text-gray-500 text-sm">{user?.email}</p>
                <span className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                  {user?.role}
                </span>

                <div className="mt-4 pt-4 border-t text-xs text-gray-400">
                  Member since{" "}
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "long",
                      })
                    : "—"}
                </div>
              </div>

              {/* Photo upload card */}
              <div className="bg-white rounded-2xl shadow p-6">
                <h4 className="font-semibold text-gray-700 mb-3 text-sm">Profile Photo</h4>

                {/* Drag and drop zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    dispatch({ type: PROFILE_ACTIONS.SET_DRAG_OVER, payload: true });
                  }}
                  onDragLeave={() =>
                    dispatch({ type: PROFILE_ACTIONS.SET_DRAG_OVER, payload: false })
                  }
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition
                    ${
                      dragOver
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
                    }`}
                >
                  <p className="text-2xl mb-1">📷</p>
                  <p className="text-xs text-gray-500">
                    Drag & drop or <span className="text-blue-600 font-medium">browse</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP · max 1MB</p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileInput}
                  className="hidden"
                />

                {/* Photo action buttons */}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={handlePhotoUpload}
                    disabled={
                      photoUploading || !photoPreview || photoPreview === user?.profilePhoto
                    }
                    className="flex-1 bg-blue-900 text-white py-2 rounded-lg text-xs font-semibold hover:bg-blue-800 transition disabled:opacity-40"
                  >
                    {photoUploading ? "Uploading..." : "Save Photo"}
                  </button>
                  {user?.profilePhoto && (
                    <button
                      onClick={handleRemovePhoto}
                      disabled={photoUploading}
                      className="px-3 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-100 transition disabled:opacity-40"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {/* Photo message */}
                {photoMsg.text && (
                  <p
                    className={`text-xs mt-2 font-medium ${photoMsg.ok ? "text-green-600" : "text-red-500"}`}
                  >
                    {photoMsg.text}
                  </p>
                )}
              </div>

              {/* Read-only account info card */}
              <div className="bg-white rounded-2xl shadow p-6">
                <h4 className="font-semibold text-gray-700 mb-3 text-sm">Account Info</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Username</span>
                    <span className="font-medium text-gray-800">{user?.username}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status</span>
                    <span
                      className={`font-medium ${user?.status === "approved" ? "text-green-600" : "text-yellow-600"}`}
                    >
                      {user?.status}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-3">
                  Username and email cannot be changed here. Contact your admin.
                </p>
              </div>
            </div>

            {/* -- RIGHT CARD: Tabs for Edit Info / Change Password -- */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl shadow overflow-hidden">
                {/* Tab switcher */}
                <div className="flex border-b border-gray-100">
                  <button
                    onClick={() =>
                      dispatch({ type: PROFILE_ACTIONS.SET_ACTIVE_TAB, payload: "info" })
                    }
                    className={`flex-1 py-4 text-sm font-semibold transition
                      ${
                        activeTab === "info"
                          ? "text-blue-900 border-b-2 border-blue-900 bg-blue-50"
                          : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    ✏️ Edit Info
                  </button>
                  <button
                    onClick={() =>
                      dispatch({ type: PROFILE_ACTIONS.SET_ACTIVE_TAB, payload: "password" })
                    }
                    className={`flex-1 py-4 text-sm font-semibold transition
                      ${
                        activeTab === "password"
                          ? "text-blue-900 border-b-2 border-blue-900 bg-blue-50"
                          : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                      }`}
                  >
                    🔒 Change Password
                  </button>
                </div>

                {/* -- TAB: EDIT INFO -- */}
                {activeTab === "info" && (
                  <div className="p-8">
                    <h3 className="text-lg font-bold text-gray-800 mb-1">Personal Information</h3>
                    <p className="text-sm text-gray-500 mb-6">
                      Update your display name and contact number.
                    </p>

                    <div className="space-y-5">
                      {/* Full Name */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Bajjuri Naveen"
                          value={fullName}
                          onChange={(e) =>
                            dispatch({
                              type: PROFILE_ACTIONS.SET_FULL_NAME,
                              payload: e.target.value,
                            })
                          }
                          className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-900 outline-none text-sm"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          Shown in the navbar and profile card
                        </p>
                      </div>

                      {/* Email — read-only */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={user?.email || ""}
                          readOnly
                          className="w-full border border-gray-200 p-3 rounded-xl bg-gray-50 text-gray-400 text-sm cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          Contact admin to change your email
                        </p>
                      </div>

                      {/* Mobile */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          Mobile Number
                        </label>
                        <input
                          type="text"
                          placeholder="10-digit mobile number"
                          value={mobile}
                          onChange={(e) =>
                            dispatch({ type: PROFILE_ACTIONS.SET_MOBILE, payload: e.target.value })
                          }
                          maxLength={10}
                          className="w-full border border-gray-200 p-3 rounded-xl focus:ring-2 focus:ring-blue-900 outline-none text-sm"
                        />
                      </div>

                      {/* Role — read-only */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          Role
                        </label>
                        <div className="flex items-center gap-3 border border-gray-200 p-3 rounded-xl bg-gray-50">
                          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                            {user?.role}
                          </span>
                          <span className="text-xs text-gray-400">
                            Assigned by admin — cannot be changed here
                          </span>
                        </div>
                      </div>

                      {/* Message */}
                      {infoMsg.text && (
                        <div
                          className={`p-3 rounded-xl text-sm font-medium
                          ${infoMsg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}
                        >
                          {infoMsg.text}
                        </div>
                      )}

                      <button
                        onClick={handleInfoSave}
                        disabled={infoSaving}
                        className="w-full bg-blue-900 text-white py-3 rounded-xl hover:bg-blue-800 transition font-semibold text-sm disabled:opacity-50"
                      >
                        {infoSaving ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </div>
                )}

                {/* -- TAB: CHANGE PASSWORD -- */}
                {activeTab === "password" && (
                  <div className="p-8">
                    <h3 className="text-lg font-bold text-gray-800 mb-1">Change Password</h3>
                    <p className="text-sm text-gray-500 mb-6">
                      Enter your current password to set a new one.
                    </p>

                    <div className="space-y-5">
                      {/* Current password */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          Current Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPw.current ? "text" : "password"}
                            name="currentPassword"
                            placeholder="Your current password"
                            value={pwForm.currentPassword}
                            onChange={handlePwChange}
                            className="w-full border border-gray-200 p-3 pr-11 rounded-xl focus:ring-2 focus:ring-blue-900 outline-none text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => togglePw("current")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPw.current ? "🙈" : "👁️"}
                          </button>
                        </div>
                      </div>

                      {/* New password */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPw.new ? "text" : "password"}
                            name="newPassword"
                            placeholder="8+ chars, upper, lower, number, special"
                            value={pwForm.newPassword}
                            onChange={handlePwChange}
                            className="w-full border border-gray-200 p-3 pr-11 rounded-xl focus:ring-2 focus:ring-blue-900 outline-none text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => togglePw("new")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPw.new ? "🙈" : "👁️"}
                          </button>
                        </div>

                        {/* Password strength bar */}
                        {pwForm.newPassword && (
                          <div className="mt-2">
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((i) => (
                                <div
                                  key={i}
                                  className={`h-1.5 flex-1 rounded-full transition-all
                                    ${i <= strength.level ? strength.color : "bg-gray-200"}`}
                                />
                              ))}
                            </div>
                            <p
                              className={`text-xs mt-1 font-medium
                              ${strength.color.replace("bg-", "text-")}`}
                            >
                              {strength.label}
                            </p>
                          </div>
                        )}

                        {/* Requirements checklist */}
                        <div className="mt-2 space-y-1">
                          {[
                            {
                              label: "At least 8 characters",
                              check: pwForm.newPassword.length >= 8,
                            },
                            {
                              label: "Uppercase letter (A–Z)",
                              check: /[A-Z]/.test(pwForm.newPassword),
                            },
                            {
                              label: "Lowercase letter (a–z)",
                              check: /[a-z]/.test(pwForm.newPassword),
                            },
                            { label: "Number (0–9)", check: /\d/.test(pwForm.newPassword) },
                            {
                              label: "Special character (@$!%*?&)",
                              check: /[@$!%*?&]/.test(pwForm.newPassword),
                            },
                          ].map((req) => (
                            <div key={req.label} className="flex items-center gap-2 text-xs">
                              <span className={req.check ? "text-green-500" : "text-gray-300"}>
                                {req.check ? "✓" : "○"}
                              </span>
                              <span className={req.check ? "text-green-600" : "text-gray-400"}>
                                {req.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Confirm new password */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPw.confirm ? "text" : "password"}
                            name="confirmNewPassword"
                            placeholder="Re-enter new password"
                            value={pwForm.confirmNewPassword}
                            onChange={handlePwChange}
                            className={`w-full border p-3 pr-11 rounded-xl focus:ring-2 focus:ring-blue-900 outline-none text-sm
                              ${
                                pwForm.confirmNewPassword &&
                                pwForm.newPassword !== pwForm.confirmNewPassword
                                  ? "border-red-300 focus:ring-red-400"
                                  : "border-gray-200"
                              }`}
                          />
                          <button
                            type="button"
                            onClick={() => togglePw("confirm")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPw.confirm ? "🙈" : "👁️"}
                          </button>
                        </div>
                        {/* Mismatch warning */}
                        {pwForm.confirmNewPassword &&
                          pwForm.newPassword !== pwForm.confirmNewPassword && (
                            <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                          )}
                      </div>

                      {/* Message */}
                      {pwMsg.text && (
                        <div
                          className={`p-3 rounded-xl text-sm font-medium
                          ${pwMsg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}
                        >
                          {pwMsg.text}
                        </div>
                      )}

                      <button
                        onClick={handlePwSave}
                        disabled={
                          pwSaving ||
                          !pwForm.currentPassword ||
                          !pwForm.newPassword ||
                          pwForm.newPassword !== pwForm.confirmNewPassword
                        }
                        className="w-full bg-blue-900 text-white py-3 rounded-xl hover:bg-blue-800 transition font-semibold text-sm disabled:opacity-50"
                      >
                        {pwSaving ? "Changing..." : "Change Password"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
