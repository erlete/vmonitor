FROM node:24-slim AS base

# Do everything as root first
USER root
RUN mkdir -p /app /var/log/app \
  && chown -R node:node /app /var/log/app

WORKDIR /app

# Drop privileges for all following stages
USER node

# ------------------------------------------------------------
# Build stage: install all deps, build backend+frontend, deploy prod bundles
# ------------------------------------------------------------
FROM base AS build

# Copy lockfile + root package
COPY --chown=node:node package-lock.json package.json ./

# Copy scripts folder for build tooling
COPY --chown=node:node scripts/ scripts/

# Copy package manifests for npm workspaces
COPY --chown=node:node backend/package.json backend/package.json
COPY --chown=node:node frontend/package.json frontend/package.json
# Install all deps for all workspaces (dev+prod)
RUN npm ci

# Now copy the full source tree
COPY --chown=node:node . .

# Build each app explicitly
# backend: uses "build:prod" script from @vmonitor/backend
RUN npm run build:prod --workspace=@vmonitor/backend

# frontend: uses "build" script from frontend (Next.js)
RUN npm run build --workspace=frontend

# Create minimal prod bundles (install only prod deps in separate dirs)
RUN mkdir -p /prod/backend /prod/frontend \
  && cp -r backend/package.json backend/dist /prod/backend/ \
  && cp -r frontend/package.json frontend/.next /prod/frontend/ \
  && cd /prod/backend && npm ci --omit=dev \
  && cd /prod/frontend && npm ci --omit=dev

# ------------------------------------------------------------
# Backend – dev image
# ------------------------------------------------------------
FROM base AS backend-dev

# osv-scanner binary version (Phase 5a - hybrid multi-ecosystem matching).
ARG OSV_SCANNER_VERSION=2.4.0
# Optional Go toolchain for reachability call-analysis (Phase 5 reachability).
# Off by default to keep the image small; enable with
# `--build-arg INSTALL_GO_TOOLCHAIN=true`. Reachability degrades gracefully when
# the toolchain is absent (findings stay `unknown`).
ARG INSTALL_GO_TOOLCHAIN=false
ARG GO_VERSION=1.23.4

# Install ps for Nest CLI watch (tree-kill) + the osv-scanner binary:
USER root
RUN apt-get update \
  && apt-get install -y --no-install-recommends procps curl ca-certificates \
  && ARCH="$(dpkg --print-architecture)" \
  && case "$ARCH" in arm64) OSVARCH=arm64 ;; *) OSVARCH=amd64 ;; esac \
  && curl -fsSL -o /usr/local/bin/osv-scanner \
       "https://github.com/google/osv-scanner/releases/download/v${OSV_SCANNER_VERSION}/osv-scanner_linux_${OSVARCH}" \
  && chmod +x /usr/local/bin/osv-scanner \
  && /usr/local/bin/osv-scanner --version \
  && rm -rf /var/lib/apt/lists/*
# Optional Go toolchain (gated by INSTALL_GO_TOOLCHAIN).
RUN if [ "$INSTALL_GO_TOOLCHAIN" = "true" ]; then \
      ARCH="$(dpkg --print-architecture)" \
      && case "$ARCH" in arm64) GOARCH=arm64 ;; *) GOARCH=amd64 ;; esac \
      && curl -fsSL -o /tmp/go.tgz "https://go.dev/dl/go${GO_VERSION}.linux-${GOARCH}.tar.gz" \
      && tar -C /usr/local -xzf /tmp/go.tgz \
      && rm /tmp/go.tgz \
      && /usr/local/go/bin/go version; \
    fi
ENV PATH="/usr/local/go/bin:${PATH}"
USER node

WORKDIR /app

# Copy scripts folder for build tooling
COPY --chown=node:node scripts/ scripts/

# Minimal context for deps: lockfile + package manifests
COPY --chown=node:node package-lock.json package.json ./
COPY --chown=node:node backend/package.json backend/package.json
COPY --chown=node:node frontend/package.json frontend/package.json
# Pre-install deps (used when no volume mount)
RUN npm ci

# Bring in full source (will be overwritten by volume mount in dev)
COPY --chown=node:node . .

WORKDIR /app/backend
EXPOSE 3000

# Dev script – run directly from image deps
CMD ["npm", "run", "start:dev"]

# ------------------------------------------------------------
# Backend – prod image
# ------------------------------------------------------------
FROM base AS backend-prod

ENV NODE_ENV=production
WORKDIR /app

# osv-scanner binary (Phase 5a - hybrid multi-ecosystem matching).
ARG OSV_SCANNER_VERSION=2.4.0
# Optional Go toolchain for reachability call-analysis (Phase 5 reachability).
# Off by default; enable with `--build-arg INSTALL_GO_TOOLCHAIN=true`.
ARG INSTALL_GO_TOOLCHAIN=false
ARG GO_VERSION=1.23.4
USER root
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl ca-certificates \
  && ARCH="$(dpkg --print-architecture)" \
  && case "$ARCH" in arm64) OSVARCH=arm64 ;; *) OSVARCH=amd64 ;; esac \
  && curl -fsSL -o /usr/local/bin/osv-scanner \
       "https://github.com/google/osv-scanner/releases/download/v${OSV_SCANNER_VERSION}/osv-scanner_linux_${OSVARCH}" \
  && chmod +x /usr/local/bin/osv-scanner \
  && /usr/local/bin/osv-scanner --version \
  && rm -rf /var/lib/apt/lists/*
# Optional Go toolchain (gated by INSTALL_GO_TOOLCHAIN).
RUN if [ "$INSTALL_GO_TOOLCHAIN" = "true" ]; then \
      ARCH="$(dpkg --print-architecture)" \
      && case "$ARCH" in arm64) GOARCH=arm64 ;; *) GOARCH=amd64 ;; esac \
      && curl -fsSL -o /tmp/go.tgz "https://go.dev/dl/go${GO_VERSION}.linux-${GOARCH}.tar.gz" \
      && tar -C /usr/local -xzf /tmp/go.tgz \
      && rm /tmp/go.tgz \
      && /usr/local/go/bin/go version; \
    fi
ENV PATH="/usr/local/go/bin:${PATH}"
USER node

# Copy the deployed minimal bundle for backend
COPY --chown=node:node --from=build /prod/backend ./

EXPOSE 3000

# Uses backend package.json "start:prod" (no cross-env needed anymore)
CMD ["npm", "run", "start:prod"]

# ------------------------------------------------------------
# Frontend – dev image
# ------------------------------------------------------------
FROM base AS frontend-dev

WORKDIR /app

# Copy scripts folder for build tooling
COPY --chown=node:node scripts/ scripts/

# Same deps setup as backend-dev
COPY --chown=node:node package-lock.json package.json ./
COPY --chown=node:node backend/package.json backend/package.json
COPY --chown=node:node frontend/package.json frontend/package.json
RUN npm ci

COPY --chown=node:node . .

WORKDIR /app/frontend
EXPOSE 3000

# Dev script – run directly from image deps
CMD ["npm", "run", "start:dev"]

# ------------------------------------------------------------
# Frontend – prod image
# ------------------------------------------------------------
FROM base AS frontend-prod

ENV NODE_ENV=production
WORKDIR /app

# Deployed minimal bundle for frontend
COPY --chown=node:node --from=build /prod/frontend ./

EXPOSE 3000

# Uses frontend package.json "start:prod" (whatever you define there)
CMD ["npm", "run", "start:prod"]
