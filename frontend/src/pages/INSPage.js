// ============================================================
// src/pages/INSPage.js — INS LIST PAGE
// UPDATED: Fetches profile for Navbar avatar
// FIXED: isAdmin now read from JWT token so Approvals option
//        stays visible when Admin navigates to INS page.
//        handleModuleClick sends Admin back to /admin correctly.
// ============================================================
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api     from "../api/api";
import Navbar  from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { getRoleFromToken } from "../api/getRole"; // NEW IMPORT

function INSPage() {
  const navigate = useNavigate();
  const [insList, setInsList] = useState([]);
  const [search,  setSearch]  = useState("");
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
  const [user,    setUser]    = useState(null);

  // FIX: read role from JWT so isAdmin is correct on this page
  const isAdmin = getRoleFromToken() === "Admin";

  useEffect(() => {
    fetchINS();
    api.get("/api/profile/me").then((res) => setUser(res.data)).catch(() => {});
  }, []);

  const fetchINS = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/ins/all");
      setInsList(res.data);
    } catch (err) {
      setError("Failed to load INS data. Please login again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => { localStorage.removeItem("token"); navigate("/"); };

  // FIX: if admin clicks Approvals go to /admin, other modules go to correct dashboard
  const handleModuleClick = (mod) => {
    if (mod === "ins") return;
    if (mod === "approvals") { navigate("/admin"); return; }
    navigate(isAdmin ? "/admin" : "/dashboard");
  };

  const filteredINS = insList.filter((ins) =>
    ins.serialNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onLogout={handleLogout} user={user} />
      <div className="flex flex-1">
        {/* FIX: pass isAdmin so Approvals shows for admin users */}
        <Sidebar activeModule="ins" onModuleClick={handleModuleClick} isAdmin={isAdmin} />
        <div className="flex-1 bg-gray-100 p-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-3xl font-bold text-blue-900">INS Details</h2>
              <p className="text-gray-500 text-sm mt-1">Manage all Inertial Navigation System units</p>
            </div>
            <button onClick={() => navigate("/create-ins")} className="bg-green-600 text-white px-6 py-2.5 rounded-lg hover:bg-green-700 transition font-semibold flex items-center gap-2">
              <span>+</span> Create New INS
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-5 rounded-xl shadow flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-900 text-xl">🛰️</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm">Total INS Units</p>
                <p className="text-3xl font-bold text-blue-900">{insList.length}</p>
              </div>
            </div>
          </div>
          <div className="mb-6">
            <input type="text" placeholder="🔍 Search INS by serial number..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full border p-3 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-900 outline-none" />
          </div>
          {error && <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl mb-4">{error}</div>}
          {loading && <div className="text-center py-16 text-gray-400"><div className="text-4xl mb-3 animate-spin">⚙️</div><p>Loading INS units...</p></div>}
          {!loading && !error && (
            <div className="bg-white rounded-xl shadow overflow-hidden">
              {filteredINS.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-medium">No INS units found</p>
                  <p className="text-sm mt-1">{search ? "Try a different search" : "Create your first INS unit"}</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-blue-900 text-white">
                    <tr>
                      <th className="px-6 py-3 text-left">#</th>
                      <th className="px-6 py-3 text-left">Serial Number</th>
                      <th className="px-6 py-3 text-left">Scenario</th>
                      <th className="px-6 py-3 text-left">Created At</th>
                      <th className="px-6 py-3 text-left">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredINS.map((ins, index) => (
                      <tr key={ins._id} className="border-b hover:bg-blue-50 transition">
                        <td className="px-6 py-4 text-gray-500">{index + 1}</td>
                        <td className="px-6 py-4 font-semibold text-blue-800">{ins.serialNumber}</td>
                        <td className="px-6 py-4 text-gray-600">{ins.scenario || <span className="text-gray-300 italic">No scenario</span>}</td>
                        <td className="px-6 py-4 text-gray-500">{new Date(ins.createdAt).toLocaleDateString("en-IN")}</td>
                        <td className="px-6 py-4">
                          <button onClick={() => navigate(`/ins/${ins._id}`)} className="bg-blue-900 text-white px-4 py-1.5 rounded-lg hover:bg-blue-800 transition text-xs font-semibold">View Data →</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default INSPage;
