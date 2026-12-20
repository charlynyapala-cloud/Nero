export const MAX_PRODUCT_IMAGE_DATA_URL_LENGTH = 220000;

const TARGET_DATA_URL_LENGTH = 100000;
const DATA_URL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidImageDataUrl(url: string): boolean {
  return url.length <= MAX_PRODUCT_IMAGE_DATA_URL_LENGTH && DATA_URL_REGEX.test(url);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read that image file. Try a JPG, PNG, or WebP photo.'));
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read image file.'));
    };
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Resizes and compresses a photo picked from any phone or computer into a crisp
 * JPEG data URL guaranteed to stay well inside Firestore's 1 MB document limit,
 * so the exact uploaded image syncs immediately across every phone and visitor.
 */
export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, or WebP).');
  }

  const rawUrl = await fileToDataUrl(file);
  const img = await loadImageElement(rawUrl);

  const dimensionSteps = [800, 680, 560, 460];
  const qualitySteps = [0.8, 0.68, 0.56, 0.44, 0.34];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not process that image.');
  }

  let best = '';

  for (const maxSide of dimensionSteps) {
    const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxSide) * ratio));
    const height = Math.max(1, Math.round((img.naturalHeight || maxSide) * ratio));

    canvas.width = width;
    canvas.height = height;

    // Clean white background for transparent PNGs so shoes/garments never turn black
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualitySteps) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      best = candidate;
      if (candidate.length <= TARGET_DATA_URL_LENGTH && isValidImageDataUrl(candidate)) {
        return candidate;
      }
    }
  }

  if (best && isValidImageDataUrl(best)) {
    return best;
  }

  throw new Error('That photo is too detailed to compress safely. Please try a smaller photo.');
}
