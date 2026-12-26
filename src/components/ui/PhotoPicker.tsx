import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus, Loader2, Trash2, Upload, UserRound } from 'lucide-react';
import clsx from 'clsx';
import { SAMPLE_CROP_IMAGES } from '../../data/constants';
import { uploadImage } from '../../services/uploadService';
import { ServiceError } from '../../services/storage';
import { compressImageFile } from '../../utils/image';
import { Button } from './Button';

interface PhotoPickerLabels {
  upload: string;
  change: string;
  remove: string;
}

interface PhotoPickerProps {
  shape?: 'cover' | 'avatar';
  value: string;
  onChange: (value: string) => void;
  labels?: PhotoPickerLabels;
  showSamples?: boolean;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function PhotoPicker({ shape = 'cover', value, onChange, labels, showSamples = true }: PhotoPickerProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState('');

  const text: PhotoPickerLabels = labels ?? {
    upload: t('cropForm.photoUpload'),
    change: t('cropForm.photoChange'),
    remove: t('cropForm.photoRemove'),
  };

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const clearPreview = () => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setPreview(null);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(t('cropForm.photoTypeError'));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(t('cropForm.photoSizeError'));
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const compressed = await compressImageFile(
        file,
        shape === 'avatar' ? 420 : 1000,
        shape === 'avatar' ? 0.85 : 0.82,
      );
      clearPreview();
      previewRef.current = URL.createObjectURL(compressed);
      setPreview(previewRef.current);
      const result = await uploadImage(compressed, (percent) => setProgress(percent));
      onChange(result.url);
      clearPreview();
    } catch (caught) {
      clearPreview();
      const code = caught instanceof ServiceError ? caught.code : 'uploadFailed';
      if (code === 'imageTooLarge') setError(t('cropForm.photoSizeError'));
      else if (code === 'imageInvalid') setError(t('cropForm.photoTypeError'));
      else setError(t('errors.generic'));
    } finally {
      setBusy(false);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const avatar = shape === 'avatar';
  const shown = preview ?? value;
  const busyLabel = `${t('cropForm.photoUploadingProgress', { progress })}`;

  return (
    <div className="min-w-0">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />

      {avatar ? (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
          <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-primary-50">
            {shown ? (
              <img src={shown} alt="" className="h-full w-full object-cover" />
            ) : (
              <UserRound className="h-11 w-11 text-primary-300" aria-hidden="true" />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              leftIcon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            >
              {busy ? busyLabel : value ? text.change : text.upload}
            </Button>
            {value && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange('')}
                disabled={busy}
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                {text.remove}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-surface">
            {shown ? (
              <img
                src={shown}
                alt={t('common.preview')}
                className="aspect-[16/10] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 text-muted">
                <ImagePlus className="h-8 w-8 text-primary-300" aria-hidden="true" />
                <span className="text-xs font-medium">{t('cropForm.photoHints')}</span>
              </div>
            )}
            {busy && (
              <div className="absolute inset-x-0 bottom-0 bg-black/45 px-3 py-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/30">
                  <div
                    className="h-full rounded-full bg-white transition-[width] duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-1 text-center text-[11px] font-semibold text-white" aria-live="polite">
                  {busyLabel}
                </p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              leftIcon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            >
              {busy ? busyLabel : value ? text.change : text.upload}
            </Button>
            {value && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange('')}
                disabled={busy}
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                {text.remove}
              </Button>
            )}
            <span className="text-xs text-muted">{t('cropForm.photoHints')}</span>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-2 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      )}

      {!avatar && showSamples && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-muted">{t('cropForm.photoOrSample')}</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
            {SAMPLE_CROP_IMAGES.map((sample) => (
              <button
                key={sample.src}
                type="button"
                onClick={() => {
                  setError('');
                  onChange(sample.src);
                }}
                title={sample.label}
                aria-label={`${t('cropForm.photoOrSample')}: ${sample.label}`}
                className={clsx(
                  'overflow-hidden rounded-lg border-2 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
                  value === sample.src
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-transparent opacity-85 hover:border-primary-200 hover:opacity-100',
                )}
              >
                <img
                  src={sample.src}
                  alt={sample.label}
                  loading="lazy"
                  className="aspect-square h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
