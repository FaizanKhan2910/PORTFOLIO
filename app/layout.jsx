import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import AIAssistant from '@/ai/AIAssistant'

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
      <body className="noise">
        {children}
        <AIAssistant />
      </body>
    </html>
  )
}
