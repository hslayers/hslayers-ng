const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');

/**
 * Resolve a Chrome binary path for Karma and assign it to CHROME_BIN.
 * Puppeteer 22+ returns a Promise from executablePath(), but Karma loads
 * karma.conf.js synchronously, so the Promise has to be resolved here.
 *
 * Leaves CHROME_BIN unset when Puppeteer Chrome is not installed so Karma can
 * fall back to a system Chrome via karma-chrome-launcher.
 */
function resolveChromeBin() {
  if (process.env.CHROME_BIN) {
    return process.env.CHROME_BIN;
  }

  const chromeBin = resolvePuppeteerChrome();
  if (chromeBin && fs.existsSync(chromeBin)) {
    process.env.CHROME_BIN = chromeBin;
    return chromeBin;
  }

  return undefined;
}

function resolvePuppeteerChrome() {
  try {
    const puppeteer = require('puppeteer');
    const executablePath = puppeteer.executablePath();
    if (typeof executablePath === 'string') {
      return executablePath;
    }
  } catch {
    // Fall through to the async resolver when Puppeteer cannot be required.
  }

  return resolveAsyncExecutablePath();
}

function resolveAsyncExecutablePath() {
  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      'import puppeteer from "puppeteer"; process.stdout.write(await puppeteer.executablePath());',
    ],
    {
      cwd: path.resolve(__dirname, '..'),
      encoding: 'utf8',
    },
  );

  if (result.status !== 0 || !result.stdout) {
    return undefined;
  }

  return result.stdout.trim();
}

module.exports = resolveChromeBin;
