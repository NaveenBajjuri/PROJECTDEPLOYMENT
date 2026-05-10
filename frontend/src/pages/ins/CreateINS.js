import imuService from "../../services/imuService";
import dcdcService from "../../services/dcdcService";
import insService from "../../services/insService";
// ============================================================
// src/pages/CreateINS.js — CREATE NEW INS PAGE
// UPDATED: Dropdowns to select existing DC-DC and IMU records
//          Removed qty field, removed manual IMU model selection
// ============================================================
import React, { useReducer, useEffect } from "react";
import {
  createDeviceReducer,
  createDeviceInitialState,
  CREATE_ACTIONS,
} from "../../reducers/createDeviceReducer";
import { useNavigate } from "react-router-dom";

function CreateINS() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(
    createDeviceReducer,
    createDeviceInitialState({
      serialNumber: "",
      scenario: "",
      selectedImuId: "",
      selectedDcdcId: "",
    })
  );
  const { fields, loading, error, imuList, dcdcList } = state;
  const { serialNumber, scenario, selectedImuId, selectedDcdcId } = fields;

  useEffect(() => {
    imuService
      .getAll()
      .then((res) => dispatch({ type: CREATE_ACTIONS.SET_LISTS, payload: { imuList: res.data } }))
      .catch(() => dispatch({ type: CREATE_ACTIONS.SET_LISTS, payload: { imuList: [] } }));
    dcdcService
      .getAll()
      .then((res) => dispatch({ type: CREATE_ACTIONS.SET_LISTS, payload: { dcdcList: res.data } }))
      .catch(() => dispatch({ type: CREATE_ACTIONS.SET_LISTS, payload: { dcdcList: [] } }));
  }, []);

  const selectedImu = imuList.find((i) => i._id === selectedImuId);
  const selectedDcdc = dcdcList.find((d) => d._id === selectedDcdcId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch({ type: CREATE_ACTIONS.SUBMIT_START });
    dispatch({ type: CREATE_ACTIONS.SUBMIT_ERROR, payload: "" });
    if (!serialNumber.trim()) {
      dispatch({ type: CREATE_ACTIONS.SUBMIT_ERROR, payload: "Serial number is required" });
      return;
    }
    try {
      await insService.create({
        serialNumber: serialNumber.trim(),
        scenario: scenario.trim(),
        imu: selectedImu?.serialNumber || "",
        dcdcSerialNo: selectedDcdc?.serialNumber || "",
        dcdcConverter: selectedDcdc?.converterModel || "",
      });
      navigate("/ins");
    } catch (err) {
      dispatch({
        type: CREATE_ACTIONS.SUBMIT_ERROR,
        payload: err.response?.data?.message || "Failed to create INS",
      });
    } finally {
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 md:p-8">
      <div className="bg-white p-6 md:p-10 rounded-2xl shadow-xl max-w-2xl w-full">
        <button
          onClick={() => navigate("/ins")}
          className="text-blue-900 text-sm mb-6 hover:underline flex items-center gap-1"
        >
          ← Back to INS List
        </button>
        <h2 className="text-2xl font-bold text-blue-900 mb-1">Create New INS</h2>
        <p className="text-gray-500 text-sm mb-6">
          Add a new Inertial Navigation System unit to the database
        </p>
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Serial Number */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Serial Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. SN-11, SN-12 ..."
              value={serialNumber}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "serialNumber", value: e.target.value },
                })
              }
              className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
              required
            />
            <p className="text-xs text-gray-400 mt-1">Unique serial number for this INS unit</p>
          </div>

          {/* Scenario */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Scenario</label>
            <input
              type="text"
              placeholder="e.g. Static Test, Dynamic Calibration ..."
              value={scenario}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "scenario", value: e.target.value },
                })
              }
              className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-blue-900 outline-none"
            />
          </div>

          {/* DC-DC Converter Dropdown */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>⚡</span> Select DC-DC Converter
            </h3>
            <select
              value={selectedDcdcId}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "selectedDcdcId", value: e.target.value },
                })
              }
              className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none bg-white"
            >
              <option value="">— Select DC-DC Converter —</option>
              {dcdcList.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.serialNumber}
                  {d.converterModel ? " — " + d.converterModel : ""}
                </option>
              ))}
            </select>
            {dcdcList.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">
                No DC-DC converters found.{" "}
                <span className="underline cursor-pointer" onClick={() => navigate("/dcdc/create")}>
                  Create one first.
                </span>
              </p>
            )}
            {selectedDcdc && (
              <div className="mt-2 text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded p-2">
                Selected: <strong>{selectedDcdc.serialNumber}</strong>
                {selectedDcdc.converterModel ? " — " + selectedDcdc.converterModel : ""}
              </div>
            )}
          </div>

          {/* IMU Dropdown */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>📡</span> Select IMU
            </h3>
            <select
              value={selectedImuId}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "selectedImuId", value: e.target.value },
                })
              }
              className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none bg-white"
            >
              <option value="">— Select IMU —</option>
              {imuList.map((im) => (
                <option key={im._id} value={im._id}>
                  {im.serialNumber}
                  {im.sensorModel ? " — " + im.sensorModel : ""}
                </option>
              ))}
            </select>
            {imuList.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">
                No IMU units found.{" "}
                <span className="underline cursor-pointer" onClick={() => navigate("/imu/create")}>
                  Create one first.
                </span>
              </p>
            )}
            {selectedImu && (
              <div className="mt-2 text-xs text-blue-700 bg-blue-50 border border-blue-100 rounded p-2">
                Selected: <strong>{selectedImu.serialNumber}</strong>
                {selectedImu.sensorModel ? " — " + selectedImu.sensorModel : ""}
              </div>
            )}
          </div>

          {/* Assembly Preview */}
          {(selectedImu || selectedDcdc) && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">
                🔗 Create INS — Assembly Preview
              </h3>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex-1 min-w-[110px] bg-blue-900 border-2 border-blue-900 rounded-lg p-3 text-center shadow-sm">
                  <p className="text-xs text-blue-200 font-semibold uppercase tracking-wide mb-1">
                    INS
                  </p>
                  <p className="text-sm font-bold text-white">{serialNumber || "No SN"}</p>
                </div>
                {selectedDcdc && (
                  <>
                    <div className="text-blue-400 font-bold text-xl">←</div>
                    <div className="flex-1 min-w-[110px] bg-white border-2 border-yellow-300 rounded-lg p-3 text-center shadow-sm">
                      <p className="text-xs text-yellow-600 font-semibold uppercase tracking-wide mb-1">
                        DC-DC
                      </p>
                      <p className="text-sm font-bold text-gray-700">{selectedDcdc.serialNumber}</p>
                    </div>
                  </>
                )}
                {selectedImu && (
                  <>
                    <div className="text-blue-400 font-bold text-xl">←</div>
                    <div className="flex-1 min-w-[110px] bg-white border-2 border-gray-300 rounded-lg p-3 text-center shadow-sm">
                      <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">
                        IMU
                      </p>
                      <p className="text-sm font-bold text-gray-700">{selectedImu.serialNumber}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Info */}
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg text-sm text-blue-800">
            <p className="font-semibold mb-1">What happens when you create:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>INS unit saved to MongoDB with all entered details</li>
              <li>Set1 is automatically created with 9 empty rows</li>
              <li>Default rows: -90°, -60°, -30°, -10°, 0°, 10°, 30°, 60°, 90°</li>
              <li>You can upload calibration folder data after creation</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-900 text-white py-3 rounded-lg hover:bg-blue-800 transition font-semibold disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create INS Unit"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateINS;
