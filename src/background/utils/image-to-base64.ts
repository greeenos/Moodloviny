/**
 * Convert an image html element into a base64 image string
 * @param imageElement
 * @param quality (default: 0.75 -> 75%)
 * @returns
 */
const MAX_IMAGE_EDGE = 1600;

function imageToBase64(imageElement: HTMLImageElement, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      reject("Can't get the canvas context, ensure your navigator support canvas");
      canvas.remove();
      return;
    }

    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (error) {
        reject(error);
      }

      canvas.remove();
    };

    img.onerror = err => {
      reject(err);
      canvas.remove();
    };

    img.src = imageElement.src;
  });
}

export default imageToBase64;
