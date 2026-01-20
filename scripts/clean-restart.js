#!/usr/bin/env node
/**
 * Clean Restart Script for React Router v7 Dev Server
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function log(color, message) {
  console.log(`${color}${message}${colors.reset}`);
}

function killPort(port) {
  try {
    if (process.platform === 'win32') {
      const output = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
      const lines = output.split('\n').filter(line => line.trim());
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        const pid = parts[parts.length - 1];
        if (pid && /^\d+$/.test(pid) && pid !== '0') {
          try {
            execSync(`taskkill /PID ${pid} /F`, { stdio: 'ignore' });
          } catch (e) {
            // Ignore if already dead
          }
        }
      }
    } else {
      execSync(`fuser -k ${port}/tcp 2>/dev/null || true`, { stdio: 'ignore' });
    }
  } catch (e) {
    // Ignore errors (e.g. no process found)
  }
}

function killProcesses() {
  log(colors.yellow, '🔪 Killing dev server processes...');
  const ports = [3000, 3001, 3002, 3003, 3004, 3005, 5173];
  
  for (const port of ports) {
    killPort(port);
  }
  
  log(colors.green, '   Done');
}

function clearCaches() {
  log(colors.yellow, '🧹 Clearing caches...');
  for (const dir of ['.vite', 'node_modules/.vite', '.react-router']) {
    const fullPath = path.join(ROOT_DIR, dir);
    if (fs.existsSync(fullPath)) {
      fs.rmSync(fullPath, { recursive: true, force: true });
    }
  }
  log(colors.green, '   Done');
}

async function main() {
  killProcesses();
  clearCaches();
  log(colors.yellow, '⏳ Waiting...');
  await new Promise(r => setTimeout(r, 1000));
  log(colors.green, '✅ Ready');
}

main().catch(console.error);
