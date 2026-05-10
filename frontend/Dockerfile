# ============================================================
# frontend/Dockerfile
# ============================================================
# No REACT_APP_API_URL needed — API_BASE_URL="" in constants.
# nginx handles all proxying. Works on any IP automatically.
# ============================================================

FROM nginx:alpine

COPY build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
