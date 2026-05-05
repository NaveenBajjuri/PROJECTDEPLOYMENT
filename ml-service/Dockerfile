# ── ml-service/Dockerfile ─────────────────────────────────────
# Lightweight Python image; PyTorch CPU-only wheel keeps the image ~800 MB.
FROM python:3.11-slim

WORKDIR /app

# Install build dependencies (needed by some torch wheels)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ && \
    rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Install PyTorch CPU-only to keep the image lean
RUN pip install --no-cache-dir \
    torch==2.3.0 --index-url https://download.pytorch.org/whl/cpu

RUN pip install --no-cache-dir \
    fastapi==0.111.0 \
    uvicorn[standard]==0.29.0 \
    pydantic==2.7.1

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
