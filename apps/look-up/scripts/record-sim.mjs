#!/usr/bin/env node
/** Opens sim mode URL for manual / CI screen capture. */
import { spawn } from 'node:child_process'

const port = process.env.PORT ?? '5188'
const url = `http://127.0.0.1:${port}/tech-demos/look-up/?sim=1`
const bin = process.env.CHROMIUM ?? 'chromium'
const child = spawn(
  bin,
  [
    '--use-fake-device-for-media-stream',
    '--window-size=390,844',
    url,
  ],
  { stdio: 'inherit' },
)
child.on('exit', (code) => process.exit(code ?? 0))