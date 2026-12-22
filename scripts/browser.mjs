import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
export const launch = {
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
}
export async function browser() {
  return chromium.launch(launch)
}
export const url = process.env.URL || 'http://localhost:4174'
