'use client'

import React, { useRef, useState } from 'react'
import Button from '@/components/Button'
import { getTrustedStudentRecordingUrl, inferAudioMimeFromUrl } from '@/lib/utils'
import { Pause, Play, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

type Props = {
  submissionId: string | null
  hasAudio: boolean
  accessCode: string
  role: 'teacher' | 'admin'
  label: string
}

export default function OnDemandAudioButton({ submissionId, hasAudio, accessCode, role, label }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)

  const stop = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setIsPlaying(false)
  }

  const play = async () => {
    if (!submissionId || !hasAudio) {
      toast.error('لا يوجد تسجيل صوتي متاح')
      return
    }

    try {
      setIsLoading(true)
      let nextUrl = url
      if (!nextUrl) {
        const response = await fetch('/api/staff/sign-audio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessCode, role, submissionId })
        })
        const payload = await response.json()
        if (!response.ok || typeof payload.signedUrl !== 'string') {
          throw new Error(payload.error || 'تعذر تشغيل التسجيل')
        }
        nextUrl = getTrustedStudentRecordingUrl(payload.signedUrl) || null
        if (!nextUrl) throw new Error('رابط التسجيل غير موثوق')
        setUrl(nextUrl)
      }

      if (!audioRef.current) {
        audioRef.current = new Audio()
        audioRef.current.addEventListener('ended', () => setIsPlaying(false))
      }
      audioRef.current.src = nextUrl
      if (nextUrl) {
        // Hint MIME when possible; browsers still sniff from response.
        audioRef.current.setAttribute('data-mime', inferAudioMimeFromUrl(nextUrl))
      }
      await audioRef.current.play()
      setIsPlaying(true)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'تعذر تشغيل التسجيل'
      toast.error(message)
      stop()
    } finally {
      setIsLoading(false)
    }
  }

  if (!hasAudio || !submissionId) {
    return <span className="text-xs text-slate-400">لا يوجد تسجيل</span>
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      onClick={() => (isPlaying ? stop() : void play())}
      disabled={isLoading}
      icon={isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
    >
      {label}
    </Button>
  )
}
