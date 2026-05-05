# ══════════════════════════════════════
# STAGE 1: Build the React app
# ══════════════════════════════════════
# We call this stage "build" so Stage 2 can reference it
FROM node:20-alpine AS build

WORKDIR /app

# Copy and install dependencies
COPY package*.json ./
RUN npm install

# Copy all source code
COPY . .

# Build the production React app
# This creates the /app/build folder with static HTML/JS/CSS
RUN npm run build

# ══════════════════════════════════════
# STAGE 2: Serve with Nginx
# ══════════════════════════════════════
# nginx:alpine = tiny web server image
# We only take the /app/build folder from Stage 1
FROM nginx:alpine

# Copy the built React files into Nginx's web root
COPY --from=build /app/build /usr/share/nginx/html

# Copy our custom Nginx config (see next section)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Nginx listens on port 80
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]