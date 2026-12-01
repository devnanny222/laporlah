import { useRef, useState } from 'react';
import { Camera, RefreshCw, Upload } from 'lucide-react';
import { compressImageFile } from '../utils/imageCompressor';

interface PhotoDropzoneProps {
  imageDataUrl: string | null;
  fileName: string | null;
  isAnalyzing: boolean;
  onImageSelected: (dataUrl: string, mimeType: string, name: string) => void;
  onReanalyze: () => void;
}

export function PhotoDropzone({
  imageDataUrl,
  fileName,
  isAnalyzing,
  onImageSelected,
  onReanalyze,
}: PhotoDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a photo file (JPG, PNG, or WebP).');
      return;
    }

    try {
      const { dataUrl, mimeType } = await compressImageFile(file);
      onImageSelected(dataUrl, mimeType, file.name);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to read this photo. Please try another.'
      );
    }
  };

  const openPicker = () => {
    inputRef.current?.click();
  };

  return (
    <section
      aria-labelledby="step-snap-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2
            id="step-snap-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
          >
            1. Problem Photo
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Show the pothole, drain, streetlight, rubbish, or water leak clearly.
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload or take a photo of the infrastructure problem"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {!imageDataUrl ? (
        <button
          type="button"
          onClick={openPicker}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`group flex min-h-[240px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
            isDragging
              ? 'border-teal-500 bg-teal-50/70 dark:border-teal-400 dark:bg-teal-950/30'
              : 'border-slate-300 bg-slate-50/70 hover:border-teal-500 hover:bg-teal-50/40 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-teal-500 dark:hover:bg-teal-950/20'
          }`}
        >
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#10B981] text-white shadow-md shadow-teal-600/20 transition-transform duration-200 group-hover:scale-105">
            <Camera className="h-7 w-7" strokeWidth={1.85} aria-hidden="true" />
          </span>
          <span className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Tap to snap or upload a photo
          </span>
          <span className="mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">
            Use your phone camera or choose an existing photo from your device
          </span>
          <span className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition-opacity group-hover:opacity-95 whitespace-nowrap">
            <Upload className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Choose Photo
          </span>
        </button>
      ) : (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
            <img
              src={imageDataUrl}
              alt="Uploaded public infrastructure issue preview"
              referrerPolicy="no-referrer"
              className="max-h-[340px] w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="truncate text-sm text-slate-500 dark:text-slate-400 max-w-[220px]">
              {fileName || 'Uploaded photo'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openPicker}
                disabled={isAnalyzing}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Camera className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Change photo
              </button>
              <button
                type="button"
                onClick={onReanalyze}
                disabled={isAnalyzing}
                className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition-all hover:opacity-95 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                {isAnalyzing ? 'Analysing...' : 'Analyse again'}
              </button>
            </div>
          </div>
        </div>
      )}

      {uploadError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {uploadError}
        </p>
      )}
    </section>
  );
}
