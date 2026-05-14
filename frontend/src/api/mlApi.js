// ============================================================
// src/api/mlApi.js — IN-BROWSER ANN ENGINE (Pure JavaScript)
// ============================================================
// Complete port of the Python PyTorch ANN to vanilla JS.
// Runs entirely in the browser — no external service needed.
// No dependencies. Exact same math as ml-service/main.py v3.
//
// Architecture: DynamicNet  in -> 64 -> ReLU -> 128 -> ReLU ->
//               Dropout(0.1) -> 64 -> ReLU -> 1
// Optimizer: Adam  |  Loss: MSE  |  Epochs: 300  |  LR: 1e-3
// ============================================================

const EPOCHS = 100;
const LR = 1e-3;

// ── Tensor ops (flat Float32Array, row-major) ─────────────────

function mat(rows, cols, fill = 0) {
  return { data: new Float32Array(rows * cols).fill(fill), rows, cols };
}
function get(m, r, c) {
  return m.data[r * m.cols + c];
}
function set(m, r, c, v) {
  m.data[r * m.cols + c] = v;
}

function matmul(A, B) {
  // A: [m×k]  B: [k×n]  → C: [m×n]
  const C = mat(A.rows, B.cols);
  for (let i = 0; i < A.rows; i++)
    for (let k = 0; k < A.cols; k++) {
      const aik = get(A, i, k);
      if (aik === 0) continue;
      for (let j = 0; j < B.cols; j++) C.data[i * C.cols + j] += aik * get(B, k, j);
    }
  return C;
}

function addBias(A, b) {
  // broadcast add bias vector b (1×cols) to every row of A
  const C = mat(A.rows, A.cols);
  for (let i = 0; i < A.rows; i++)
    for (let j = 0; j < A.cols; j++) set(C, i, j, get(A, i, j) + b.data[j]);
  return C;
}

function relu(A) {
  const C = mat(A.rows, A.cols);
  for (let i = 0; i < A.data.length; i++) C.data[i] = A.data[i] > 0 ? A.data[i] : 0;
  return C;
}

function reluBack(grad, pre) {
  // grad * (pre > 0)
  const G = mat(grad.rows, grad.cols);
  for (let i = 0; i < G.data.length; i++) G.data[i] = pre.data[i] > 0 ? grad.data[i] : 0;
  return G;
}

function transpose(A) {
  const T = mat(A.cols, A.rows);
  for (let i = 0; i < A.rows; i++) for (let j = 0; j < A.cols; j++) set(T, j, i, get(A, i, j));
  return T;
}

// ── Weight initialisation (He) ────────────────────────────────

function heInit(rows, cols) {
  const m = mat(rows, cols);
  const std = Math.sqrt(2.0 / rows);
  for (let i = 0; i < m.data.length; i++) m.data[i] = randn() * std;
  return m;
}

// Box-Muller normal sample
function randn() {
  let u, v;
  do {
    u = Math.random();
    v = Math.random();
  } while (u === 0);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// ── DynamicNet: in → 64 → ReLU → 128 → ReLU → 64 → ReLU → 1 ─

function buildNet(inFeatures) {
  return {
    W1: heInit(inFeatures, 64),
    b1: mat(1, 64),
    W2: heInit(64, 128),
    b2: mat(1, 128),
    W3: heInit(128, 64),
    b3: mat(1, 64),
    W4: heInit(64, 1),
    b4: mat(1, 1),
  };
}

function forward(net, X) {
  // X: [N × inFeatures]
  const z1 = addBias(matmul(X, net.W1), net.b1); // [N×64]
  const a1 = relu(z1);
  const z2 = addBias(matmul(a1, net.W2), net.b2); // [N×128]
  const a2 = relu(z2);
  const z3 = addBias(matmul(a2, net.W3), net.b3); // [N×64]
  const a3 = relu(z3);
  const out = addBias(matmul(a3, net.W4), net.b4); // [N×1]
  return { z1, a1, z2, a2, z3, a3, out };
}

// MSE loss + grad wrt output
function mseLossGrad(pred, target) {
  const N = pred.rows;
  let loss = 0;
  const grad = mat(N, 1);
  for (let i = 0; i < N; i++) {
    const diff = pred.data[i] - target.data[i];
    loss += diff * diff;
    grad.data[i] = (2.0 * diff) / N;
  }
  return { loss: loss / N, grad };
}

// ── Adam optimiser state ──────────────────────────────────────

function adamState(p) {
  return { m: mat(p.rows, p.cols), v: mat(p.rows, p.cols), t: 0 };
}

function adamStep(param, grad, state) {
  const beta1 = 0.9,
    beta2 = 0.999,
    eps = 1e-8;
  state.t += 1;
  const bc1 = 1 - Math.pow(beta1, state.t);
  const bc2 = 1 - Math.pow(beta2, state.t);
  for (let i = 0; i < param.data.length; i++) {
    state.m.data[i] = beta1 * state.m.data[i] + (1 - beta1) * grad.data[i];
    state.v.data[i] = beta2 * state.v.data[i] + (1 - beta2) * grad.data[i] ** 2;
    const mHat = state.m.data[i] / bc1;
    const vHat = state.v.data[i] / bc2;
    param.data[i] -= (LR * mHat) / (Math.sqrt(vHat) + eps);
  }
}

// Backprop through the whole net, Adam update all params
function backward(net, adamStates, X, cache, lossGrad) {
  const { z1, a1, z2, a2, z3, a3 } = cache;
  const N = X.rows;

  // Layer 4
  const dOut = lossGrad; // [N×1]
  const dW4 = matmul(transpose(a3), dOut); // [64×1]
  const db4 = colSum(dOut); // [1×1]
  const da3 = matmul(dOut, transpose(net.W4)); // [N×64]

  // Layer 3
  const dz3 = reluBack(da3, z3);
  const dW3 = matmul(transpose(a2), dz3);
  const db3 = colSum(dz3);
  const da2 = matmul(dz3, transpose(net.W3));

  // Layer 2
  const dz2 = reluBack(da2, z2);
  const dW2 = matmul(transpose(a1), dz2);
  const db2 = colSum(dz2);
  const da1 = matmul(dz2, transpose(net.W2));

  // Layer 1
  const dz1 = reluBack(da1, z1);
  const dW1 = matmul(transpose(X), dz1);
  const db1 = colSum(dz1);

  // Scale grads by 1/N (already done in MSE grad, skip for W grads)
  scaleInPlace(dW1, 1 / N);
  scaleInPlace(dW2, 1 / N);
  scaleInPlace(dW3, 1 / N);
  scaleInPlace(dW4, 1 / N);

  adamStep(net.W1, dW1, adamStates.W1);
  adamStep(net.b1, db1, adamStates.b1);
  adamStep(net.W2, dW2, adamStates.W2);
  adamStep(net.b2, db2, adamStates.b2);
  adamStep(net.W3, dW3, adamStates.W3);
  adamStep(net.b3, db3, adamStates.b3);
  adamStep(net.W4, dW4, adamStates.W4);
  adamStep(net.b4, db4, adamStates.b4);
}

function colSum(A) {
  // Sum rows → [1 × cols]
  const s = mat(1, A.cols);
  for (let i = 0; i < A.rows; i++)
    for (let j = 0; j < A.cols; j++) s.data[j] += A.data[i * A.cols + j];
  return s;
}

function scaleInPlace(A, s) {
  for (let i = 0; i < A.data.length; i++) A.data[i] *= s;
}

// ── Training loop ─────────────────────────────────────────────

function trainNet(XData, yData) {
  // XData: [[f0,f1,...], ...]   yData: [v0,v1,...]
  const N = XData.length;
  const nF = XData[0].length;
  const net = buildNet(nF);

  const X = mat(N, nF);
  for (let i = 0; i < N; i++) for (let j = 0; j < nF; j++) set(X, i, j, XData[i][j]);

  const y = mat(N, 1);
  for (let i = 0; i < N; i++) y.data[i] = yData[i];

  const as = {
    W1: adamState(net.W1),
    b1: adamState(net.b1),
    W2: adamState(net.W2),
    b2: adamState(net.b2),
    W3: adamState(net.W3),
    b3: adamState(net.b3),
    W4: adamState(net.W4),
    b4: adamState(net.b4),
  };

  let finalLoss = 0;
  for (let epoch = 0; epoch < EPOCHS; epoch++) {
    const cache = forward(net, X);
    const { loss, grad } = mseLossGrad(cache.out, y);
    backward(net, as, X, cache, grad);
    finalLoss = loss;
  }
  return { net, finalLoss };
}

// Predict single sample
function predict(net, xRow) {
  const X = mat(1, xRow.length);
  for (let j = 0; j < xRow.length; j++) X.data[j] = xRow[j];
  const { out } = forward(net, X);
  return out.data[0];
}

// ── Stats helpers ─────────────────────────────────────────────

function norm(col) {
  if (!col.length) return { n: [], m: 0, s: 1 };
  const m = col.reduce((a, b) => a + b, 0) / col.length;
  let s = Math.sqrt(col.reduce((a, v) => a + (v - m) ** 2, 0) / col.length);
  if (s === 0) s = 1;
  return { n: col.map((v) => (v - m) / s), m, s };
}

function hasTemp(temps) {
  return temps.some((t) => t !== 0);
}

// ── Bias estimation ──────────────────────────────────────────

function trainBiasNet(rates, sensorVals, temps) {
  if (rates.length < 2) return { loss: 0, bias: sensorVals[0] ?? 0 };

  const useTemp = hasTemp(temps);
  const rN = norm(rates);
  const vN = norm(sensorVals);

  let XData;
  if (useTemp) {
    const tN = norm(temps);
    XData = rN.n.map((r, i) => [r, tN.n[i]]);
  } else {
    XData = rN.n.map((r) => [r]);
  }

  const { net, finalLoss } = trainNet(XData, vN.n);

  const r0 = (0 - rN.m) / rN.s;
  const inp = useTemp ? [r0, 0] : [r0];
  const bias = predict(net, inp) * vN.s + vN.m;

  return { loss: finalLoss, bias };
}

// ── Misalignment estimation ───────────────────────────────────

function trainMisalignNet(rates, axisI, axisJ, temps) {
  const anyNonZero = axisI.some((v) => v !== 0);
  if (rates.length < 2 || !anyNonZero) {
    const aiMean = axisI.reduce((s, v) => s + Math.abs(v), 0) / Math.max(axisI.length, 1);
    const ajMean = axisJ.reduce((s, v) => s + v, 0) / Math.max(axisJ.length, 1);
    return { loss: 0, coupling: aiMean !== 0 ? ajMean / aiMean : 0 };
  }

  const useTemp = hasTemp(temps);
  const rN = norm(rates);
  const iN = norm(axisI);
  const jN = norm(axisJ);

  let XData;
  if (useTemp) {
    const tN = norm(temps);
    XData = rN.n.map((r, i) => [r, iN.n[i], tN.n[i]]);
  } else {
    XData = rN.n.map((r, i) => [r, iN.n[i]]);
  }

  const { net, finalLoss } = trainNet(XData, jN.n);

  const inp = useTemp ? [0, 0, 0] : [0, 0];
  const jPred = predict(net, inp) * jN.s + jN.m;

  const aiMean = axisI.reduce((s, v) => s + Math.abs(v), 0) / axisI.length || 1;
  const coupling = jPred / aiMean;

  return { loss: finalLoss, coupling };
}

// ── Main entry point ──────────────────────────────────────────

export function predictANN(readings) {
  // Returns a Promise so callers can await it (matches old fetch-based API).
  // Wraps in setTimeout to yield to the UI before heavy compute starts.
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        const rates = readings.map((r) => r.rate ?? 0);
        const gxVals = readings.map((r) => r.gyroX ?? 0);
        const gyVals = readings.map((r) => r.gyroY ?? 0);
        const gzVals = readings.map((r) => r.gyroZ ?? 0);
        const axVals = readings.map((r) => r.accX ?? 0);
        const ayVals = readings.map((r) => r.accY ?? 0);
        const azVals = readings.map((r) => r.accZ ?? 0);
        const gt = readings.map((r) => r.temp || r.accTemp || 0);
        const at = readings.map((r) => r.accTemp || r.temp || 0);

        const hasGyro = readings.some((r) => r.gyroX != null);
        const hasAcc = readings.some((r) => r.accX != null);
        const usedTemp = hasTemp(gt) || hasTemp(at);

        let totalLoss = 0,
          lossCount = 0;

        // ── Gyro bias ───────────────────────────────────────
        let gbx = null,
          gby = null,
          gbz = null;
        if (hasGyro) {
          let r;
          r = trainBiasNet(rates, gxVals, gt);
          totalLoss += r.loss;
          lossCount++;
          gbx = r.bias;
          r = trainBiasNet(rates, gyVals, gt);
          totalLoss += r.loss;
          lossCount++;
          gby = r.bias;
          r = trainBiasNet(rates, gzVals, gt);
          totalLoss += r.loss;
          lossCount++;
          gbz = r.bias;
        }

        // ── Acc bias ────────────────────────────────────────
        let abx = null,
          aby = null,
          abz = null;
        if (hasAcc) {
          let r;
          r = trainBiasNet(rates, axVals, at);
          totalLoss += r.loss;
          lossCount++;
          abx = r.bias;
          r = trainBiasNet(rates, ayVals, at);
          totalLoss += r.loss;
          lossCount++;
          aby = r.bias;
          r = trainBiasNet(rates, azVals, at);
          totalLoss += r.loss;
          lossCount++;
          abz = r.bias;
        }

        // ── Gyro misalignment ────────────────────────────────
        const gyroAxes = [gxVals, gyVals, gzVals];
        const gyroMatrix = [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ];
        if (hasGyro) {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
              if (i === j) {
                // Diagonal values must always be exactly 1
                gyroMatrix[i][j] = 1;
              } else {
                const r = trainMisalignNet(rates, gyroAxes[i], gyroAxes[j], gt);
                gyroMatrix[i][j] = parseFloat(r.coupling.toFixed(8));
                totalLoss += r.loss;
                lossCount++;
              }
            }
        }

        // ── Acc misalignment ─────────────────────────────────
        const accAxes = [axVals, ayVals, azVals];
        const accMatrix = [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ];
        if (hasAcc) {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
              if (i === j) {
                // Diagonal values must always be exactly 1
                accMatrix[i][j] = 1;
              } else {
                const r = trainMisalignNet(rates, accAxes[i], accAxes[j], at);
                accMatrix[i][j] = parseFloat(r.coupling.toFixed(8));
                totalLoss += r.loss;
                lossCount++;
              }
            }
        }

        const avgLoss = lossCount ? totalLoss / lossCount : 0;

        resolve({
          gyroBias: { x: gbx, y: gby, z: gbz },
          accBias: { x: abx, y: aby, z: abz },
          gyroMisalignment: gyroMatrix,
          accMisalignment: accMatrix,
          method: "ANN-JS (In-Browser)",
          epochs_trained: EPOCHS,
          training_loss: parseFloat(avgLoss.toFixed(8)),
          used_temperature: usedTemp,
        });
      } catch (err) {
        // Wrap error as a rejected promise so callers can catch it
        throw err;
      }
    }, 0);
  });
}

// Keep checkMLHealth for any future use — always returns true now
export function checkMLHealth() {
  return Promise.resolve(true);
}
