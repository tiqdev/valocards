/** Use screen pixels so snapping feels the same at every preview size. */
export const snapToCanvasCenter = (
  position: { x: number; y: number },
  canvas: { width: number; height: number },
  previewScale: number,
) => {
  const threshold = 8 / Math.max(previewScale, 0.001);
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const vertical = Math.abs(position.x - centerX) <= threshold;
  const horizontal = Math.abs(position.y - centerY) <= threshold;

  return {
    x: vertical ? centerX : position.x,
    y: horizontal ? centerY : position.y,
    vertical,
    horizontal,
  };
};
