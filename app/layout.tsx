import type React from "react"
import type { Metadata } from "next"
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { WelcomeBootScript, WelcomeScreen } from "@/components/site/welcome-screen"
import "./globals.css"

// Two families: Be Vietnam Pro (made for Vietnamese diacritics) for text, JetBrains Mono for
// numbers, labels and "code" lines. Two weights each: regular and bold.
const body = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  display: "swap",
  variable: "--font-body",
  weight: ["400", "700"],
})
const code = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  display: "swap",
  variable: "--font-code",
  weight: ["400", "700"],
})

export const metadata: Metadata = {
  title: "FTC – Câu lạc bộ Công nghệ Tài chính UEL",
  description: "Câu lạc bộ Công nghệ Tài chính (FTC), Trường Đại học Kinh tế – Luật: workshop, cuộc thi giao dịch thuật toán và nghiên cứu FinTech cho sinh viên.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" suppressHydrationWarning style={{ backgroundColor: "#0b1220" }}>
      <head>
        <WelcomeBootScript />
      </head>
      <body className={`${body.className} ${body.variable} ${code.variable}`}>
        <WelcomeScreen />
        <div id="ftc-page" style={{ display: "contents" }}>{children}</div>
        <Analytics />
      </body>
    </html>
  )
}
