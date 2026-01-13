#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Build configuration
const config = {
  // Target platforms for cross-compilation
  targets: {
    windows: ['x86_64-pc-windows-msvc'],
    macos: ['x86_64-apple-darwin', 'aarch64-apple-darwin'],
    linux: ['x86_64-unknown-linux-gnu']
  },
  
  // Output directory
  outputDir: 'dist-tauri',
  
  // Build modes
  modes: ['debug', 'release'],
  
  // Bundle formats
  bundles: {
    windows: ['msi', 'nsis'],
    macos: ['dmg', 'app'],
    linux: ['deb', 'appimage']
  }
};

// Utility functions
function log(message, level = 'info') {
  const timestamp = new Date().toISOString();
  const prefix = {
    info: '📋',
    success: '✅',
    warning: '⚠️',
    error: '❌'
  }[level];
  
  console.log(`${prefix} [${timestamp}] ${message}`);
}

function execCommand(command, options = {}) {
  log(`Executing: ${command}`);
  try {
    const result = execSync(command, { 
      stdio: 'inherit', 
      encoding: 'utf8',
      ...options 
    });
    return result;
  } catch (error) {
    log(`Command failed: ${error.message}`, 'error');
    throw error;
  }
}

function getCurrentPlatform() {
  const platform = os.platform();
  switch (platform) {
    case 'win32':
      return 'windows';
    case 'darwin':
      return 'macos';
    case 'linux':
      return 'linux';
    default:
      throw new Error(`Unsupported platform: ${platform}`);
  }
}

function ensureDirectoryExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    log(`Created directory: ${dir}`);
  }
}

function copyFile(src, dest) {
  ensureDirectoryExists(path.dirname(dest));
  fs.copyFileSync(src, dest);
  log(`Copied: ${src} -> ${dest}`);
}

function getPackageVersion() {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  return packageJson.version;
}

function updateTauriConfig(updates) {
  const configPath = 'tauri.conf.json';
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  
  Object.assign(config, updates);
  
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  log(`Updated Tauri config: ${configPath}`);
}

// Build functions
function buildFrontend() {
  log('Building frontend...');
  execCommand('npm run build');
  log('Frontend build completed', 'success');
}

function buildTauri(mode = 'release', target = null, bundle = null) {
  log(`Building Tauri app (mode: ${mode}, target: ${target || 'current'}, bundle: ${bundle || 'default'})...`);
  
  let command = 'npm run tauri build';
  
  if (mode === 'debug') {
    command = 'npm run tauri dev --exit-on-panic';
  } else {
    const args = [];
    
    if (target) {
      args.push(`--target ${target}`);
    }
    
    if (bundle) {
      args.push(`--bundles ${bundle}`);
    }
    
    if (args.length > 0) {
      command += ` -- ${args.join(' ')}`;
    }
  }
  
  execCommand(command);
  log('Tauri build completed', 'success');
}

function createReleasePackage() {
  const version = getPackageVersion();
  const platform = getCurrentPlatform();
  const releaseDir = `releases/v${version}`;
  
  ensureDirectoryExists(releaseDir);
  
  // Copy built artifacts
  const tauriDir = path.join('src-tauri', 'target', 'release');
  const bundleDir = path.join(tauriDir, 'bundle');
  
  if (fs.existsSync(bundleDir)) {
    const platformBundles = config.bundles[platform] || [];
    
    platformBundles.forEach(bundleType => {
      const bundlePath = path.join(bundleDir, bundleType);
      if (fs.existsSync(bundlePath)) {
        const destPath = path.join(releaseDir, `${platform}-${bundleType}`);
        execCommand(`cp -r "${bundlePath}" "${destPath}"`);
      }
    });
  }
  
  // Create checksums
  createChecksums(releaseDir);
  
  log(`Release package created: ${releaseDir}`, 'success');
}

function createChecksums(dir) {
  log('Creating checksums...');
  
  const files = fs.readdirSync(dir, { withFileTypes: true })
    .filter(dirent => dirent.isFile())
    .map(dirent => dirent.name);
  
  const checksumFile = path.join(dir, 'checksums.txt');
  const checksums = [];
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    try {
      const checksum = execCommand(`shasum -a 256 "${filePath}"`, { stdio: 'pipe' });
      checksums.push(checksum.trim());
    } catch (error) {
      log(`Failed to create checksum for ${file}`, 'warning');
    }
  });
  
  fs.writeFileSync(checksumFile, checksums.join('\n'));
  log(`Checksums created: ${checksumFile}`);
}

function setupCrossCompilation() {
  log('Setting up cross-compilation targets...');
  
  const currentPlatform = getCurrentPlatform();
  const targets = config.targets[currentPlatform] || [];
  
  targets.forEach(target => {
    try {
      execCommand(`rustup target add ${target}`);
      log(`Added Rust target: ${target}`, 'success');
    } catch (error) {
      log(`Failed to add Rust target: ${target}`, 'warning');
    }
  });
}

function runTests() {
  log('Running tests...');
  
  try {
    execCommand('npm test');
    log('Frontend tests passed', 'success');
  } catch (error) {
    log('Frontend tests failed', 'error');
    throw error;
  }
  
  try {
    execCommand('cargo test');
    log('Rust tests passed', 'success');
  } catch (error) {
    log('Rust tests failed', 'error');
    throw error;
  }
}

function optimizeBuild() {
  log('Optimizing build...');
  
  // Update Tauri config for production
  updateTauriConfig({
    build: {
      ...JSON.parse(fs.readFileSync('tauri.conf.json', 'utf8')).build,
      withGlobalTauri: false
    }
  });
  
  // Optimize frontend build
  process.env.NODE_ENV = 'production';
  
  log('Build optimization completed', 'success');
}

// Main build function
function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'build';
  
  try {
    log(`Starting WuidTunnel build process (command: ${command})...`);
    
    switch (command) {
      case 'setup':
        setupCrossCompilation();
        break;
        
      case 'test':
        runTests();
        break;
        
      case 'frontend':
        buildFrontend();
        break;
        
      case 'tauri':
        const mode = args[1] || 'release';
        const target = args[2];
        const bundle = args[3];
        buildTauri(mode, target, bundle);
        break;
        
      case 'build':
      case 'all':
        // Full build process
        runTests();
        optimizeBuild();
        buildFrontend();
        buildTauri('release');
        createReleasePackage();
        break;
        
      case 'release':
        createReleasePackage();
        break;
        
      case 'cross':
        // Cross-platform build
        setupCrossCompilation();
        const currentPlatform = getCurrentPlatform();
        const targets = config.targets[currentPlatform] || [];
        
        targets.forEach(target => {
          log(`Building for target: ${target}`);
          buildTauri('release', target);
        });
        break;
        
      default:
        log(`Unknown command: ${command}`, 'error');
        log('Available commands: setup, test, frontend, tauri, build, release, cross');
        process.exit(1);
    }
    
    log('Build process completed successfully!', 'success');
    
  } catch (error) {
    log(`Build process failed: ${error.message}`, 'error');
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export {
  buildFrontend,
  buildTauri,
  createReleasePackage,
  setupCrossCompilation,
  runTests,
  optimizeBuild
};