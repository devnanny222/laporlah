import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { LocationCard } from './components/LocationCard';
import { PhotoDropzone } from './components/PhotoDropzone';
import { ResultsPanel } from './components/ResultsPanel';
import { StepIndicator } from './components/StepIndicator';
import type { AnalysisResult, LocationData } from './types';

const INITIAL_LOCATION: LocationData = {
  mode: 'idle',
  latitude: null,
  longitude: null,
  accuracy: null,
  manualAddress: '',
  errorMessage: null,
};

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('laporlah-theme') === 'dark';
  });

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [fileName, setFileName] = useState<string | null>(null);

  const [location, setLocation] = useState<LocationData>(INITIAL_LOCATION);
  const locationRef = useRef<LocationData>(INITIAL_LOCATION);
  locationRef.current = location;

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analyzedLocationSnapshot, setAnalyzedLocationSnapshot] = useState<string>('');

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('laporlah-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('laporlah-theme', 'light');
    }
  }, [isDark]);

  const getLocationSignature = (loc: LocationData) =>
    `${loc.mode}|${loc.latitude?.toFixed(4) ?? ''}|${loc.longitude?.toFixed(4) ?? ''}|${loc.manualAddress.trim()}`;

  const requestGps = useCallback((): Promise<LocationData> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const fallback: LocationData = {
          ...locationRef.current,
          mode: 'error',
          errorMessage:
            'GPS is not supported on this browser. Please type your Penang street name or landmark below.',
        };
        setLocation(fallback);
        resolve(fallback);
        return;
      }

      setLocation((prev) => ({
        ...prev,
        mode: 'locating',
        errorMessage: null,
      }));

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next: LocationData = {
            ...locationRef.current,
            mode: 'gps',
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            errorMessage: null,
          };
          setLocation(next);
          resolve(next);
        },
        (err) => {
          let message =
            'Could not access your GPS location. Please type your Penang street name or landmark below.';
          if (err.code === err.PERMISSION_DENIED) {
            message =
              'Location permission was denied. No worries — type your Penang street name or landmark below instead.';
          } else if (err.code === err.TIMEOUT) {
            message =
              'GPS took too long to respond. You can try again or enter your street name below.';
          }
          const fallback: LocationData = {
            ...locationRef.current,
            mode: 'error',
            errorMessage: message,
          };
          setLocation(fallback);
          resolve(fallback);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        }
      );
    });
  }, []);

  const runAnalysis = useCallback(
    async (dataUrl: string, mimeType: string, locOverride?: LocationData) => {
      const activeLoc = locOverride ?? locationRef.current;
      setIsAnalyzing(true);
      setAnalysisError(null);

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: dataUrl,
            mimeType,
            latitude: activeLoc.latitude,
            longitude: activeLoc.longitude,
            manualAddress: activeLoc.manualAddress,
          }),
        });

        const rawResponseText = await response.text();
        console.log('[LaporLah] /api/analyze status:', response.status, 'raw response:', rawResponseText);

        let payload: Record<string, unknown> = {};
        try {
          payload = rawResponseText ? JSON.parse(rawResponseText) : {};
        } catch (parseErr) {
          console.error('[LaporLah] Failed to parse /api/analyze JSON:', parseErr, rawResponseText);
          throw new Error('Server returned an invalid response. Please try again.');
        }

        if (!response.ok) {
          console.warn('[LaporLah] /api/analyze error payload:', payload);
          throw new Error(
            (typeof payload.error === 'string' && payload.error) ||
              'Could not analyse this photo. Please try again.'
          );
        }

        if (
          !payload ||
          typeof payload !== 'object' ||
          (!payload.complaint_bm && !payload.complaint_en)
        ) {
          console.warn('[LaporLah] Incomplete analysis payload:', payload);
          throw new Error(
            'The analysis response was incomplete. Please try analysing your photo again.'
          );
        }

        setAnalysis(payload as unknown as AnalysisResult);
        setAnalyzedLocationSnapshot(getLocationSignature(activeLoc));
      } catch (err) {
        console.warn('[LaporLah] Analysis notice:', err);
        setAnalysisError(
          err instanceof Error
            ? err.message
            : 'Unable to reach the analysis service. Please try again.'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const handleImageSelected = useCallback(
    async (dataUrl: string, mimeType: string, name: string) => {
      setImageDataUrl(dataUrl);
      setImageMimeType(mimeType);
      setFileName(name);
      setAnalysis(null);
      setAnalysisError(null);

      let locToUse = locationRef.current;

      if (locToUse.mode === 'idle') {
        // Kick off GPS in parallel and wait briefly so initial routing knows Island vs Mainland when fast
        const gpsPromise = requestGps();
        const timeoutPromise = new Promise<LocationData>((resolve) =>
          window.setTimeout(() => resolve(locationRef.current), 1500)
        );
        locToUse = await Promise.race([gpsPromise, timeoutPromise]);
      }

      await runAnalysis(dataUrl, mimeType, locToUse);
    },
    [requestGps, runAnalysis]
  );

  const handleReanalyze = useCallback(() => {
    if (!imageDataUrl) return;
    runAnalysis(imageDataUrl, imageMimeType);
  }, [imageDataUrl, imageMimeType, runAnalysis]);

  const handleManualAddressChange = (address: string) => {
    setLocation((prev) => ({
      ...prev,
      mode: prev.mode === 'gps' ? 'gps' : 'manual',
      manualAddress: address,
      errorMessage: prev.mode === 'error' ? prev.errorMessage : null,
    }));
  };

  const handleReset = () => {
    setImageDataUrl(null);
    setFileName(null);
    setAnalysis(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
    setAnalyzedLocationSnapshot('');
  };

  const hasPhoto = Boolean(imageDataUrl);
  const hasLocation =
    (location.mode === 'gps' && location.latitude !== null) ||
    location.manualAddress.trim().length > 0;
  const hasResult = Boolean(analysis);

  const currentStep: 1 | 2 | 3 = !hasPhoto
    ? 1
    : hasResult
      ? 3
      : 2;

  const locationChangedSinceAnalysis =
    Boolean(analysis) &&
    location.mode !== 'locating' &&
    getLocationSignature(location) !== analyzedLocationSnapshot &&
    hasLocation;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Subtle Top Gradient Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-teal-50/80 via-emerald-50/30 to-transparent dark:from-teal-950/30 dark:via-emerald-950/10 dark:to-transparent"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[480px] flex-col px-4 pb-12 pt-5 sm:px-6 lg:max-w-[1040px] lg:px-8">
        {/* Header */}
        <header className="mb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* Custom LaporLah Pin-Shield Logo Mark */}
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#10B981] text-white shadow-md shadow-teal-600/20">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2.75C7.996 2.75 4.75 5.996 4.75 10c0 4.955 5.453 9.756 6.775 10.848a.75.75 0 0 0 .95 0C13.797 19.756 19.25 14.955 19.25 10c0-4.004-3.246-7.25-7.25-7.25Z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                  />
                  <path
                    d="m9.5 10.2 1.75 1.75 3.5-3.7"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
                  LaporLah
                </h1>
                <p className="text-sm font-medium text-teal-700 dark:text-teal-300">
                  Snap it. Pin it. Send it.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {hasPhoto && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span className="hidden sm:inline">New Report</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isDark ? (
                  <Sun className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Moon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <p className="mt-3 max-w-2xl text-base text-slate-600 dark:text-slate-300">
            Report potholes, clogged drains, broken streetlights, fallen trees, illegal dumping, or burst pipes anywhere in Penang.
          </p>
        </header>

        {/* 3-Step Progress Indicator */}
        <div className="mb-6">
          <StepIndicator
            currentStep={currentStep}
            hasPhoto={hasPhoto}
            hasLocation={hasLocation}
            hasResult={hasResult}
          />
        </div>

        {/* Main Responsive Two-Column Workspace */}
        <main className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="space-y-6 lg:col-span-5">
            <PhotoDropzone
              imageDataUrl={imageDataUrl}
              fileName={fileName}
              isAnalyzing={isAnalyzing}
              onImageSelected={handleImageSelected}
              onReanalyze={handleReanalyze}
            />

            <LocationCard
              location={location}
              onRequestGps={requestGps}
              onManualAddressChange={handleManualAddressChange}
            />
          </div>

          <div className="lg:col-span-7">
            <ResultsPanel
              analysis={analysis}
              isLoading={isAnalyzing}
              error={analysisError}
              location={location}
              locationChangedSinceAnalysis={locationChangedSinceAnalysis}
              hasPhoto={hasPhoto}
              onRetry={handleReanalyze}
            />
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-10 border-t border-slate-200/80 pt-6 text-center text-sm text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <p>
            AI-generated draft. Please verify the authority and submit via the official channel.
          </p>
          <p className="mt-1 font-medium text-slate-600 dark:text-slate-300">
            Built for Penang with Google AI
          </p>
        </footer>
      </div>
    </div>
  );
}
