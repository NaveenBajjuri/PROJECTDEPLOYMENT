# ── Stage 1: Base image ─────────────────────────────────────
# "FROM" = which OS/runtime to start with
# node:20-alpine = Node.js version 20 on Alpine Linux (tiny, fast)
FROM node:20-alpine

# ── Stage 2: Set working directory ──────────────────────────
# WORKDIR = inside the container, go to this folder
# Like doing: cd /app
WORKDIR /app

# ── Stage 3: Copy package files FIRST ───────────────────────
# We copy package.json before the rest of the code.
# WHY? Docker caches layers. If package.json hasn't changed,
# it skips npm install next time → much faster rebuilds.
COPY package*.json ./

# ── Stage 4: Install dependencies ───────────────────────────
# RUN = execute a command while building the image
# --omit=dev = skip nodemon and other dev tools (not needed in production)
RUN npm install --omit=dev

# ── Stage 5: Copy the rest of your code ─────────────────────
# COPY source destination
# "." = everything in backend/ folder → into /app inside container
COPY . .

# ── Stage 6: Expose port ─────────────────────────────────────
# EXPOSE tells Docker "this container listens on port 5000"
# Your server.js uses PORT=5000
EXPOSE 5000

# ── Stage 7: Start command ───────────────────────────────────
# CMD = the command that runs when the container starts
# This runs: node server.js
CMD ["node", "server.js"]