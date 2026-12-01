import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileText,
  Info,
  Languages,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AUTHORITY_CONTACTS,
  isElectricalIssue,
  isWaterPipeIssue,
} from '../config/authorityContacts';
import type { AnalysisResult, LanguageCode, LocationData, SeverityLevel } from '../types';
import {
  formatFullComplaintText,
  formatLocationBlock,
} from '../utils/complaintFormatter';
import { SendReportPanel } from './SendReportPanel';

interface ResultsPanelProps {
  analysis: AnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  location: LocationData;
  locationChangedSinceAnalysis: boolean;
  hasPhoto: boolean;
  onRetry: () => void;
}

function getSeverityBadgeClasses(severity: SeverityLevel): {
  wrapper: string;
  label: string;
  Icon: typeof ShieldCheck;
} {
  switch (severity) {
    case 'High':
      return {
        wrapper:
          'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70',
        label: 'High Severity',
        Icon: ShieldAlert,
      };
    case 'Medium':
      return {
        wrapper:
          'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70',
        label: 'Medium Severity',
        Icon: AlertTriangle,
      };
    case 'Low':
    default:
      return {
        wrapper:
          'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70',
        label: 'Low Severity',
        Icon: ShieldCheck,
      };
  }
}

export function ResultsPanel({
  analysis,
  isLoading,
  error,
  location,
  locationChangedSinceAnalysis,
  hasPhoto,
  onRetry,
}: ResultsPanelProps) {
  const [language, setLanguage] = useState<LanguageCode>('bm');
  const [copied, setCopied] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6" aria-live="polite" aria-busy="true">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="space-y-2">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Analysing your photo...
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Identifying the issue, severity, and responsible Penang authority.
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="skeleton-shimmer h-10 w-28 rounded-xl" />
              <div className="skeleton-shimmer h-8 w-36 rounded-full" />
            </div>
            <div className="skeleton-shimmer h-4 w-3/4 rounded-md" />
            <div className="skeleton-shimmer h-4 w-full rounded-md" />
            <div className="skeleton-shimmer h-4 w-5/6 rounded-md" />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="skeleton-shimmer h-6 w-48 rounded-md" />
            <div className="skeleton-shimmer h-10 w-44 rounded-xl" />
          </div>
          <div className="space-y-3">
            <div className="skeleton-shimmer h-5 w-2/3 rounded-md" />
            <div className="skeleton-shimmer h-4 w-full rounded-md" />
            <div className="skeleton-shimmer h-4 w-full rounded-md" />
            <div className="skeleton-shimmer h-4 w-4/5 rounded-md" />
            <div className="skeleton-shimmer h-4 w-11/12 rounded-md" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="skeleton-shimmer h-12 rounded-xl" />
            <div className="skeleton-shimmer h-12 rounded-xl" />
            <div className="skeleton-shimmer h-12 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm dark:border-rose-900/60 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            <AlertTriangle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Analysis could not be completed
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300">{error}</p>
            {hasPhoto && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  Try Again
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col items-start">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
            <FileText className="h-6 w-6" strokeWidth={1.85} aria-hidden="true" />
          </span>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Ready to prepare your report
          </h2>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
            Upload a photo on the left and LaporLah will automatically identify the problem, route it to the right Penang authority, and draft a formal complaint in Bahasa Malaysia and English.
          </p>

          <div className="mt-6 w-full border-t border-slate-200/80 pt-5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Penang authorities we route to
            </h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">MBPP</dt>
                <dd className="text-right text-slate-600 dark:text-slate-400">
                  Penang Island roads, drains, rubbish, trees, streetlights
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">MBSP</dt>
                <dd className="text-right text-slate-600 dark:text-slate-400">
                  Seberang Perai roads, drains, rubbish, trees, streetlights
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">PBA Penang</dt>
                <dd className="text-right text-slate-600 dark:text-slate-400">
                  Water pipe leaks & burst mains
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">TNB</dt>
                <dd className="text-right text-slate-600 dark:text-slate-400">
                  Electrical & power cable hazards
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="font-semibold text-slate-900 dark:text-slate-100">JKR</dt>
                <dd className="text-right text-slate-600 dark:text-slate-400">
                  Federal & state highways and main roads
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    );
  }

  const isElectrical = isElectricalIssue(
    analysis.issue_type,
    analysis.responsible_authority,
    analysis.isElectrical
  );
  const isWaterPipe =
    !isElectrical &&
    isWaterPipeIssue(analysis.issue_type, analysis.responsible_authority);

  const isDangerousElectrical =
    Boolean(analysis.isDangerous) ||
    /\b(fallen\s+power\s*line|exposed\s+live\s*wire|live\s*wire|downed\s+line|exposed\s+wire|sparking)\b/i.test(
      analysis.issue_type
    );

  const effectiveAnalysis: AnalysisResult = isElectrical
    ? {
        ...analysis,
        responsible_authority: 'TNB',
        authority_full_name: AUTHORITY_CONTACTS.TNB.name,
        is_uncertain_authority: false,
        isElectrical: true,
        isDangerous: isDangerousElectrical,
      }
    : isWaterPipe
      ? {
          ...analysis,
          responsible_authority: 'PBA',
          authority_full_name: AUTHORITY_CONTACTS.PBA.name,
          is_uncertain_authority: false,
        }
      : analysis;

  const severityMeta = getSeverityBadgeClasses(effectiveAnalysis.severity);
  const SeverityIcon = severityMeta.Icon;
  const rawDraft =
    language === 'bm'
      ? effectiveAnalysis.complaint_bm ?? effectiveAnalysis.complaint_en
      : effectiveAnalysis.complaint_en ?? effectiveAnalysis.complaint_bm;
  const activeDraft = {
    subject:
      rawDraft?.subject ||
      (language === 'bm'
        ? `Aduan Awam: ${effectiveAnalysis.issue_type}`
        : `Public Infrastructure Report: ${effectiveAnalysis.issue_type}`),
    body: rawDraft?.body ?? '',
  };
  const fullText = formatFullComplaintText(effectiveAnalysis, location, language);
  const locationPreview = formatLocationBlock(location, language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea');
      textarea.value = fullText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const authoritySlug = (effectiveAnalysis.responsible_authority || 'Penang').replace(/[^a-zA-Z0-9]+/g, '-');
    link.download = `LaporLah-${authoritySlug}-${language.toUpperCase()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Dangerous Fallen / Exposed Live Wire Banner */}
      {isDangerousElectrical && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-600 p-4 text-white shadow-sm dark:border-rose-700 dark:bg-rose-700 sm:p-5"
        >
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-white" strokeWidth={2.2} aria-hidden="true" />
          <p className="text-sm font-semibold leading-relaxed sm:text-base">
            Danger: stay far away from fallen or exposed power lines. Do not touch anything near them. Call 15454, or 999 in an emergency.
          </p>
        </div>
      )}

      {/* Authority Card */}
      <section
        aria-labelledby="authority-card-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {isElectrical ? (
              <span className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-1.5 text-sm font-bold tracking-tight text-slate-950 shadow-xs whitespace-nowrap">
                <Zap className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                TNB · 15454
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-1.5 text-sm font-bold tracking-tight text-white dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap">
                <ShieldCheck className="h-4 w-4 text-emerald-400 dark:text-teal-700" strokeWidth={2.2} aria-hidden="true" />
                {effectiveAnalysis.responsible_authority}
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${severityMeta.wrapper}`}
          >
            <SeverityIcon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            {severityMeta.label}
          </span>
        </div>

        <div className="mt-4">
          <h2
            id="authority-card-heading"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            {effectiveAnalysis.issue_type}
          </h2>
          <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-400">
            Recommended Authority · {effectiveAnalysis.authority_full_name}
          </p>
        </div>

        <div className="mt-4 space-y-2.5 border-t border-slate-200/80 pt-4 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <p>
            <span className="font-semibold text-slate-900 dark:text-slate-100">Why this authority: </span>
            {analysis.authority_reasoning}
          </p>
          <p>
            <span className="font-semibold text-slate-900 dark:text-slate-100">Severity assessment: </span>
            {analysis.severity_reason}
          </p>
        </div>

        {effectiveAnalysis.is_uncertain_authority && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>
              Pin your GPS location or enter a Penang street name so we can confirm whether MBPP (Island) or MBSP (Seberang Perai) applies.
            </span>
          </div>
        )}

        {locationChangedSinceAnalysis && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 text-sm text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200">
            <span>Location updated — refresh to verify the responsible council.</span>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              Re-check authority
            </button>
          </div>
        )}
      </section>

      {/* Complaint Document Card */}
      <section
        aria-labelledby="complaint-doc-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-teal-600 dark:text-teal-400" strokeWidth={2} aria-hidden="true" />
            <h2
              id="complaint-doc-heading"
              className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
            >
              3. Ready-to-Send Complaint
            </h2>
          </div>

          <div
            role="group"
            aria-label="Complaint language"
            className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => setLanguage('bm')}
              aria-pressed={language === 'bm'}
              className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                language === 'bm'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Bahasa Malaysia
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              aria-pressed={language === 'en'}
              className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Clean Document Body */}
        <article className="mt-5 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 text-base leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 sm:p-5">
          <div className="space-y-1 border-b border-slate-200/80 pb-3 text-sm dark:border-slate-800">
            <p className="text-slate-500 dark:text-slate-400">
              {language === 'bm' ? 'Kepada' : 'To'}:{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {effectiveAnalysis.authority_full_name} ({effectiveAnalysis.responsible_authority})
              </span>
            </p>
            <p className="text-slate-900 dark:text-slate-50">
              <span className="text-slate-500 dark:text-slate-400">
                {language === 'bm' ? 'Perkara' : 'Subject'}:{' '}
              </span>
              <span className="font-semibold">{activeDraft.subject}</span>
            </p>
          </div>

          <div className="mt-4 space-y-4">
            <p className="font-medium text-slate-900 dark:text-slate-100">
              {language === 'bm' ? 'Tuan/Puan,' : 'Dear Sir/Madam,'}
            </p>

            <p className="whitespace-pre-line">{activeDraft.body}</p>

            <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-3 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                <MapPin className="h-4 w-4 text-teal-600 dark:text-teal-400" strokeWidth={2} aria-hidden="true" />
                <span>{language === 'bm' ? 'Butiran Lokasi' : 'Location Details'}</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed break-all">
                {locationPreview}
              </pre>
            </div>

            <div className="pt-1 text-slate-700 dark:text-slate-300">
              <p>{language === 'bm' ? 'Sekian, terima kasih.' : 'Thank you for your attention and assistance.'}</p>
              <p className="mt-3 font-medium text-slate-900 dark:text-slate-100">
                {language === 'bm' ? 'Penduduk Pulau Pinang' : 'Penang Resident'}
              </p>
            </div>
          </div>
        </article>

        {/* Copy & Download Actions */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Copy
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Download as text
          </button>
        </div>
      </section>

      <SendReportPanel
        analysis={effectiveAnalysis}
        location={location}
        language={language}
        hasPhoto={hasPhoto}
      />
    </motion.div>
  );
}
