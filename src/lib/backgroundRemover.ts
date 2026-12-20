export type RemovalProgressCallback = (label: string) => void;

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to read the extracted cutout image.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Crops excess transparent padding around the extracted shoe/product so it
 * centers tightly on the stage without tiny off-center margins.
 */
async function trimTransparentMargins(pngBlob: Blob): Promise<File> {
  const img = await loadImageFromBlob(pngBlob);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) {
    return new File([pngBlob], 'cutout.png', { type: 'image/png' });
  }
  srcCtx.drawImage(img, 0, 0, w, h);

  const { data } = srcCtx.getImageData(0, 0, w, h);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y += 1) {
    const rowOffset = y * w * 4;
    for (let x = 0; x < w; x += 1) {
      const alpha = data[rowOffset + x * 4 + 3];
      if (alpha > 14) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    throw new Error(
      'Could not detect a clear subject in that photo. Try a photo with better contrast or uncheck background extraction.',
    );
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const pad = Math.round(Math.max(cropW, cropH) * 0.04);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cropW + pad * 2;
  outCanvas.height = cropH + pad * 2;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    return new File([pngBlob], 'cutout.png', { type: 'image/png' });
  }

  outCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);

  const trimmedBlob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not finalize cutout image.'))),
      'image/png',
    );
  });

  return new File([trimmedBlob], 'product-cutout.png', { type: 'image/png' });
}

/**
 * Extracts the shoe / fashion item from its background in-browser using ONNX segmentation.
 * Preserves 100% of the subject pixels and returns a tightly trimmed transparent PNG File.
 */
export async function extractSubjectCutout(
  source: File | string,
  onProgress?: RemovalProgressCallback,
): Promise<File> {
  onProgress?.('Loading cutout tool...');

  let removeBackgroundFn: typeof import('@imgly/background-removal').removeBackground;
  try {
    const mod = await import('@imgly/background-removal');
    removeBackgroundFn = mod.removeBackground;
  } catch {
    throw new Error('Background extraction tool could not load. Please check your connection and try again.');
  }

  onProgress?.('Extracting item from background...');

  let resultBlob: Blob;
  try {
    resultBlob = await removeBackgroundFn(source, {
      model: 'isnet_fp16',
      output: {
        format: 'image/png',
        quality: 0.92,
      },
      progress: (key, current, total) => {
        if (total > 0 && key.includes('fetch')) {
          const pct = Math.min(99, Math.round((current / total) * 100));
          onProgress?.(`Preparing cutout model (${pct}%)...`);
        } else if (key.includes('compute')) {
          onProgress?.('Cutting out shoe / item...');
        }
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : '';
    throw new Error(
      detail
        ? `Could not extract item from background: ${detail}`
        : 'Could not extract item from background. Check your internet connection or uncheck auto-extract.',
    );
  }

  onProgress?.('Centering cutout...');
  return trimTransparentMargins(resultBlob);
}
