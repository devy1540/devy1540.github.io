export async function prepareShareImage(file: File) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("10MB 이하의 PNG, JPEG 또는 WebP 파일을 선택해 주세요.")
  }
  const image = await createImageBitmap(file).catch(() => { throw new Error("이미지 파일을 읽을 수 없습니다.") })
  try {
    const canvas = document.createElement("canvas")
    canvas.width = 1200
    canvas.height = 630
    const context = canvas.getContext("2d")
    if (!context) throw new Error("이 브라우저에서 이미지를 변환할 수 없습니다.")
    context.fillStyle = "#fff"
    context.fillRect(0, 0, 1200, 630)
    const scale = Math.max(1200 / image.width, 630 / image.height)
    const w = image.width * scale
    const h = image.height * scale
    context.drawImage(image, (1200 - w) / 2, (630 - h) / 2, w, h)
    for (const quality of [0.92, 0.84, 0.72]) {
      const data = canvas.toDataURL("image/jpeg", quality).split(",")[1]
      if (data && data.length <= 920000) return data
    }
    throw new Error("변환한 이미지가 너무 큽니다. 다른 파일을 선택해 주세요.")
  } finally {
    image.close()
  }
}
