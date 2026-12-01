import { Crosshair, ExternalLink, MapPin } from 'lucide-react';
import type { LocationData } from '../types';
import { getEmbedMapUrl, getGoogleMapsLink } from '../utils/complaintFormatter';

interface LocationCardProps {
  location: LocationData;
  onRequestGps: () => void;
  onManualAddressChange: (address: string) => void;
}

export function LocationCard({
  location,
  onRequestGps,
  onManualAddressChange,
}: LocationCardProps) {
  const hasGps =
    location.mode === 'gps' &&
    location.latitude !== null &&
    location.longitude !== null;
  const embedUrl = getEmbedMapUrl(location);
  const mapsLink = getGoogleMapsLink(location);
  const showManualInput =
    location.mode === 'error' ||
    location.mode === 'manual' ||
    location.manualAddress.trim().length > 0 ||
    !hasGps;

  return (
    <section
      aria-labelledby="step-pin-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="step-pin-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
          >
            2. Pin Location
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Helps route between Penang Island (MBPP) and Seberang Perai (MBSP).
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestGps}
          disabled={location.mode === 'locating'}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <Crosshair
            className={`h-4 w-4 text-teal-600 dark:text-teal-400 ${
              location.mode === 'locating' ? 'animate-spin' : ''
            }`}
            strokeWidth={2}
            aria-hidden="true"
          />
          {location.mode === 'locating'
            ? 'Finding GPS...'
            : hasGps
              ? 'Refresh GPS'
              : 'Use My GPS'}
        </button>
      </div>

      {location.mode === 'locating' && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="skeleton-shimmer h-40 w-full rounded-lg" />
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Getting your GPS location...
          </p>
        </div>
      )}

      {location.errorMessage && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {location.errorMessage}
        </div>
      )}

      {embedUrl && location.mode !== 'locating' && (
        <div className="mb-4 space-y-3">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950">
            <iframe
              title="Pinned location on Google Maps"
              src={embedUrl}
              className="h-52 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            {hasGps ? (
              <span className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                {location.latitude!.toFixed(5)}, {location.longitude!.toFixed(5)}
                {location.accuracy ? ` (±${Math.round(location.accuracy)}m)` : ''}
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Map preview based on your address
              </span>
            )}

            {mapsLink && (
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:text-teal-300 dark:hover:bg-teal-950/50 whitespace-nowrap"
              >
                <MapPin className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Open in Google Maps
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}

      {showManualInput && (
        <div>
          <label
            htmlFor="manual-address-input"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            {hasGps
              ? 'Street name or nearby landmark (optional)'
              : 'Enter Penang street name or landmark'}
          </label>
          <input
            id="manual-address-input"
            type="text"
            value={location.manualAddress}
            onChange={(e) => onManualAddressChange(e.target.value)}
            placeholder="e.g. Jalan Burma near Pulau Tikus Market, George Town"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Automatically included in your formal complaint draft.
          </p>
        </div>
      )}

      {hasGps && location.manualAddress.trim().length === 0 && (
        <div className="pt-1">
          <label
            htmlFor="manual-address-optional"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Add street name or landmark (optional)
          </label>
          <input
            id="manual-address-optional"
            type="text"
            value={location.manualAddress}
            onChange={(e) => onManualAddressChange(e.target.value)}
            placeholder="e.g. Opposite Sekolah Kebangsaan Jelutong"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-teal-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      )}
    </section>
  );
}
