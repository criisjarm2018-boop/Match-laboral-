import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTaskSnapshot,
} from 'firebase/storage';
import { isFirebaseConfigured, storage } from './firebase';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB (alineado con storage.rules)
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB (alineado con storage.rules)

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_RESUME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export interface UploadResult {
  url: string;
  path: string;
  fileName: string;
}

function sanitizeFileName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
}

function ensureStorageReady() {
  if (!isFirebaseConfigured || !storage) {
    throw new Error(
      'Firebase Storage no está configurado en el archivo .env. Completa las variables VITE_FIREBASE_* para subir archivos.',
    );
  }
  return storage;
}

function mapStorageError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'storage/unauthorized':
      return 'No tienes permiso para subir este archivo. Verifica que hayas iniciado sesión y publicado storage.rules.';
    case 'storage/quota-exceeded':
    case 'storage/bucket-not-found':
      return 'Firebase Storage no está habilitado o superó la cuota gratuita en este proyecto.';
    case 'storage/retry-limit-exceeded':
      return 'Se agotó el tiempo de espera al subir el archivo. Revisa tu conexión e inténtalo de nuevo.';
    case 'storage/canceled':
      return 'La carga del archivo fue cancelada.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'No fue posible subir el archivo a Firebase Storage.';
  }
}

function runUpload(
  storagePath: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const storageInstance = ensureStorageReady();
  const storageRef = ref(storageInstance, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot: UploadTaskSnapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (err) => reject(new Error(mapStorageError(err))),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, path: storagePath, fileName: file.name });
        } catch (err) {
          reject(new Error(mapStorageError(err)));
        }
      },
    );
  });
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Solo se permiten imágenes en formato JPG, PNG o WebP.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'La imagen supera el límite máximo permitido de 2 MB.';
  }
  return null;
}

export function validateResumeFile(file: File): string | null {
  if (!ALLOWED_RESUME_TYPES.has(file.type)) {
    return 'Solo se permiten currículums en formato PDF, DOC o DOCX.';
  }
  if (file.size > MAX_RESUME_BYTES) {
    return 'El currículum supera el límite máximo permitido de 5 MB.';
  }
  return null;
}

export async function uploadUserAvatar(
  uid: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  const path = `avatars/${uid}/${Date.now()}_${sanitizeFileName(file.name)}`;
  return runUpload(path, file, onProgress);
}

export async function uploadCompanyLogo(
  uid: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) throw new Error(validationError);
  const path = `company-logos/${uid}/${Date.now()}_${sanitizeFileName(file.name)}`;
  return runUpload(path, file, onProgress);
}

export async function uploadWorkerResume(
  uid: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  const validationError = validateResumeFile(file);
  if (validationError) throw new Error(validationError);
  const path = `resumes/${uid}/${Date.now()}_${sanitizeFileName(file.name)}`;
  return runUpload(path, file, onProgress);
}

export async function deleteStorageFileByUrl(url?: string): Promise<void> {
  if (!url || !isFirebaseConfigured || !storage) return;
  try {
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch {
    // Si el archivo ya no existe o la URL es externa, no bloqueamos el flujo del usuario.
  }
}
