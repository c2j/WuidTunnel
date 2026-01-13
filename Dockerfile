# Multi-stage build for WuidTunnel
FROM node:18-alpine AS frontend-builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build frontend
RUN npm run build

# Rust builder stage
FROM rust:1.75-slim AS rust-builder

# Install system dependencies
RUN apt-get update && apt-get install -y \
    pkg-config \
    libssl-dev \
    libwebkit2gtk-4.0-dev \
    libgtk-3-dev \
    libayatana-appindicator3-dev \
    librsvg2-dev \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy Rust source
COPY src-tauri/ ./src-tauri/
COPY --from=frontend-builder /app/dist ./dist

# Build Rust application
WORKDIR /app/src-tauri
RUN cargo build --release

# Runtime stage
FROM ubuntu:22.04

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    libwebkit2gtk-4.0-37 \
    libgtk-3-0 \
    libayatana-appindicator3-1 \
    ca-certificates \
    curl \
    wget \
    xvfb \
    x11vnc \
    fluxbox \
    chromium-browser \
    firefox \
    && rm -rf /var/lib/apt/lists/*

# Create app user
RUN useradd -m -s /bin/bash wuidtunnel

# Set working directory
WORKDIR /app

# Copy built application
COPY --from=rust-builder /app/src-tauri/target/release/wuid-tunnel ./
COPY --from=frontend-builder /app/dist ./dist

# Copy configuration files
COPY tauri.conf.json ./
COPY scripts/ ./scripts/

# Set permissions
RUN chown -R wuidtunnel:wuidtunnel /app
RUN chmod +x ./wuid-tunnel

# Create data directory
RUN mkdir -p /app/data && chown wuidtunnel:wuidtunnel /app/data

# Switch to app user
USER wuidtunnel

# Expose ports
EXPOSE 8080 5900

# Environment variables
ENV DISPLAY=:99
ENV WUID_TUNNEL_DATA_DIR=/app/data
ENV WUID_TUNNEL_LOG_LEVEL=info

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8080/health || exit 1

# Start script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["./wuid-tunnel"]