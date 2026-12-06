/**
 * Generates privacy-safe sample A4 PDFs for analytics print review.
 * Uses local Chromium print (no paid PDF APIs). Synthetic/redacted data only.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'artifacts', 'pdf-samples')
const logoPath = path.join(root, 'public', 'logow.png')
const logoData = fs.existsSync(logoPath)
  ? `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`
  : ''

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true })
}

function baseStyles() {
  return `
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: Tahoma, "Segoe UI", Arial, sans-serif; color: #17253a; direction: rtl; margin: 0; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    h2 { font-size: 16px; margin: 18px 0 8px; }
    h3 { font-size: 14px; margin: 0 0 8px; }
    .header { display: flex; gap: 12px; align-items: center; border-bottom: 1px solid #dce4ed; padding-bottom: 12px; margin-bottom: 14px; }
    .logo { height: 56px; width: auto; }
    .meta, .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; }
    .card { border: 1px solid #dce4ed; border-radius: 10px; padding: 8px; break-inside: avoid; }
    .cards { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin: 10px 0; }
    .chart { border: 1px solid #dce4ed; border-radius: 10px; padding: 10px; margin: 12px 0; break-inside: avoid; }
    svg { width: 100%; height: 180px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { border: 1px solid #dce4ed; padding: 6px; text-align: right; }
    .best { background: #ecfdf5; }
    .footer { margin-top: 16px; border-top: 1px solid #dce4ed; padding-top: 8px; font-size: 11px; color: #607086; }
    .chip { display: inline-block; border: 1px solid #dce4ed; border-radius: 999px; padding: 2px 8px; margin: 2px; font-size: 11px; }
  `
}

function lineChart() {
  return `
  <svg viewBox="0 0 560 180" role="img" aria-label="رحلة التطور القرائي">
    <rect width="560" height="180" fill="#fff"/>
    <polyline fill="none" stroke="#2563eb" stroke-width="3" points="40,120 140,100 240,90 340,70 440,55 520,40"/>
    <polyline fill="none" stroke="#7c3aed" stroke-width="3" points="40,130 140,115 240,100 340,85 440,75 520,60"/>
    <polyline fill="none" stroke="#0f766e" stroke-width="3" points="40,125 140,108 240,95 340,78 440,65 520,50"/>
    <text x="40" y="170" font-size="11" fill="#607086">ت1</text>
    <text x="500" y="170" font-size="11" fill="#607086">ت6</text>
  </svg>`
}

function barChart(title: string, colors: string[]) {
  return `
  <svg viewBox="0 0 560 180" role="img" aria-label="${title}">
    <rect width="560" height="180" fill="#fff"/>
    <rect x="70" y="90" width="40" height="60" fill="${colors[0]}"/>
    <rect x="120" y="55" width="40" height="95" fill="${colors[1]}"/>
    <rect x="230" y="100" width="40" height="50" fill="${colors[0]}"/>
    <rect x="280" y="45" width="40" height="105" fill="${colors[1]}"/>
    <rect x="390" y="95" width="40" height="55" fill="${colors[0]}"/>
    <rect x="440" y="40" width="40" height="110" fill="${colors[1]}"/>
  </svg>`
}

function radial() {
  return `
  <svg viewBox="0 0 200 180" role="img" aria-label="مؤشر الإتقان">
    <circle cx="100" cy="90" r="60" fill="none" stroke="#e2e8f0" stroke-width="16"/>
    <circle cx="100" cy="90" r="60" fill="none" stroke="#16a34a" stroke-width="16"
      stroke-dasharray="320" stroke-dashoffset="70" transform="rotate(-90 100 90)"/>
    <text x="100" y="95" text-anchor="middle" font-size="18" font-weight="700">88</text>
  </svg>`
}

function individualHtml() {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>عينة تقرير فردي</title><style>${baseStyles()}</style></head><body>
  <div class="header">
    ${logoData ? `<img class="logo" src="${logoData}" alt="البيان"/>` : ''}
    <div>
      <div style="font-size:12px;color:#607086">مكتبة البيان / نموذج مراجعة PDF (بيانات تجريبية محجوبة)</div>
      <h1>تقرير قياس أثر مكتبة البيان في تحسين الأداء القرائي للطالبة</h1>
    </div>
  </div>
  <div class="meta">
    <div>اسم الطالبة: <b>طالبة [محجوب]</b></div>
    <div>الصف / الفصل: <b>4 / فصل أ</b></div>
    <div>الفترة الزمنية: <b>2026/01/05 → 2026/03/20</b></div>
    <div>تاريخ الإصدار: <b>${new Date().toLocaleString('ar-SA')}</b></div>
  </div>
  <h2>المؤشرات الفردية الرئيسية</h2>
  <div class="cards">
    <div class="card">القصص: <b>5</b></div>
    <div class="card">التسجيلات: <b>6</b></div>
    <div class="card">التقييمات: <b>6</b></div>
    <div class="card">أول تقييم: <b>55</b></div>
    <div class="card">آخر تقييم: <b>88</b></div>
    <div class="card">أعلى / متوسط: <b>90 / 74</b></div>
    <div class="card">مقدار التحسن: <b>+33</b></div>
    <div class="card">التحسن النسبي: <b>+60%</b></div>
    <div class="card">الإتقان / الفجوة: <b>متقن / 0</b></div>
  </div>
  <div class="chart"><h3>منحنى رحلة التطور القرائي</h3>${lineChart()}</div>
  <div class="chart"><h3>المقارنة قبل وبعد</h3>${barChart('قبل وبعد', ['#94a3b8', '#16a34a'])}</div>
  <div class="chart"><h3>مقارنة الطالبة بمتوسط الفصل</h3>${barChart('مقارنة', ['#2563eb', '#7c3aed'])}</div>
  <div class="chart"><h3>تطور المشاركة</h3>${barChart('مشاركة', ['#2563eb', '#7c3aed'])}</div>
  <div class="chart"><h3>مؤشر الإتقان</h3>${radial()}</div>
  <h2>سجل الإنجاز القرائي</h2>
  <table>
    <thead><tr><th>التاريخ</th><th>القصة</th><th>القراءة</th><th>الفهم</th><th>العامة</th><th>التغير</th><th>تسجيل</th></tr></thead>
    <tbody>
      <tr><td>2026/01/05</td><td>قصة أ</td><td>50</td><td>60</td><td>55</td><td>—</td><td>متوفر</td></tr>
      <tr class="best"><td>2026/03/20</td><td>قصة ب</td><td>90</td><td>86</td><td>88</td><td>+33</td><td>متوفر</td></tr>
    </tbody>
  </table>
  <h2>التوصيات التعليمية</h2>
  <ul>
    <li>تحسن ملحوظ في دقة القراءة الصوتية.</li>
    <li>تقدّم واضح في الفهم القرائي.</li>
    <li>وصلت الطالبة إلى مستوى الإتقان.</li>
  </ul>
  <div class="footer">عينة للمراجعة فقط — أسماء حقيقية محجوبة — طباعة محلية بدون خدمات PDF مدفوعة. الروابط الصوتية غير مضمّنة.</div>
  </body></html>`
}

function groupHtml() {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>عينة تقرير جماعي</title><style>${baseStyles()}</style></head><body>
  <div class="header">
    ${logoData ? `<img class="logo" src="${logoData}" alt="البيان"/>` : ''}
    <div>
      <div style="font-size:12px;color:#607086">مكتبة البيان / نموذج مراجعة PDF جماعي (بيانات تجريبية محجوبة)</div>
      <h1>تقرير قياس أثر مكتبة البيان في تحسين نواتج التعلم والمهارات القرائية</h1>
    </div>
  </div>
  <div class="meta">
    <div>النطاق: <b>لوحة المعلمة / الفصل</b></div>
    <div>الفترة: <b>بداية البيانات → آخر تقييم</b></div>
    <div>تاريخ الإصدار: <b>${new Date().toLocaleString('ar-SA')}</b></div>
    <div>المؤهلات للمقارنة: <b>18</b></div>
  </div>
  <div style="margin:8px 0">
    <span class="chip">الصف: 4</span>
    <span class="chip">الفصل: الكل</span>
    <span class="chip">نوع التقييم: الأداء العام</span>
    <span class="chip">مستوى التحسن: الكل</span>
  </div>
  <h2>المؤشرات الكمية</h2>
  <div class="cards">
    <div class="card">مسجلات: <b>24</b></div>
    <div class="card">مشاركات: <b>21</b></div>
    <div class="card">تسجيلات: <b>67</b></div>
    <div class="card">مقيّمة: <b>61</b></div>
    <div class="card">مؤهلات التحسن: <b>18</b></div>
    <div class="card">متوسط التحسن: <b>+12.5</b></div>
  </div>
  <div class="chart"><h3>تطور المؤشرات الثلاثة</h3>${lineChart()}</div>
  <div class="chart"><h3>مقارنة الصفوف/الفصول</h3>${barChart('مجموعات', ['#94a3b8', '#16a34a'])}</div>
  <div class="chart"><h3>توزيع مستويات التحسن</h3>${barChart('توزيع', ['#166534', '#16a34a'])}</div>
  <h2>مستويات التحسن</h2>
  <ul>
    <li>تحسن مرتفع: 5</li>
    <li>تحسن متوسط: 7</li>
    <li>تحسن محدود: 3</li>
    <li>ثبات: 2</li>
    <li>تراجع: 1</li>
    <li>بيانات غير كافية: 3</li>
  </ul>
  <div class="footer">عينة للمراجعة فقط — بدون أسماء طالبات حقيقية — طباعة محلية A4 مع الحفاظ على الألوان.</div>
  </body></html>`
}

async function htmlToPdf(html: string, outFile: string) {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'load' })
    await page.pdf({
      path: outFile,
      format: 'A4',
      printBackground: true,
      margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
      preferCSSPageSize: true
    })
  } finally {
    await browser.close()
  }
}

async function main() {
  ensureDir(outDir)
  const individual = path.join(outDir, 'sample-individual-portfolio-redacted.pdf')
  const group = path.join(outDir, 'sample-group-analytics-redacted.pdf')
  await htmlToPdf(individualHtml(), individual)
  await htmlToPdf(groupHtml(), group)
  const report = {
    generatedAt: new Date().toISOString(),
    note: 'Synthetic/redacted sample PDFs for print-quality review only. No real student identifiers.',
    files: [individual, group].map((file) => ({
      file,
      bytes: fs.statSync(file).size
    }))
  }
  fs.writeFileSync(path.join(outDir, 'README.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log(JSON.stringify(report, null, 2))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
