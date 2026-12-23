import type { Metadata, Viewport } from 'next'
import '@fontsource/inter'
import '@fontsource/noto-color-emoji'
import './globals.css'

export const metadata: Metadata = {
  title: 'WELLMotionGraphicsTemplate',
  description: 'Motion graphics template editor with Apple-style design',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="font-sans min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  )
}