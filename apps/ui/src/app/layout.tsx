import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/toast'
import { AuthGate } from '@/features/auth/auth-gate'
import './globals.css'

export const metadata: Metadata = {
  title: 'Heavy Duty',
  description: 'Registro de treino de musculação',
  applicationName: 'Heavy Duty',
  appleWebApp: { capable: true, title: 'Heavy Duty', statusBarStyle: 'default' },
  icons: { apple: '/icons/apple-touch-icon.png' },
}

// DESIGN.md, Section 5.1: viewport-fit=cover with safe-area insets, and the status bar on the
// page background (--color-background), light and dark.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f3f7' },
    { media: '(prefers-color-scheme: dark)', color: '#06070a' },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {/* A fixed band on the edge turns the blur of the iOS 26 status bar into a solid color. */}
        <div aria-hidden="true" className="status-bar-band" />
        <ToastProvider>
          <AuthGate>{children}</AuthGate>
        </ToastProvider>
      </body>
    </html>
  )
}
