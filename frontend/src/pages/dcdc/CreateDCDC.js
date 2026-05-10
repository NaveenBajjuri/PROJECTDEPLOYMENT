import {
  CREATE_ACTIONS,
  createDeviceReducer,
  createDeviceInitialState,
} from "../../reducers/createDeviceReducer";
import dcdcService from "../../services/dcdcService";
// ============================================================
// src/pages/CreateDCDC.js — CREATE NEW DC-DC MODULE PAGE
// UPDATED: Qty now creates multiple units with suffixed serial numbers
// ============================================================
import React, { useReducer } from "react";
import { useNavigate } from "react-router-dom";

const CONVERTER_MODELS = ["DC-DC-001", "DC-DC-002", "DC-DC-003"];

function CreateDCDC() {
  const navigate = useNavigate();
  // --- useReducer ---
  const [state, dispatch] = useReducer(
    createDeviceReducer,
    createDeviceInitialState({
      serialNumber: "",
      converterModel: "",
      partNo: "",
      orderNo: "",
      manufacturerName: "",
      qty: 1,
    })
  );
  const { fields, loading, error, successMsg } = state;
  const { serialNumber, converterModel, partNo, orderNo, manufacturerName, qty } = fields;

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
      const res = await dcdcService.create({
        serialNumber: serialNumber.trim(),
        converterModel: converterModel.trim(),
        partNo: partNo.trim(),
        orderNo: orderNo.trim(),
        manufacturerName: manufacturerName.trim(),
        qty: parseInt(qty, 10) || 1,
      });

      const q = parseInt(qty, 10) || 1;
      if (q > 1 && res.data.created) {
        dispatch({
          type: CREATE_ACTIONS.SUBMIT_SUCCESS,
          payload: `Created ${res.data.created.length} unit(s): ${res.data.created.join(", ")}`,
        });
        setTimeout(() => navigate("/dcdc"), 2500);
      } else {
        navigate("/dcdc");
      }
    } catch (err) {
      dispatch({
        type: CREATE_ACTIONS.SUBMIT_ERROR,
        payload: err.response?.data?.message || "Failed to create DC-DC module",
      });
    } finally {
    }
  };

  const qtyNum = parseInt(qty, 10) || 1;

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 md:p-8">
      <div className="bg-white p-6 md:p-10 rounded-2xl shadow-xl max-w-2xl w-full">
        <button
          onClick={() => navigate("/dcdc")}
          className="text-blue-900 text-sm mb-6 hover:underline flex items-center gap-1"
        >
          ← Back to DC-DC List
        </button>
        <div className="flex items-center gap-3 mb-1">
          <span className="text-3xl">⚡</span>
          <h2 className="text-2xl font-bold text-blue-900">Create New DC-DC</h2>
        </div>
        <p className="text-gray-500 text-sm mb-6">Add a new DC-DC Converter unit to the database</p>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Serial Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. SN-DC-001"
                value={serialNumber}
                onChange={(e) =>
                  dispatch({
                    type: CREATE_ACTIONS.SET_FIELD,
                    payload: { key: "serialNumber", value: e.target.value },
                  })
                }
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
                required
              />
              <p className="text-xs text-gray-400 mt-1">
                {qtyNum > 1
                  ? `Will create: ${serialNumber.trim() || "SN"}-1, ${serialNumber.trim() || "SN"}-2 … ${serialNumber.trim() || "SN"}-${qtyNum}`
                  : "Unique serial number for this DC-DC unit"}
              </p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Qty</label>
              <input
                type="number"
                min="1"
                max="100"
                value={qty}
                onChange={(e) =>
                  dispatch({
                    type: CREATE_ACTIONS.SET_FIELD,
                    payload: { key: "qty", value: e.target.value },
                  })
                }
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
              <p className="text-xs text-gray-400 mt-1">Creates {qtyNum} unit(s)</p>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>⚡</span> Converter Model
            </h3>
            <div className="flex flex-wrap gap-3 mb-3">
              {CONVERTER_MODELS.map((model) => (
                <button
                  type="button"
                  key={model}
                  onClick={() =>
                    dispatch({
                      type: CREATE_ACTIONS.SET_FIELD,
                      payload: { key: "converterModel", value: model },
                    })
                  }
                  className={
                    "px-5 py-2 rounded-full border text-sm font-semibold transition " +
                    (converterModel === model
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
              placeholder="Or type converter model manually..."
              value={converterModel}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "converterModel", value: e.target.value },
                })
              }
              className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
            {converterModel && (
              <p className="text-xs text-blue-700 mt-1">
                Selected Model: <strong>{converterModel}</strong>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Part No.</label>
              <input
                type="text"
                placeholder="e.g. PT-2034"
                value={partNo}
                onChange={(e) =>
                  dispatch({
                    type: CREATE_ACTIONS.SET_FIELD,
                    payload: { key: "partNo", value: e.target.value },
                  })
                }
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Order No.</label>
              <input
                type="text"
                placeholder="e.g. ORD-5567"
                value={orderNo}
                onChange={(e) =>
                  dispatch({
                    type: CREATE_ACTIONS.SET_FIELD,
                    payload: { key: "orderNo", value: e.target.value },
                  })
                }
                className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Manufacturer Name
            </label>
            <input
              type="text"
              placeholder="e.g. Texas Instruments, Vicor..."
              value={manufacturerName}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "manufacturerName", value: e.target.value },
                })
              }
              className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none text-sm"
            />
          </div>

          {converterModel && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="text-sm font-bold text-blue-900 mb-3">🔗 Create DC-DC — Preview</h3>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex-1 min-w-[110px] bg-blue-900 border-2 border-blue-900 rounded-lg p-3 text-center shadow-sm">
                  <p className="text-xs text-blue-200 font-semibold uppercase tracking-wide mb-1">
                    DC-DC
                  </p>
                  <p className="text-sm font-bold text-white">
                    {serialNumber || "No SN"}
                    {qtyNum > 1 ? ` ×${qtyNum}` : ""}
                  </p>
                </div>
                <div className="text-blue-400 font-bold text-xl">←</div>
                <div className="flex-1 min-w-[110px] bg-white border-2 border-gray-300 rounded-lg p-3 text-center shadow-sm">
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                    Converter
                  </p>
                  <p className="text-sm font-bold text-gray-700">{converterModel}</p>
                </div>
              </div>
            </div>
          )}

          <div className="bg-yellow-50 border border-yellow-100 p-4 rounded-lg text-sm text-yellow-800">
            <p className="font-semibold mb-1">What happens when you create:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              {qtyNum > 1 ? (
                <>
                  <li>
                    {qtyNum} DC-DC units created with serial numbers: {serialNumber.trim() || "SN"}
                    -1 to {serialNumber.trim() || "SN"}-{qtyNum}
                  </li>
                  <li>Each unit gets Set1 with 9 empty test point rows</li>
                </>
              ) : (
                <>
                  <li>DC-DC unit saved to MongoDB with all entered details</li>
                  <li>Set1 is automatically created with 9 empty test point rows</li>
                </>
              )}
              <li>Default test points: 1, 2, 3, 4, 5, 6, 7, 8, 9</li>
              <li>You can upload calibration folder data after creation</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition font-semibold disabled:opacity-50"
          >
            {loading
              ? "Creating..."
              : `⚡ Create ${qtyNum > 1 ? qtyNum + " DC-DC Units" : "DC-DC Unit"}`}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateDCDC;
