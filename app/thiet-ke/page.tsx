// Sketch pad for drafting the homepage layout: http://localhost:3000/thiet-ke
// Draw with the toolbar; the sketch is saved in your browser and can be downloaded as PNG.
// No header, footer or welcome intro here. Hidden from search engines and the menu.

import type { Metadata } from "next"
import { SketchPad } from "@/components/sketch/sketch-pad"

export const metadata: Metadata = {
  title: "Phác thảo trang chủ",
  robots: { index: false, follow: false },
}

export default function DesignPage() {
  return (
    // "ftc-site" only opts out of the old site's forced white text.
    <div className="ftc-site fixed inset-0 overflow-auto">
      <SketchPad />
    </div>
  )
}
