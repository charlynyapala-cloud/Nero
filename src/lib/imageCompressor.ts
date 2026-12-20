const MAX_DIMENSION = 1200;
const MAX_DATA_URL_LENGTH = 420000;
const QUALITY_STEPS = [0.9, 0.84, 0.76, 0.68, 0.58, 0.48];

const DATA_URL_PATTERN = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidImageDataUrl(value: string): boolean {
  return value.length <= MAX_DATA_URL_LENGTH && DATA_URL_PATTERN.test(value);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read that image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read that image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that image file. Try a JPG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

const IMAGE_EXT_PATTERN = /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i;

export async function compressImageToDataUrl(file: File): Promise<string> {
  const looksLikeImage =
    file.type.startsWith('image/') || (!file.type && IMAGE_EXT_PATTERN.test(file.name));
  if (!looksLikeImage) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  // Keep the exact original image untouched if it already fits inside the limit
  if (/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
    const rawDataUrl = (await readFileAsDataUrl(file))
      .replace(/^data:image\/(jpeg|jpg|png|webp);base64,/i, (_, fmt) => `data:image/${fmt.toLowerCase()};base64,`)
      .replace(/\s+/g, '');
    if (isValidImageDataUrl(rawDataUrl)) {
      return rawDataUrl;
    }
  }

  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to prepare image on this browser.');
  }

  const keepAlpha = /^image\/(png|webp)$/i.test(file.type);
  const mimeCandidates = keepAlpha ? ['image/webp', 'image/jpeg'] : ['image/jpeg'];
  const longest = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height, 1);
  let scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;

  for (let pass = 0; pass < 4; pass += 1) {
    const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    canvas.width = width;
    canvas.height = height;

    for (const mime of mimeCandidates) {
      ctx.clearRect(0, 0, width, height);
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);

      for (const quality of QUALITY_STEPS) {
        const dataUrl = canvas.toDataURL(mime, quality);
        if (isValidImageDataUrl(dataUrl)) {
          return dataUrl;
        }
      }
    }

    scale *= 0.78;
  }

  throw new Error('Photo is too large even after compression. Try cropping it or choosing a smaller image.');
}
