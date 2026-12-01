export interface CompressedImage {
  dataUrl: string;
  mimeType: string;
}

export async function compressImageFile(
  file: File,
  maxDimension = 1024,
  quality = 0.8
): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const originalDataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file does not appear to be a valid image.'));
      img.onload = () => {
        let { width, height } = img;

        if (width > height && width > maxDimension) {
          height = Math.max(1, Math.round((height * maxDimension) / width));
          width = maxDimension;
        } else if (height > maxDimension) {
          width = Math.max(1, Math.round((width * maxDimension) / height));
          height = maxDimension;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: originalDataUrl,
            mimeType: file.type || 'image/jpeg',
          });
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          dataUrl: compressedUrl,
          mimeType: 'image/jpeg',
        });
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
