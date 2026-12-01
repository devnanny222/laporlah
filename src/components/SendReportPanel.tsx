import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  Mail,
  MessageCircle,
  Paperclip,
  Phone,
  RotateCcw,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AUTHORITY_CONTACTS,
  isElectricalIssue,
  resolveAuthorityKey,
} from '../config/authorityContacts';
import type { AnalysisResult, LanguageCode, LocationData } from '../types';
import { buildSendMessage, getGoogleMapsLink } from '../utils/complaintFormatter';

interface SendReportPanelProps {
  analysis: AnalysisResult;
  location: LocationData;
  language: LanguageCode;
  hasPhoto: boolean;
}

type NoticeType = 'whatsapp' | 'email' | 'no-contact' | null;

function generateReferenceCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `LL-${y}${m}${d}-${rand}`;
}

export function SendReportPanel({
  analysis,
  location,
  language,
  hasPhoto,
}: SendReportPanelProps) {
  const isElectrical = isElectricalIssue(
    analysis.issue_type,
    analysis.responsible_authority,
    analysis.isElectrical
  );
  const authorityKey = resolveAuthorityKey(
    analysis.responsible_authority,
    isElectrical,
    analysis.issue_type
  );
  const contact = authorityKey ? AUTHORITY_CONTACTS[authorityKey] : null;
  const shortName = authorityKey ?? analysis.responsible_authority;
  const displayAuthorityName = contact?.name || analysis.authority_full_name;

  const activeDraft =
    language === 'bm'
      ? analysis.complaint_bm ?? analysis.complaint_en
      : analysis.complaint_en ?? analysis.complaint_bm;

  const messageText = useMemo(
    () => buildSendMessage(analysis, location, language, 1500),
    [analysis, location, language]
  );

  const whatsappDigits = (contact?.whatsapp || '').replace(/[^\d]/g, '');
  const emailAddress = (contact?.email || '').trim();
  const phoneNumber = (contact?.phone || '').trim();
  const portalUrl = (contact?.portal || '').trim();

  const hasWhatsapp = whatsappDigits.length > 0;
  const hasEmail = emailAddress.length > 0;
  const hasPhone = phoneNumber.length > 0;
  const hasPortal = portalUrl.length > 0;
  const hasAnyChannel = hasWhatsapp || hasEmail || hasPhone || hasPortal;

  const [activeNotice, setActiveNotice] = useState<NoticeType>(null);
  const [sentChannel, setSentChannel] = useState<'whatsapp' | 'email' | 'phone' | 'portal' | null>(
    null
  );
  const [photoAttachedChecked, setPhotoAttachedChecked] = useState(hasPhoto);
  const [referenceCode, setReferenceCode] = useState(() => generateReferenceCode());
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedNoticeReport, setCopiedNoticeReport] = useState(false);

  useEffect(() => {
    setActiveNotice(hasAnyChannel ? null : 'no-contact');
    setSentChannel(null);
    setReferenceCode(generateReferenceCode());
  }, [messageText, hasAnyChannel]);

  useEffect(() => {
    setPhotoAttachedChecked(hasPhoto);
  }, [hasPhoto]);

  const subjectLine =
    activeDraft?.subject ||
    (language === 'bm'
      ? `Aduan Awam: ${analysis.issue_type}`
      : `Public Infrastructure Report: ${analysis.issue_type}`);

  const whatsappUrl = useMemo(() => {
    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(messageText)}`;
  }, [whatsappDigits, messageText]);

  const mailtoUrl = useMemo(() => {
    return `mailto:${encodeURIComponent(emailAddress)}?subject=${encodeURIComponent(
      subjectLine
    )}&body=${encodeURIComponent(messageText)}`;
  }, [emailAddress, subjectLine, messageText]);

  const hasLocationLink = Boolean(getGoogleMapsLink(location));

  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleWhatsAppClick = () => {
    if (!hasAnyChannel) {
      setActiveNotice('no-contact');
      return;
    }
    if (hasWhatsapp) {
      setActiveNotice(null);
      openExternal(whatsappUrl);
      setSentChannel('whatsapp');
    } else {
      setActiveNotice('whatsapp');
    }
  };

  const handleEmailClick = () => {
    if (!hasAnyChannel) {
      setActiveNotice('no-contact');
      return;
    }
    if (hasEmail) {
      setActiveNotice(null);
      openExternal(mailtoUrl);
      setSentChannel('email');
    } else {
      setActiveNotice('email');
    }
  };

  const handlePortalClick = () => {
    if (hasPortal) {
      openExternal(portalUrl);
      setSentChannel('portal');
    }
  };

  const handleCopyReportFromNotice = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopiedNoticeReport(true);
      window.setTimeout(() => setCopiedNoticeReport(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = messageText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedNoticeReport(true);
      window.setTimeout(() => setCopiedNoticeReport(false), 2000);
    }
  };

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(referenceCode);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      setCopiedRef(false);
    }
  };

  const primaryBtnClass =
    'inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition-all hover:opacity-95 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 whitespace-nowrap';

  const secondaryBtnClass =
    'inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap';

  if (sentChannel) {
    return (
      <section
        aria-labelledby="report-prepared-heading"
        className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-slate-900 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <div>
            <h3
              id="report-prepared-heading"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Report prepared
            </h3>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              {sentChannel === 'phone'
                ? 'Hotline dialer opened. Keep these details handy while speaking with the officer.'
                : sentChannel === 'portal'
                  ? 'Official portal opened in a new tab. Paste your report and attach your photo there.'
                  : 'Your report opened in your app. Attach your photo, then tap Send there.'}
            </p>
          </div>
        </div>

        <ul className="mt-5 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <li className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={photoAttachedChecked}
                onChange={(e) => setPhotoAttachedChecked(e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 text-teal-600 focus:ring-teal-600 dark:border-slate-700 dark:bg-slate-900"
              />
              <span>Photo attached before tapping Send</span>
            </label>
            <Paperclip className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} aria-hidden="true" />
          </li>

          <li className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                  hasLocationLink
                    ? 'bg-emerald-600 text-white'
                    : 'border border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                {hasLocationLink ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Info className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                )}
              </span>
              <span>
                {hasLocationLink
                  ? 'Google Maps location link included'
                  : 'Location link not set (pin GPS or add street name)'}
              </span>
            </div>
          </li>

          <li className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 dark:border-slate-800">
            <div className="flex items-center gap-3 text-sm">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-600 text-white">
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span className="text-slate-600 dark:text-slate-400">
                Reference to track report:{' '}
                <strong className="font-mono text-slate-900 tabular-nums dark:text-slate-100">
                  {referenceCode}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              {copiedRef ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2.2} aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Copy ref
                </>
              )}
            </button>
          </li>
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setSentChannel(null)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Send another way
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="send-report-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
    >
      {/* Auto-routed authority header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
        <div>
          <h3
            id="send-report-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50"
          >
            Send your report
          </h3>
          <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            Sending to:{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-50">
              {displayAuthorityName}
            </span>
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {analysis.authority_reasoning}
          </p>
        </div>

        {isElectrical ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-xs whitespace-nowrap shrink-0">
            <Zap className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
            TNB
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap shrink-0">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 dark:text-teal-700" strokeWidth={2.2} aria-hidden="true" />
            {shortName}
          </span>
        )}
      </div>

      {/* Always show active WhatsApp & Email buttons + Call hotline when phone exists */}
      <div className="mt-4 space-y-3">
        {isElectrical && hasPhone ? (
          <>
            <a
              href={`tel:${phoneNumber}`}
              onClick={() => {
                setActiveNotice(null);
                setSentChannel('phone');
              }}
              aria-label={`Call ${phoneNumber}`}
              className={primaryBtnClass}
            >
              <Phone className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              Call {phoneNumber}
            </a>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleEmailClick}
                className={secondaryBtnClass}
              >
                <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Send via Email
              </button>

              <button
                type="button"
                onClick={handleWhatsAppClick}
                className={secondaryBtnClass}
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Send via WhatsApp
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleWhatsAppClick}
                className={primaryBtnClass}
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Send via WhatsApp
              </button>

              <button
                type="button"
                onClick={handleEmailClick}
                className={secondaryBtnClass}
              >
                <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Send via Email
              </button>
            </div>

            {hasPhone && (
              <a
                href={`tel:${phoneNumber}`}
                onClick={() => {
                  setActiveNotice(null);
                  setSentChannel('phone');
                }}
                aria-label={`Call hotline ${phoneNumber}`}
                className={secondaryBtnClass}
              >
                <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Call hotline ({phoneNumber})
              </a>
            )}
          </>
        )}

        {/* Inline Notice Area (only one visible at a time) */}
        <div aria-live="polite">
          <AnimatePresence mode="wait">
            {activeNotice === 'whatsapp' && (
              <motion.div
                key="notice-whatsapp"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-100"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" strokeWidth={2.2} aria-hidden="true" />
                    <div className="space-y-1.5">
                      <p className="font-semibold">
                        {language === 'bm'
                          ? `${shortName} tidak mempunyai nombor WhatsApp rasmi.`
                          : `${shortName} does not have an official WhatsApp number.`}
                      </p>
                      {hasPhone && (
                        <p className="text-amber-900 dark:text-amber-200">
                          {language === 'bm'
                            ? `Sila buat aduan dengan menghubungi talian hotline: ${phoneNumber}`
                            : `Please report by calling the hotline: ${phoneNumber}`}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNotice(null)}
                    aria-label="Close notice"
                    className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/60"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    {language === 'bm' ? 'Tutup' : 'Close'}
                  </button>
                </div>

                {(hasPhone || hasEmail) && (
                  <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                    {hasPhone && (
                      <a
                        href={`tel:${phoneNumber}`}
                        onClick={() => setSentChannel('phone')}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
                      >
                        <Phone className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                        {language === 'bm' ? `Hubungi ${phoneNumber}` : `Call ${phoneNumber}`}
                      </a>
                    )}
                    {hasEmail && (
                      <button
                        type="button"
                        onClick={handleEmailClick}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-amber-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {language === 'bm' ? 'Hantar melalui E-mel' : 'Send via Email instead'}
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {activeNotice === 'email' && (
              <motion.div
                key="notice-email"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-100"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" strokeWidth={2.2} aria-hidden="true" />
                    <div className="space-y-1.5">
                      <p className="font-semibold">
                        {language === 'bm'
                          ? `${shortName} tidak mempunyai alamat e-mel awam.`
                          : `${shortName} does not have a public email address.`}
                      </p>
                      {hasWhatsapp ? (
                        <p className="text-amber-900 dark:text-amber-200">
                          {language === 'bm'
                            ? `Sila buat aduan melalui WhatsApp: ${whatsappDigits}`
                            : `Please report via WhatsApp: ${whatsappDigits}`}
                        </p>
                      ) : hasPhone ? (
                        <p className="text-amber-900 dark:text-amber-200">
                          {language === 'bm'
                            ? `Sila hubungi talian hotline: ${phoneNumber}`
                            : `Please call the hotline: ${phoneNumber}`}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNotice(null)}
                    aria-label="Close notice"
                    className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/60"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    {language === 'bm' ? 'Tutup' : 'Close'}
                  </button>
                </div>

                {(hasWhatsapp || hasPhone || hasPortal) && (
                  <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                    {hasWhatsapp ? (
                      <button
                        type="button"
                        onClick={handleWhatsAppClick}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {language === 'bm' ? 'Hantar melalui WhatsApp' : 'Send via WhatsApp instead'}
                      </button>
                    ) : hasPhone ? (
                      <a
                        href={`tel:${phoneNumber}`}
                        onClick={() => setSentChannel('phone')}
                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#10B981] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap"
                      >
                        <Phone className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                        {language === 'bm' ? `Hubungi ${phoneNumber}` : `Call ${phoneNumber}`}
                      </a>
                    ) : null}

                    {hasPortal && (
                      <button
                        type="button"
                        onClick={handlePortalClick}
                        className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-amber-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <ExternalLink className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {language === 'bm' ? 'Buka portal rasmi' : 'Open official portal'}
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {activeNotice === 'no-contact' && (
              <motion.div
                key="notice-no-contact"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-100"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" strokeWidth={2.2} aria-hidden="true" />
                    <p className="font-medium">
                      {language === 'bm'
                        ? `Maklumat hubungan rasmi belum ditetapkan untuk ${displayAuthorityName}. Salin aduan ini dan hantar melalui saluran rasmi pihak berkuasa.`
                        : `Official contact details are not set for ${displayAuthorityName}. Copy the report and submit it through the authority's official channel.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNotice(null)}
                    aria-label="Close notice"
                    className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900/60"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    {language === 'bm' ? 'Tutup' : 'Close'}
                  </button>
                </div>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleCopyReportFromNotice}
                    className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 dark:border-amber-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    {copiedNoticeReport ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" strokeWidth={2.2} aria-hidden="true" />
                        {language === 'bm' ? 'Disalin' : 'Copied'}
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        {language === 'bm' ? 'Salin aduan' : 'Copy report'}
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="pt-1 text-sm text-slate-600 dark:text-slate-400">
          This opens WhatsApp or your email app with the report pre-filled. Attach your photo, then tap Send.
        </p>
      </div>
    </section>
  );
}
