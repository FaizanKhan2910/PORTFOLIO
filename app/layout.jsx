import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import AIAssistant from '@/ai/AIAssistant'
import CosmicBackground from '@/components/CosmicBackground'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const space = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  display: 'swap',
})

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata = {
  title: 'Faizan Khan — Full-Stack Developer',
  description: '4× National Hackathon Podium Finisher (3 Wins, 1 Runner-Up). Full-Stack Engineer building AI-powered products.',
  keywords: 'Full-Stack Developer, React, Node.js, AI/ML, Hackathon Winner, JSSATE',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${space.variable}`}>
      <head>
        {/* Preload the cosmic landscape that anchors the whole site */}
        <link rel="preload" as="image" href="/images/cosmic/golden-eclipse.webp" type="image/webp" media="(min-width: 768px)" fetchPriority="high" />
        <link rel="preload" as="image" href="/images/cosmic/golden-eclipse-mobile.webp" type="image/webp" media="(max-width: 767px)" fetchPriority="high" />
      </head>
      <body className="noise">
        <CosmicBackground />
        {children}
        <AIAssistant />
      </body>
    </html>
  )
}
