#!/bin/bash
set -e

# WuidTunnel Docker Entry Point Script

# Function to log messages
log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1"
}

# Function to start virtual display
start_virtual_display() {
    log "Starting virtual display..."
    
    # Start Xvfb (X Virtual Framebuffer)
    Xvfb :99 -screen 0 1920x1080x24 -ac +extension GLX +render -noreset &
    XVFB_PID=$!
    
    # Wait for X server to start
    sleep 2
    
    # Start window manager
    DISPLAY=:99 fluxbox &
    FLUXBOX_PID=$!
    
    # Start VNC server for remote access (optional)
    if [ "${ENABLE_VNC:-false}" = "true" ]; then
        log "Starting VNC server..."
        x11vnc -display :99 -nopw -listen localhost -xkb -ncache 10 -ncache_cr -forever &
        VNC_PID=$!
    fi
    
    log "Virtual display started (DISPLAY=:99)"
}

# Function to setup browsers
setup_browsers() {
    log "Setting up browsers..."
    
    # Create browser profiles directory
    mkdir -p /app/data/browser-profiles
    
    # Setup Chrome/Chromium
    if command -v chromium-browser >/dev/null 2>&1; then
        log "Chromium browser detected"
        export CHROME_BIN=$(which chromium-browser)
    fi
    
    # Setup Firefox
    if command -v firefox >/dev/null 2>&1; then
        log "Firefox browser detected"
        export FIREFOX_BIN=$(which firefox)
    fi
}

# Function to check system requirements
check_requirements() {
    log "Checking system requirements..."
    
    # Check if running in container
    if [ -f /.dockerenv ]; then
        log "Running in Docker container"
    fi
    
    # Check available memory
    MEMORY_KB=$(grep MemTotal /proc/meminfo | awk '{print $2}')
    MEMORY_GB=$((MEMORY_KB / 1024 / 1024))
    log "Available memory: ${MEMORY_GB}GB"
    
    if [ $MEMORY_GB -lt 2 ]; then
        log "WARNING: Low memory detected. Recommend at least 2GB for optimal performance."
    fi
    
    # Check disk space
    DISK_SPACE=$(df /app | tail -1 | awk '{print $4}')
    DISK_SPACE_GB=$((DISK_SPACE / 1024 / 1024))
    log "Available disk space: ${DISK_SPACE_GB}GB"
    
    if [ $DISK_SPACE_GB -lt 1 ]; then
        log "WARNING: Low disk space detected. Recommend at least 1GB free space."
    fi
}

# Function to initialize application
init_application() {
    log "Initializing WuidTunnel application..."
    
    # Create necessary directories
    mkdir -p /app/data/logs
    mkdir -p /app/data/screenshots
    mkdir -p /app/data/reports
    mkdir -p /app/data/temp
    
    # Set permissions
    chmod 755 /app/data
    chmod 755 /app/data/*
    
    # Initialize database if it doesn't exist
    if [ ! -f /app/data/wuid_tunnel.db ]; then
        log "Initializing database..."
        # Database will be created automatically by the application
    fi
    
    log "Application initialization completed"
}

# Function to handle shutdown
cleanup() {
    log "Shutting down WuidTunnel..."
    
    # Kill background processes
    if [ ! -z "$XVFB_PID" ]; then
        kill $XVFB_PID 2>/dev/null || true
    fi
    
    if [ ! -z "$FLUXBOX_PID" ]; then
        kill $FLUXBOX_PID 2>/dev/null || true
    fi
    
    if [ ! -z "$VNC_PID" ]; then
        kill $VNC_PID 2>/dev/null || true
    fi
    
    log "Cleanup completed"
    exit 0
}

# Set up signal handlers
trap cleanup SIGTERM SIGINT

# Main execution
main() {
    log "Starting WuidTunnel Docker container..."
    
    # Check system requirements
    check_requirements
    
    # Start virtual display if in headless mode
    if [ "${HEADLESS:-true}" = "true" ]; then
        start_virtual_display
    fi
    
    # Setup browsers
    setup_browsers
    
    # Initialize application
    init_application
    
    # Set environment variables
    export WUID_TUNNEL_DATA_DIR=${WUID_TUNNEL_DATA_DIR:-/app/data}
    export WUID_TUNNEL_LOG_LEVEL=${WUID_TUNNEL_LOG_LEVEL:-info}
    export WUID_TUNNEL_PORT=${WUID_TUNNEL_PORT:-8080}
    
    log "Environment configured:"
    log "  Data directory: $WUID_TUNNEL_DATA_DIR"
    log "  Log level: $WUID_TUNNEL_LOG_LEVEL"
    log "  Port: $WUID_TUNNEL_PORT"
    log "  Display: $DISPLAY"
    
    # Start the application
    log "Starting WuidTunnel application..."
    
    # Execute the command passed to the container
    exec "$@"
}

# Run main function
main "$@"