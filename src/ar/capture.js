function enhanceClarity(ctx, width, height, sharpenAmount = 0.28) {
  const imageData = ctx.getImageData(0, 0, width, height);
  const src = imageData.data;
  const out = new Uint8ClampedArray(src.length);

  const contrast = 1.05;
  const intercept = 128 * (1 - contrast);

  for (let y = 0; y < height; y++) {
    const row = y * width;
    const rowUp = (y > 0 ? y - 1 : y) * width;
    const rowDown = (y < height - 1 ? y + 1 : y) * width;

    for (let x = 0; x < width; x++) {
      const idx = (row + x) * 4;
      const xL = x > 0 ? x - 1 : x;
      const xR = x < width - 1 ? x + 1 : x;

      const idxUp = (rowUp + x) * 4;
      const idxDown = (rowDown + x) * 4;
      const idxL = (row + xL) * 4;
      const idxR = (row + xR) * 4;

      for (let c = 0; c < 3; c++) {
        const center = src[idx + c];
        const blur = (src[idxUp + c] + src[idxDown + c] + src[idxL + c] + src[idxR + c]) * 0.25;
        const sharpened = center + (center - blur) * sharpenAmount;
        out[idx + c] = sharpened * contrast + intercept;
      }
      out[idx + 3] = 255;
    }
  }

  ctx.putImageData(new ImageData(out, width, height), 0, 0);
}

/**
 * Checks whether an element (or any ancestor inside the AR container)
 * is horizontally mirrored with CSS scaleX(-1).
 */
function isHorizontallyFlipped(el, stopAt) {
  let flipped = false;
  let node = el;

  while (node && node !== stopAt && node !== document.body) {
    const transform = window.getComputedStyle(node).transform;
    if (transform && transform !== 'none') {
      const match = transform.match(/^matrix(?:3d)?\(([^)]+)\)/);
      if (match) {
        const scaleX = parseFloat(match[1].split(',')[0]);
        if (scaleX < 0) flipped = !flipped;
      }
    }
    node = node.parentElement;
  }

  return flipped;
}

/**
 * Draws a video or canvas layer into the exact screen-aligned box,
 * applying horizontal flip ONLY when that layer is CSS-mirrored on screen.
 */
function drawLayerMatchingScreen(ctx, sourceEl, stopAt, dx, dy, dw, dh) {
  const flipped = isHorizontallyFlipped(sourceEl, stopAt);
  ctx.save();
  if (flipped) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(sourceEl, 0, 0, dw, dh);
  } else {
    ctx.drawImage(sourceEl, dx, dy, dw, dh);
  }
  ctx.restore();
}

export function captureFramedPhoto(engine) {
  const { container, video, glCanvas } = engine.getCaptureElements();
  if (!video || !glCanvas || video.readyState < 2) {
    throw new Error('Camera is still loading. Try again in a moment.');
  }

  engine.renderNow();

  const cRect = container.getBoundingClientRect();
  const vRect = video.getBoundingClientRect();
  const gRect = glCanvas.getBoundingClientRect();

  const nativeScale = Math.max(
    video.videoWidth / Math.max(vRect.width, 1),
    video.videoHeight / Math.max(vRect.height, 1),
    Math.min(window.devicePixelRatio || 1, 2)
  );

  const maxSide = 1600;
  const maxScale = maxSide / Math.max(cRect.width, cRect.height);
  const scale = Math.min(nativeScale, maxScale);

  const innerW = Math.max(2, Math.round(cRect.width * scale));
  const innerH = Math.max(2, Math.round(cRect.height * scale));

  // 1. Composite video + AR overlay matching live screen orientation
  const photoCanvas = document.createElement('canvas');
  photoCanvas.width = innerW;
  photoCanvas.height = innerH;
  const pCtx = photoCanvas.getContext('2d', { willReadFrequently: true });
  pCtx.imageSmoothingEnabled = true;
  pCtx.imageSmoothingQuality = 'high';

  pCtx.fillStyle = '#09090b';
  pCtx.fillRect(0, 0, innerW, innerH);

  drawLayerMatchingScreen(
    pCtx,
    video,
    container,
    (vRect.left - cRect.left) * scale,
    (vRect.top - cRect.top) * scale,
    vRect.width * scale,
    vRect.height * scale
  );

  drawLayerMatchingScreen(
    pCtx,
    glCanvas,
    container,
    (gRect.left - cRect.left) * scale,
    (gRect.top - cRect.top) * scale,
    gRect.width * scale,
    gRect.height * scale
  );

  enhanceClarity(pCtx, innerW, innerH, 0.28);

  // 2. Wrap with a clean border containing ONLY the date
  const shortSide = Math.min(innerW, innerH);
  const sidePad = Math.round(shortSide * 0.045);
  const bottomPad = Math.round(shortSide * 0.11);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = innerW + sidePad * 2;
  outCanvas.height = innerH + sidePad + bottomPad;
  const ctx = outCanvas.getContext('2d');

  ctx.fillStyle = '#fafafa';
  ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = Math.round(shortSide * 0.015);
  ctx.drawImage(photoCanvas, sidePad, sidePad, innerW, innerH);
  ctx.restore();

  ctx.strokeStyle = 'rgba(24, 24, 27, 0.16)';
  ctx.lineWidth = Math.max(1, Math.round(shortSide * 0.0025));
  ctx.strokeRect(sidePad + 0.5, sidePad + 0.5, innerW - 1, innerH - 1);

  // Date only — no filter names, no watermarks
  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });

  const footerY = sidePad + innerH + bottomPad * 0.54;
  const fontSize = Math.max(14, Math.round(shortSide * 0.026));

  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#52525b';
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(dateLabel, outCanvas.width / 2, footerY);

  const dataUrl = outCanvas.toDataURL('image/png');
  const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);

  return {
    dataUrl,
    filename: `photo-${stamp}.png`,
  };
}

export function downloadPhoto(dataUrl, filename) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}