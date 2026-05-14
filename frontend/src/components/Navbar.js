// ============================================================
// src/components/Navbar.js — TOP NAVIGATION BAR
// UPDATED: Shows user avatar (photo or initials) with a
//          dropdown for Profile page and Logout.
//          Props: onLogout, title, user
//          user = { username, fullName, email, role, profilePhoto }
// ============================================================

import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

function Navbar({ onLogout, title, user }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside of it
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initials fallback: "Bajjuri Naveen" -> "BN", "naveen" -> "N"
  const displayName = user?.fullName || user?.username || "";
  const initials =
    displayName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?";

  return (
    <div className="flex items-center justify-between bg-blue-900 text-white px-4 md:px-8 py-3 shadow-lg relative z-50">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center flex-shrink-0">
          <span className="text-blue-900 font-black text-xs">RCI</span>
        </div>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold leading-tight truncate">
            {title || "RCI Navigation Portal"}
          </h1>
          <p className="text-xs text-blue-300 hidden sm:block">DRDO — Government of India</p>
        </div>
      </div>

      {/* Avatar + dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setOpen((p) => !p)}
          className="flex items-center gap-2 hover:opacity-80 transition focus:outline-none"
        >
          {user?.profilePhoto ? (
            <img
              src={user.profilePhoto}
              alt="profile"
              className="w-9 h-9 rounded-full object-cover border-2 border-blue-400"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-blue-600 border-2 border-blue-400 flex items-center justify-center">
              <span className="text-white text-xs font-bold">{initials}</span>
            </div>
          )}
          <span className="text-sm font-medium hidden sm:block">{user?.username || "Account"}</span>
          <svg
            className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-800 truncate">
                {user?.fullName || user?.username || "User"}
              </p>
              <p className="text-xs text-gray-500 truncate">{user?.email || ""}</p>
              <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                {user?.role || ""}
              </span>
            </div>

            <button
              onClick={() => {
                setOpen(false);
                navigate("/profile");
              }}
              className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-900 transition flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              My Profile
            </button>

            <div className="border-t border-gray-100" />

            <button
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Navbar;
