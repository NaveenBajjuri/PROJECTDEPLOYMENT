// ============================================================
// src/pages/cableHarness/CreateCableHarness.js
// ============================================================
import React, { useReducer } from "react";
import { useNavigate } from "react-router-dom";
import {
  CREATE_ACTIONS,
  createDeviceReducer,
  createDeviceInitialState,
} from "../../reducers/createDeviceReducer";
import cableHarnessService from "../../services/cableHarnessService";

const HARNESS_MODELS = ["CH-100", "CH-200", "CH-300"];
const CONNECTOR_TYPES = ["MIL-DTL-38999", "D-Sub", "Circular", "Rectangular", "Custom"];

function CreateCableHarness() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(
    createDeviceReducer,
    createDeviceInitialState({
      serialNumber: "",
      harnessModel: "",
      partNo: "",
      orderNo: "",
      manufacturerName: "",
      connectorType: "",
      cableLength: "",
      qty: 1,
    })
  );
  const { fields, loading, error, successMsg } = state;
  const {
    serialNumber,
    harnessModel,
    partNo,
    orderNo,
    manufacturerName,
    connectorType,
    cableLength,
    qty,
  } = fields;

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch({ type: CREATE_ACTIONS.SUBMIT_START });
    dispatch({ type: CREATE_ACTIONS.SUBMIT_ERROR, payload: "" });
    dispatch({ type: CREATE_ACTIONS.SUBMIT_SUCCESS, payload: "" });

    if (!serialNumber.trim()) {
      dispatch({ type: CREATE_ACTIONS.SUBMIT_ERROR, payload: "Serial number is required" });
      return;
    }
    try {
      const res = await cableHarnessService.create({
        serialNumber: serialNumber.trim(),
        harnessModel: harnessModel.trim(),
        partNo: partNo.trim(),
        orderNo: orderNo.trim(),
        manufacturerName: manufacturerName.trim(),
        connectorType: connectorType.trim(),
        cableLength: cableLength !== "" ? parseFloat(cableLength) : null,
        qty: parseInt(qty, 10) || 1,
      });

      const q = parseInt(qty, 10) || 1;
      if (q > 1 && res.data.created) {
        dispatch({
          type: CREATE_ACTIONS.SUBMIT_SUCCESS,
          payload: `Created ${res.data.created.length} unit(s): ${res.data.created.join(", ")}`,
        });
        setTimeout(() => navigate("/cable-harness"), 2500);
      } else {
        navigate("/cable-harness");
      }
    } catch (err) {
      dispatch({
        type: CREATE_ACTIONS.SUBMIT_ERROR,
        payload: err.response?.data?.message || "Failed to create Cable Harness",
      });
    }
  };

  const qtyNum = parseInt(qty, 10) || 1;
  const setField = (key, value) =>
    dispatch({ type: CREATE_ACTIONS.SET_FIELD, payload: { key, value } });

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 md:p-8">
      <div className="bg-white p-6 md:p-10 rounded-2xl shadow-xl max-w-2xl w-full">
        <button
          onClick={() => navigate("/cable-harness")}
          className="text-blue-900 text-sm mb-6 hover:underline flex items-center gap-1"
        >
          ← Back to Cable Harness List
        </button>
        <div className="flex items-center gap-3 mb-1">
          <span className="text-3xl">🔌</span>
          <h2 className="text-2xl font-bold text-blue-900">Create New Cable Harness</h2>
        </div>
        <p className="text-gray-500 text-sm mb-6">
          Add a new Cable Harness unit to the database
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg mb-4 text-sm">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Serial Number + Qty */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Serial Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. SN-CH-001"
                value={serialNumber}
                onChange={(e) => setField("serialNumber", e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
                required
              />
              <p className="text-xs text-gray-400 mt-1">
                {qtyNum > 1
                  ? `Will create: ${serialNumber.trim() || "SN"}-1 … ${serialNumber.trim() || "SN"}-${qtyNum}`
                  : "Unique serial number for this Cable Harness unit"}
              </p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Qty</label>
              <input
                type="number"
                min="1"
                max="100"
                value={qty}
                onChange={(e) => setField("qty", e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
              <p className="text-xs text-gray-400 mt-1">Creates {qtyNum} unit(s)</p>
            </div>
          </div>

          {/* Harness Model */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>🔌</span> Harness Model
            </h3>
            <div className="flex flex-wrap gap-3 mb-3">
              {HARNESS_MODELS.map((model) => (
                <button
                  type="button"
                  key={model}
                  onClick={() => setField("harnessModel", model)}
                  className={
                    "px-5 py-2 rounded-full border text-sm font-semibold transition " +
                    (harnessModel === model
                      ? "bg-blue-900 text-white border-blue-900"
                      : "bg-white text-gray-600 border-gray-300 hover:border-blue-900 hover:text-blue-900")
                  }
                >
                  {model}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Or type harness model manually..."
              value={harnessModel}
              onChange={(e) => setField("harnessModel", e.target.value)}
              className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
            {harnessModel && (
              <p className="text-xs text-blue-700 mt-1">
                Selected Model: <strong>{harnessModel}</strong>
              </p>
            )}
          </div>

          {/* Connector Type */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Connector Type
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {CONNECTOR_TYPES.map((ct) => (
                <button
                  type="button"
                  key={ct}
                  onClick={() => setField("connectorType", ct === "Custom" ? "" : ct)}
                  className={
                    "px-4 py-1.5 rounded-full border text-xs font-semibold transition " +
                    (connectorType === ct
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-white text-gray-600 border-gray-300 hover:border-teal-700 hover:text-teal-700")
                  }
                >
                  {ct}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Or type connector type..."
              value={connectorType}
              onChange={(e) => setField("connectorType", e.target.value)}
              className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
          </div>

          {/* Part No / Order No */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Part No.</label>
              <input
                type="text"
                placeholder="e.g. PT-2034"
                value={partNo}
                onChange={(e) => setField("partNo", e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Order No.</label>
              <input
                type="text"
                placeholder="e.g. ORD-5567"
                value={orderNo}
                onChange={(e) => setField("orderNo", e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
            </div>
          </div>

          {/* Manufacturer + Cable Length */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Manufacturer Name
              </label>
              <input
                type="text"
                placeholder="e.g. Amphenol, Glenair..."
                value={manufacturerName}
                onChange={(e) => setField("manufacturerName", e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Cable Length (m)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 2.5"
                value={cableLength}
                onChange={(e) => setField("cableLength", e.target.value)}
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
            </div>
          </div>

          {/* Preview */}
          {harnessModel && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="text-sm font-bold text-blue-900 mb-3">
                🔌 Create Cable Harness — Preview
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex-1 min-w-[110px] bg-blue-900 border-2 border-blue-900 rounded-lg p-3 text-center shadow-sm">
                  <p className="text-xs text-blue-200 font-semibold uppercase tracking-wide mb-1">
                    Cable Harness
                  </p>
                  <p className="text-sm font-bold text-white">
                    {serialNumber || "No SN"}
                    {qtyNum > 1 ? ` ×${qtyNum}` : ""}
                  </p>
                </div>
                <div className="text-blue-400 font-bold text-xl">←</div>
                <div className="flex-1 min-w-[110px] bg-white border-2 border-gray-300 rounded-lg p-3 text-center shadow-sm">
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                    Harness Model
                  </p>
                  <p className="text-sm font-bold text-gray-700">{harnessModel}</p>
                </div>
                {connectorType && (
                  <>
                    <div className="text-blue-400 font-bold text-xl">←</div>
                    <div className="flex-1 min-w-[110px] bg-white border-2 border-teal-300 rounded-lg p-3 text-center shadow-sm">
                      <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                        Connector
                      </p>
                      <p className="text-sm font-bold text-teal-700">{connectorType}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition font-semibold disabled:opacity-50"
          >
            {loading
              ? "Creating..."
              : `🔌 Create ${qtyNum > 1 ? qtyNum + " Cable Harness Units" : "Cable Harness Unit"}`}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateCableHarness;
