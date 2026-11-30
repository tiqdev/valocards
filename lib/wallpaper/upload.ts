/** Normalize uploads to a bounded, persistent image without sending files to a server. */
export const prepareBackgroundUpload = async (file: File): Promise<string> => {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error("Invalid image");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2560 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Leave space for the rest of the design in localStorage.
    for (const quality of [0.9, 0.75, 0.6, 0.45]) {
      const src = canvas.toDataURL("image/webp", quality);
      if (src.length <= 1_000_000) return src;
    }
    throw new Error("Image too large");
  } finally {
    URL.revokeObjectURL(url);
  }
};
