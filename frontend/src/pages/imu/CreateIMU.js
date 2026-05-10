import {
  CREATE_ACTIONS,
  createDeviceReducer,
  createDeviceInitialState,
} from "../../reducers/createDeviceReducer";
import imuService from "../../services/imuService";
// ============================================================
// src/pages/CreateIMU.js — CREATE NEW IMU MODULE PAGE
// UPDATED: Qty now creates multiple units with suffixed serial numbers
// ============================================================
import React, { useReducer } from "react";
import { useNavigate } from "react-router-dom";

const SENSOR_MODELS = ["MPU-6050", "MPU-9250", "ICM-20948", "BNO055", "LSM9DS1"];

function CreateIMU() {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(
    createDeviceReducer,
    createDeviceInitialState({
      serialNumber: "",
      sensorModel: "",
      partNo: "",
      orderNo: "",
      manufacturerName: "",
      qty: 1,
    })
  );
  const { fields, loading, error, successMsg } = state;
  const { serialNumber, sensorModel, partNo, orderNo, manufacturerName, qty } = fields;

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
      const res = await imuService.create({
        serialNumber: serialNumber.trim(),
        sensorModel: sensorModel.trim(),
        partNo: partNo.trim(),
        orderNo: orderNo.trim(),
        manufacturerName: manufacturerName.trim(),
        qty: parseInt(qty, 10) || 1,
      });

      const q = parseInt(qty, 10) || 1;
      if (q > 1 && res.data.created) {
        // Show success with list of created serial numbers, then navigate
        dispatch({
          type: CREATE_ACTIONS.SUBMIT_SUCCESS,
          payload: `Created ${res.data.created.length} unit(s): ${res.data.created.join(", ")}`,
        });
        setTimeout(() => navigate("/imu"), 2500);
      } else {
        navigate("/imu");
      }
    } catch (err) {
      dispatch({
        type: CREATE_ACTIONS.SUBMIT_ERROR,
        payload: err.response?.data?.message || "Failed to create IMU module",
      });
    } finally {
    }
  };

  const qtyNum = parseInt(qty, 10) || 1;

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 md:p-8">
      <div className="bg-white p-6 md:p-10 rounded-2xl shadow-xl max-w-2xl w-full">
        <button
          onClick={() => navigate("/imu")}
          className="text-blue-900 text-sm mb-6 hover:underline flex items-center gap-1"
        >
          ← Back to IMU List
        </button>
        <div className="flex items-center gap-3 mb-1">
          <span className="text-3xl">📡</span>
          <h2 className="text-2xl font-bold text-blue-900">Create New IMU</h2>
        </div>
        <p className="text-gray-500 text-sm mb-6">
          Add a new Inertial Measurement Unit to the database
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Serial Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. SN-IMU-001"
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
                  : "Unique serial number for this IMU unit"}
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

          {/* Sensor Model */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>📡</span> Sensor Model
            </h3>
            <div className="flex flex-wrap gap-3 mb-3">
              {SENSOR_MODELS.map((model) => (
                <button
                  type="button"
                  key={model}
                  onClick={() =>
                    dispatch({
                      type: CREATE_ACTIONS.SET_FIELD,
                      payload: { key: "sensorModel", value: model },
                    })
                  }
                  className={
                    "px-5 py-2 rounded-full border text-sm font-semibold transition " +
                    (sensorModel === model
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
              placeholder="Or type sensor model manually..."
              value={sensorModel}
              onChange={(e) =>
                dispatch({
                  type: CREATE_ACTIONS.SET_FIELD,
                  payload: { key: "sensorModel", value: e.target.value },
                })
              }
              className="w-full border p-2.5 rounded-lg text-sm focus:ring-2 focus:ring-blue-900 outline-none"
            />
            {sensorModel && (
              <p className="text-xs text-blue-700 mt-1">
                Selected Model: <strong>{sensorModel}</strong>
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
              placeholder="e.g. InvenSense, Bosch, STMicroelectronics..."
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

          <div className="bg-yellow-50 border border-yellow-100 p-4 rounded-lg text-sm text-yellow-800">
            <p className="font-semibold mb-1">What happens when you create:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              {qtyNum > 1 ? (
                <>
                  <li>
                    {qtyNum} IMU units created with serial numbers: {serialNumber.trim() || "SN"}-1
                    to {serialNumber.trim() || "SN"}-{qtyNum}
                  </li>
                  <li>Each unit gets Set1 with 9 empty test point rows</li>
                </>
              ) : (
                <>
                  <li>IMU unit saved to MongoDB with all entered details</li>
                  <li>Set1 is automatically created with 9 empty test point rows</li>
                </>
              )}
              <li>Default test points: 1 through 9</li>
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
              : `📡 Create ${qtyNum > 1 ? qtyNum + " IMU Units" : "IMU Unit"}`}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateIMU;
