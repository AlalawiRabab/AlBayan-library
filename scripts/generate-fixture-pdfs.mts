/**
 * Renders the local print fixture via Chromium and saves redacted A4 PDFs.
 * Uses the app's actual print components + Print CSS (no paid PDF APIs).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'artifacts', 'pdf-samples')
const port = 4317
const base = `http://127.0.0.1:${port}`

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true })
}

async function waitForServer(url: string, timeoutMs = 120000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status === 404) return
    } catch {
      // retry
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error(`Server did not become ready: ${url}`)
}

async function printMode(mode: 'individual' | 'group', outFile: string) {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1800 } })
    await page.goto(`${base}/dev/pdf-print-fixture?mode=${mode}`, { waitUntil: 'networkidle', timeout: 120000 })
    await page.waitForSelector('#pdf-print-fixture', { timeout: 60000 })
    // Allow Recharts SVG layout to settle.
    await page.waitForTimeout(1500)
    await page.pdf({
      path: outFile,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '10mm', right: '10mm', bottom: '10mm', left: '10mm' }
    })
  } finally {
    await browser.close()
  }
}

async function main() {
  ensureDir(outDir)
  const child = spawn(
    'npx',
    ['next', 'dev', '-p', String(port), '-H', '127.0.0.1'],
    {
      cwd: root,
      env: { ...process.env, BROWSER: 'none' },
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true
    }
  )

  let logs = ''
  child.stdout.on('data', (chunk) => { logs += String(chunk) })
  child.stderr.on('data', (chunk) => { logs += String(chunk) })

  try {
    await waitForServer(`${base}/dev/pdf-print-fixture?mode=individual`)
    const individual = path.join(outDir, 'fixture-individual-portfolio-redacted.pdf')
    const group = path.join(outDir, 'fixture-group-analytics-redacted.pdf')
    await printMode('individual', individual)
    await printMode('group', group)

    const report = {
      generatedAt: new Date().toISOString(),
      source: '/dev/pdf-print-fixture',
      note: 'Generated from actual print components with synthetic/redacted data only.',
      files: [individual, group].map((file) => ({ file, bytes: fs.statSync(file).size }))
    }
    fs.writeFileSync(path.join(outDir, 'fixture-README.json'), JSON.stringify(report, null, 2), 'utf8')
    console.log(JSON.stringify(report, null, 2))
  } catch (error) {
    console.error(logs)
    throw error
  } finally {
    child.kill('SIGTERM')
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
