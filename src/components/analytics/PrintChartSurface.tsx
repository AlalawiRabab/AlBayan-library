'use client'

import React from 'react'

/** Fixed print geometry so Recharts never measures a display:none / zero-size parent. */
export const PRINT_CHART_WIDTH = 720
export const PRINT_CHART_HEIGHT = 240

type Props = {
  children: React.ReactNode
  width?: number
  height?: number
  className?: string
}

export default function PrintChartSurface({
  children,
  width = PRINT_CHART_WIDTH,
  height = PRINT_CHART_HEIGHT,
  className
}: Props) {
  return (
    <div
      className={className || 'print-chart-box'}
      dir="ltr"
      style={{ width: '100%', maxWidth: width, height, minHeight: height, overflow: 'visible' }}
    >
      <div style={{ width, height }}>{children}</div>
    </div>
  )
}
