"""
ml-service/main.py  v3
======================
FastAPI + PyTorch ANN for RCI calibration bias & misalignment.

FIXES applied (v2 -> v3):
  1. train_bias_net: ANN now learns rate [, temp] -> sensorValue only.
     The old version used (rate, sensorValue) -> sensorValue (tautology),
     producing meaningless bias estimates. Bias = predicted output at rate=0.
  2. train_misalign_net: ANN learns (rate, axis_i [, temp]) -> axis_j.
     axis_j was previously an input too (tautology). Now only axis_i and
     rate are inputs, giving a real cross-axis coupling estimate.
  3. ML_SERVICE_URL is consumed from os.environ (set by docker-compose).

Temperature is OPTIONAL:
  - Present  -> used as an extra ANN input feature
  - Absent   -> silently skipped

Input size is determined per-request at runtime (DynamicNet).
"""

from __future__ import annotations
import logging
from typing import List, Optional

import torch
import torch.nn as nn
import torch.optim as optim
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(message)s")
log = logging.getLogger("ml-service")

app = FastAPI(title="RCI ML Service", version="3.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DEVICE = torch.device("cpu")
EPOCHS = 300
LR     = 1e-3


# ── Schemas ──────────────────────────────────────────────────────────────────

class Reading(BaseModel):
    rate:     float
    gyroX:    Optional[float] = None
    gyroY:    Optional[float] = None
    gyroZ:    Optional[float] = None
    accX:     Optional[float] = None
    accY:     Optional[float] = None
    accZ:     Optional[float] = None
    temp:     Optional[float] = None
    accTemp:  Optional[float] = None
    errCount: Optional[float] = None

class PredictRequest(BaseModel):
    readings: List[Reading]

class BiasResult(BaseModel):
    x: Optional[float]
    y: Optional[float]
    z: Optional[float]

class PredictResponse(BaseModel):
    gyroBias:         BiasResult
    accBias:          BiasResult
    gyroMisalignment: List[List[float]]
    accMisalignment:  List[List[float]]
    method:           str = "ANN-PyTorch"
    epochs_trained:   int
    training_loss:    float
    used_temperature: bool


# ── Dynamic ANN ───────────────────────────────────────────────────────────────

class DynamicNet(nn.Module):
    """Input layer size is set at construction time."""
    def __init__(self, in_features: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, 64), nn.ReLU(),
            nn.Linear(64, 128),         nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(128, 64),         nn.ReLU(),
            nn.Linear(64, 1),
        )

    def forward(self, x):
        return self.net(x)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _t(data):
    return torch.tensor(data, dtype=torch.float32, device=DEVICE)

def _norm(col):
    """Normalise list -> (normalised_list, mean, std).  std is 1 if constant."""
    if not col:
        return [], 0.0, 1.0
    m = sum(col) / len(col)
    s = (sum((v - m) ** 2 for v in col) / max(len(col), 1)) ** 0.5
    if s == 0:
        s = 1.0
    return [(v - m) / s for v in col], m, s

def _has_temp(temps):
    """True if at least one value is non-zero (real temperature was provided)."""
    return any(t != 0.0 for t in temps)

def _train(X_data, y_data, in_features):
    """Generic training loop. Returns (model, final_loss)."""
    X = _t(X_data)
    y = _t([[v] for v in y_data])
    model   = DynamicNet(in_features).to(DEVICE)
    opt     = optim.Adam(model.parameters(), lr=LR)
    loss_fn = nn.MSELoss()
    model.train()
    final_loss = 0.0
    for _ in range(EPOCHS):
        opt.zero_grad()
        loss = loss_fn(model(X), y)
        loss.backward()
        opt.step()
        final_loss = loss.item()
    model.eval()
    return model, final_loss


# ── Training: bias ────────────────────────────────────────────────────────────

def train_bias_net(rates, sensor_vals, temps):
    """
    Train ANN to map  rate [, temp] -> sensor_value.
    Bias = predicted sensor value at rate = 0.

    FIX: inputs are (rate,) or (rate, temp) only.
    The old version included sensorVal as an input alongside rate,
    making it a tautological identity mapping that produced random bias
    values instead of a meaningful zero-rate intercept.

    Returns (final_loss, bias_at_zero).
    """
    if len(rates) < 2:
        return 0.0, float(sensor_vals[0]) if sensor_vals else 0.0

    use_temp    = _has_temp(temps)
    in_features = 2 if use_temp else 1

    r_n, r_m, r_s = _norm(rates)
    v_n, v_m, v_s = _norm(sensor_vals)

    if use_temp:
        t_n, t_m, t_s = _norm(temps)
        X_data = [[r, t] for r, t in zip(r_n, t_n)]
    else:
        X_data = [[r] for r in r_n]

    model, final_loss = _train(X_data, v_n, in_features)

    with torch.no_grad():
        r0 = (0.0 - r_m) / r_s
        # Use mean temperature (normalised = 0) when temp is active
        inp  = _t([[r0, 0.0]]) if use_temp else _t([[r0]])
        bias = model(inp).item() * v_s + v_m

    return final_loss, bias


# ── Training: misalignment ────────────────────────────────────────────────────

def train_misalign_net(rates, axis_i, axis_j, temps):
    """
    Learn cross-axis coupling M[i][j]:  axis_j ≈ M[i][j] * axis_i.

    ANN learns  (rate, axis_i [, temp]) -> axis_j.
    Coupling coefficient = predicted_j_at_zero / mean_abs(axis_i).

    FIX: axis_j was previously included as an input (tautology).
    Only axis_i (source) and rate are inputs now.

    Returns (coupling_coeff, final_loss).
    """
    if len(rates) < 2 or not any(v != 0 for v in axis_i):
        ai = sum(abs(v) for v in axis_i) / max(len(axis_i), 1)
        aj = sum(axis_j) / max(len(axis_j), 1)
        return (aj / ai) if ai != 0 else 0.0, 0.0

    use_temp    = _has_temp(temps)
    in_features = 3 if use_temp else 2

    r_n, r_m, r_s = _norm(rates)
    i_n, i_m, i_s = _norm(axis_i)
    j_n, j_m, j_s = _norm(axis_j)

    if use_temp:
        t_n, _, _ = _norm(temps)
        X_data = [[r, i, t] for r, i, t in zip(r_n, i_n, t_n)]
    else:
        X_data = [[r, i] for r, i in zip(r_n, i_n)]

    model, final_loss = _train(X_data, j_n, in_features)

    with torch.no_grad():
        # Predict axis_j at rate=0, axis_i at its mean (normalised = 0)
        inp    = _t([[0.0, 0.0, 0.0]]) if use_temp else _t([[0.0, 0.0]])
        j_pred = model(inp).item() * j_s + j_m

    # Coupling = axis_j_at_zero / mean_abs(axis_i)
    ai_mean  = sum(abs(v) for v in axis_i) / len(axis_i) or 1.0
    coupling = j_pred / ai_mean

    return coupling, final_loss


# ── /predict ──────────────────────────────────────────────────────────────────

@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    readings = req.readings
    if not readings:
        raise HTTPException(400, "No readings provided")

    rates   = [r.rate         for r in readings]
    gx_vals = [r.gyroX or 0.0 for r in readings]
    gy_vals = [r.gyroY or 0.0 for r in readings]
    gz_vals = [r.gyroZ or 0.0 for r in readings]
    ax_vals = [r.accX  or 0.0 for r in readings]
    ay_vals = [r.accY  or 0.0 for r in readings]
    az_vals = [r.accZ  or 0.0 for r in readings]
    gt      = [r.temp    or r.accTemp or 0.0 for r in readings]
    at      = [r.accTemp or r.temp    or 0.0 for r in readings]

    has_gyro  = any(r.gyroX is not None for r in readings)
    has_acc   = any(r.accX  is not None for r in readings)
    used_temp = _has_temp(gt) or _has_temp(at)

    log.info(f"Predict: rows={len(readings)} gyro={has_gyro} acc={has_acc} temp={used_temp}")

    total_loss, loss_count = 0.0, 0

    # ── Gyro bias ──────────────────────────────────────────────
    gbx = gby = gbz = None
    if has_gyro:
        l, gbx = train_bias_net(rates, gx_vals, gt); total_loss += l; loss_count += 1
        l, gby = train_bias_net(rates, gy_vals, gt); total_loss += l; loss_count += 1
        l, gbz = train_bias_net(rates, gz_vals, gt); total_loss += l; loss_count += 1

    # ── Acc bias ───────────────────────────────────────────────
    abx = aby = abz = None
    if has_acc:
        l, abx = train_bias_net(rates, ax_vals, at); total_loss += l; loss_count += 1
        l, aby = train_bias_net(rates, ay_vals, at); total_loss += l; loss_count += 1
        l, abz = train_bias_net(rates, az_vals, at); total_loss += l; loss_count += 1

    # ── Gyro misalignment ──────────────────────────────────────
    gyro_axes   = [gx_vals, gy_vals, gz_vals]
    gyro_matrix = [[0.0]*3 for _ in range(3)]
    if has_gyro:
        for i in range(3):
            for j in range(3):
                c, l = train_misalign_net(rates, gyro_axes[i], gyro_axes[j], gt)
                gyro_matrix[i][j] = round(c, 8)
                total_loss += l; loss_count += 1

    # ── Acc misalignment ───────────────────────────────────────
    acc_axes   = [ax_vals, ay_vals, az_vals]
    acc_matrix = [[0.0]*3 for _ in range(3)]
    if has_acc:
        for i in range(3):
            for j in range(3):
                c, l = train_misalign_net(rates, acc_axes[i], acc_axes[j], at)
                acc_matrix[i][j] = round(c, 8)
                total_loss += l; loss_count += 1

    avg_loss = total_loss / max(loss_count, 1)
    log.info(f"Done -- avg_loss={avg_loss:.6f}  used_temp={used_temp}")

    return PredictResponse(
        gyroBias=BiasResult(x=gbx, y=gby, z=gbz),
        accBias=BiasResult(x=abx, y=aby, z=abz),
        gyroMisalignment=gyro_matrix,
        accMisalignment=acc_matrix,
        method="ANN-PyTorch",
        epochs_trained=EPOCHS,
        training_loss=round(avg_loss, 8),
        used_temperature=used_temp,
    )


@app.get("/health")
def health():
    return {"status": "ok", "framework": f"PyTorch {torch.__version__}"}
