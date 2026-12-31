import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import { splashImages } from "@/lib/splash"

export const dynamicParams = false

export function generateStaticParams() {
  return splashImages.map(({ file }) => ({ image: file }))
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ image: string }> },
) {
  const { image } = await params
  const splash = splashImages.find(({ file }) => file === image)
  if (!splash) return new Response(null, { status: 404 })

  const logo = await readFile(join(process.cwd(), "public/logo.svg"), "base64")
  const size = Math.round(Math.min(splash.width, splash.height) * 0.28)

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: splash.scheme === "dark" ? "#060911" : "#f9fafd",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`data:image/svg+xml;base64,${logo}`}
        width={size}
        height={size}
        alt=""
      />
    </div>,
    { width: splash.width, height: splash.height },
  )
}
