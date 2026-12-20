const MAX_DIMENSION = 720;
const MAX_DATA_URL_LENGTH = 180000;
const QUALITY_STEPS = [0.78, 0.68, 0.58, 0.48, 0.38];

const DATA_URL_PATTERN = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidImageDataUrl(value: string): boolean {
  return value.length <= MAX_DATA_URL_LENGTH && DATA_URL_PATTERN.test(value);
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

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to prepare image on this browser.');
  }

  const longest = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height, 1);
  let scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;

  for (let pass = 0; pass < 3; pass += 1) {
    const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of QUALITY_STEPS) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    scale *= 0.75;
  }

  throw new Error('Photo is too large even after compression. Try cropping it or choosing a smaller image.');
}
