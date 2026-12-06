# نماذج PDF لمراجعة تصدير التقارير

ملفات تجريبية محجوبة الخصوصية فقط — بدون أسماء طالبات حقيقية وبدون روابط صوتية.

## الملفات المعتمدة للمراجعة

- `fixture-individual-portfolio-redacted.pdf` — تقرير فردي من مكوّنات الطباعة الفعلية
- `fixture-group-analytics-redacted.pdf` — تقرير جماعي من مكوّنات الطباعة الفعلية

## ملفات إضافية

- `sample-individual-portfolio-redacted.pdf` / `sample-group-analytics-redacted.pdf` — عينات HTML ثابتة
- لقطات `*-print-page-*.png` للمراجعة البصرية السريعة

## آلية التوليد

- طباعة محلية عبر Chromium (`printBackground` + مقاس A4)
- بدون خدمات PDF مدفوعة وبدون Groq/Whisper
- البيانات اصطناعية محجوبة من `/dev/pdf-print-fixture` (غير متاحة في الإنتاج)
