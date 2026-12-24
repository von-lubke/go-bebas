# syntax=docker/dockerfile:1.7

# Stage 1: Build static SPA bundle
FROM --platform=$BUILDPLATFORM node:22-alpine AS builder

WORKDIR /app

# Install dependencies with deterministic lockfile
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source and build production bundle
COPY index.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src

ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_ANON_KEY=""
ENV VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
ENV VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}

RUN npm run build

# Stage 2: Serve static assets with unprivileged Nginx
FROM nginxinc/nginx-unprivileged:alpine AS runtime

LABEL org.opencontainers.image.title="GoBebas" \
      org.opencontainers.image.description="Platform belajar bahasa pemrograman Go (Golang) interaktif langsung di browser tanpa limit." \
      org.opencontainers.image.source="https://github.com/von-lubke/go-bebas"

# Upgrade Alpine packages to pick up latest security patches
USER root
RUN apk upgrade --no-cache
USER 101

COPY --chown=101:101 nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder --chown=101:101 /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
