# Image cho Cloud Run: build frontend (Vite) rồi chạy Express + WebSocket trên cùng một port

# --- Bước 1: build frontend ---
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
# Vite nhúng biến VITE_* vào bundle lúc build (đều là giá trị public, không phải secret)
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_GITHUB_CLIENT_ID
ARG VITE_SENTRY_DSN
RUN npm run build

# --- Bước 2: image chạy production ---
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/dist ./dist
# server/db.json là DB dự phòng khi không có Supabase, nên user node cần quyền ghi
COPY --chown=node:node server ./server
COPY tsconfig.json ./
# Cloud Run truyền PORT (mặc định 8080); server đọc process.env.PORT
EXPOSE 8080
USER node
CMD ["npm", "start"]
