// ============================================================
// src/pages/CreateINS.js — CREATE NEW INS PAGE (unchanged)
// ============================================================
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";

function CreateINS() {
  const navigate = useNavigate();
  const [serialNumber, setSerialNumber] = useState("");
  const [scenario,     setScenario]     = useState("");
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (!serialNumber.trim()) { setError("Serial number is required"); setLoading(false); return; }
    try {
      await api.post("/api/ins/create", { serialNumber: serialNumber.trim(), scenario: scenario.trim() });
      navigate("/ins");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create INS");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-8">
      <div className="bg-white p-10 rounded-2xl shadow-xl max-w-lg w-full">
        <button onClick={() => navigate("/ins")} className="text-blue-900 text-sm mb-6 hover:underline flex items-center gap-1">← Back to INS List</button>
        <h2 className="text-2xl font-bold text-blue-900 mb-2">Create New INS</h2>
        <p className="text-gray-500 text-sm mb-8">Add a new Inertial Navigation System unit to the database</p>
        {error && <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Serial Number <span className="text-red-500">*</span></label>
            <input type="text" placeholder="e.g. SN-11, SN-12 ..." value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" required />
            <p className="text-xs text-gray-400 mt-1">Enter a unique serial number for this INS unit</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Scenario</label>
            <input type="text" placeholder="e.g. Static Test, Dynamic Calibration ..." value={scenario} onChange={(e) => setScenario(e.target.value)} className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none" />
            <p className="text-xs text-gray-400 mt-1">Describe the test scenario for this INS unit (optional)</p>
          </div>
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg text-sm text-blue-800">
            <p className="font-semibold mb-1">What happens when you create:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>INS unit saved to MongoDB database</li>
              <li>Set1 is automatically created with 9 empty rows</li>
              <li>Rows: -90°, -60°, -30°, -10°, 0°, 10°, 30°, 60°, 90°</li>
              <li>You can fill in sensor data after creation</li>
            </ul>
          </div>
          <button type="submit" disabled={loading} className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition font-semibold disabled:opacity-50">
            {loading ? "Creating..." : "Create INS Unit"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateINS;
