import { ServiceError } from './storage';

export interface UploadResult {
  url: string;
  key: string;
  size: number;
  contentType: string;
}

/** Uploads a compressed image to /api/uploads with progress reporting. */
export function uploadImage(file: File, onProgress?: (percent: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads');
    xhr.withCredentials = true;
    xhr.responseType = 'json';

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      let body = xhr.response as { url?: string; error?: { code?: string } } | null;
      if (!body) {
        try {
          body = JSON.parse(xhr.responseText) as { url?: string; error?: { code?: string } };
        } catch {
          body = null;
        }
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.url) {
        onProgress?.(100);
        resolve({
          url: body.url,
          key: (body as { key?: string }).key ?? body.url,
          size: (body as { size?: number }).size ?? file.size,
          contentType: (body as { contentType?: string }).contentType ?? file.type,
        });
      } else {
        reject(new ServiceError(body?.error?.code ?? 'uploadFailed'));
      }
    };
    xhr.onerror = () => reject(new ServiceError('network'));
    xhr.onabort = () => reject(new ServiceError('uploadFailed'));

    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}

export const uploadService = { uploadImage };
