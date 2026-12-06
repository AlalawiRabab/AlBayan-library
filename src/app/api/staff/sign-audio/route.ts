import { NextRequest, NextResponse } from 'next/server'
import { callAutoGradingGateway, AutoGradingGatewayError } from '@/lib/autoGradingGateway'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get('content-length') || '0')
  if (contentLength > 2_000) {
    return NextResponse.json({ error: 'حجم الطلب كبير جداً' }, { status: 413 })
  }

  let body: Record<string, unknown>
  try {
    const rawBody = await request.text()
    if (rawBody.length > 2_000) {
      return NextResponse.json({ error: 'حجم الطلب كبير جداً' }, { status: 413 })
    }
    body = JSON.parse(rawBody) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'بيانات الطلب غير صالحة' }, { status: 400 })
  }

  const accessCode = typeof body.accessCode === 'string' ? body.accessCode.trim() : ''
  const role = body.role === 'admin' || body.role === 'teacher' ? body.role : null
  const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : ''

  if (!accessCode || accessCode.length > 64 || !role || !UUID_PATTERN.test(submissionId)) {
    return NextResponse.json({ error: 'طلب تشغيل التسجيل غير صالح' }, { status: 400 })
  }

  try {
    const result = await callAutoGradingGateway<{ signedUrl: string; expiresIn: number }>({
      action: 'sign_submission_audio',
      accessCode,
      role,
      submissionId
    })
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof AutoGradingGatewayError && error.status >= 400 && error.status < 500) {
      return NextResponse.json({ error: 'غير مصرح بتشغيل هذا التسجيل' }, { status: error.status })
    }
    console.error('Sign audio request failed')
    return NextResponse.json({ error: 'تعذر تجهيز رابط التسجيل' }, { status: 500 })
  }
}
