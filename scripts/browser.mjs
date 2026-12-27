import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
export const launch = {
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  channel: process.platform === 'win32' && !process.env.CHROMIUM_PATH ? 'chrome' : undefined,
  args: process.platform === 'win32' ? [] : ['--enable-unsafe-swiftshader'],
}
export async function browser() {
  return chromium.launch(launch)
}
export const url = process.env.URL || 'http://127.0.0.1:4174'
