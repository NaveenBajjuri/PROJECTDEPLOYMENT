# ============================================================
# backend/Dockerfile — REFACTORED
# ============================================================
# Changes from original:
#   1. /app/uploads directory created inside image as a safe
#      fallback in case the Docker volume is not mounted.
#      (When the volume IS mounted, Docker overlays this dir.)
#   2. Ownership set so node user can write to it.
# ============================================================

FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer-cached unless package.json changes)
COPY package*.json ./
RUN npm install --omit=dev

# Copy source code
COPY . .

# ── NEW: Create uploads directory ─────────────────────────────
# The Docker volume will be mounted over this at runtime.
# This ensures the path always exists even without the volume.
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads

# Run as non-root user (best practice)
USER node

EXPOSE 5000

CMD ["node", "server.js"]
