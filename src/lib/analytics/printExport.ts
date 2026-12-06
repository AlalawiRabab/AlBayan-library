/**
 * Local browser print helper for analytics PDFs.
 * Ensures layout/paint flush without arbitrary timeouts.
 */
export function prepareAndPrint(): void {
  if (typeof window === 'undefined') return

  const root = document.getElementById('analytics-print-root')
  if (root) {
    // Touch layout so any pending size observers flush before the print snapshot.
    void root.getBoundingClientRect()
  }

  requestAnimationFrame(() => {
    window.dispatchEvent(new Event('resize'))
    requestAnimationFrame(() => {
      window.print()
    })
  })
}
