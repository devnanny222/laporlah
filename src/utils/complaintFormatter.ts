import type { AnalysisResult, LanguageCode, LocationData } from '../types';

export function getGoogleMapsLink(location: LocationData): string | null {
  if (location.mode === 'gps' && location.latitude !== null && location.longitude !== null) {
    return `https://www.google.com/maps?q=${location.latitude.toFixed(6)},${location.longitude.toFixed(6)}`;
  }
  if (location.manualAddress.trim().length > 0) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${location.manualAddress.trim()}, Pulau Pinang`
    )}`;
  }
  return null;
}

export function getEmbedMapUrl(location: LocationData): string | null {
  if (location.mode === 'gps' && location.latitude !== null && location.longitude !== null) {
    return `https://maps.google.com/maps?q=${location.latitude.toFixed(6)},${location.longitude.toFixed(6)}&z=17&output=embed`;
  }
  if (location.manualAddress.trim().length > 0) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(
      `${location.manualAddress.trim()}, Pulau Pinang`
    )}&z=16&output=embed`;
  }
  return null;
}

export function formatLocationBlock(location: LocationData, lang: LanguageCode): string {
  const mapsLink = getGoogleMapsLink(location);
  const hasGps = location.mode === 'gps' && location.latitude !== null && location.longitude !== null;
  const hasManual = location.manualAddress.trim().length > 0;

  if (lang === 'bm') {
    const lines: string[] = [];
    if (hasManual) {
      lines.push(`Lokasi / Alamat: ${location.manualAddress.trim()}`);
    }
    if (hasGps) {
      lines.push(
        `Koordinat GPS: ${location.latitude!.toFixed(6)}, ${location.longitude!.toFixed(6)}`
      );
    }
    if (mapsLink) {
      lines.push(`Pautan Google Maps: ${mapsLink}`);
    }
    if (lines.length === 0) {
      lines.push('Lokasi: (Sila nyatakan lokasi atau pautan Google Maps di sini)');
    }
    return lines.join('\n');
  }

  const lines: string[] = [];
  if (hasManual) {
    lines.push(`Location / Address: ${location.manualAddress.trim()}`);
  }
  if (hasGps) {
    lines.push(
      `GPS Coordinates: ${location.latitude!.toFixed(6)}, ${location.longitude!.toFixed(6)}`
    );
  }
  if (mapsLink) {
    lines.push(`Google Maps Link: ${mapsLink}`);
  }
  if (lines.length === 0) {
    lines.push('Location: (Please insert street name or Google Maps link here)');
  }
  return lines.join('\n');
}

export function formatFullComplaintText(
  analysis: AnalysisResult,
  location: LocationData,
  lang: LanguageCode
): string {
  const rawDraft =
    lang === 'bm'
      ? analysis?.complaint_bm ?? analysis?.complaint_en
      : analysis?.complaint_en ?? analysis?.complaint_bm;

  const draft = {
    subject:
      rawDraft?.subject ||
      (lang === 'bm'
        ? `Aduan Awam: ${analysis?.issue_type ?? 'Isu Infrastruktur'}`
        : `Public Infrastructure Report: ${analysis?.issue_type ?? 'Infrastructure Issue'}`),
    body: rawDraft?.body ?? '',
  };

  const authorityFullName = analysis?.authority_full_name || 'Pihak Berkuasa Tempatan';
  const authorityCode = analysis?.responsible_authority || 'MBPP / MBSP';
  const severity = analysis?.severity || 'Medium';
  const locationBlock = formatLocationBlock(location, lang);

  if (lang === 'bm') {
    return [
      `Kepada: ${authorityFullName} (${authorityCode})`,
      `Perkara: ${draft.subject}`,
      `Tahap Keutamaan: ${severity}`,
      '',
      'Tuan/Puan,',
      '',
      draft.body,
      '',
      locationBlock,
      '',
      'Sekian, terima kasih.',
      '',
      'Yang benar,',
      'Penduduk Pulau Pinang',
    ].join('\n');
  }

  return [
    `To: ${authorityFullName} (${authorityCode})`,
    `Subject: ${draft.subject}`,
    `Priority: ${severity}`,
    '',
    'Dear Sir/Madam,',
    '',
    draft.body,
    '',
    locationBlock,
    '',
    'Thank you for your attention and assistance.',
    '',
    'Yours sincerely,',
    'Penang Resident',
  ].join('\n');
}

export function buildSendMessage(
  analysis: AnalysisResult,
  location: LocationData,
  lang: LanguageCode,
  maxChars = 1500
): string {
  const rawDraft =
    lang === 'bm'
      ? analysis?.complaint_bm ?? analysis?.complaint_en
      : analysis?.complaint_en ?? analysis?.complaint_bm;

  const issueType = analysis?.issue_type || 'Infrastructure Issue';
  const subject =
    rawDraft?.subject ||
    (lang === 'bm' ? `Aduan Awam: ${issueType}` : `Public Report: ${issueType}`);
  const body = (rawDraft?.body ?? '').trim();
  const locationBlock = formatLocationBlock(location, lang);

  const assemble = (bodyText: string) =>
    lang === 'bm'
      ? [
          `Perkara: ${subject}`,
          `Jenis Isu: ${issueType}`,
          '',
          bodyText,
          '',
          locationBlock,
        ].join('\n')
      : [
          `Subject: ${subject}`,
          `Issue Type: ${issueType}`,
          '',
          bodyText,
          '',
          locationBlock,
        ].join('\n');

  const full = assemble(body);
  if (full.length <= maxChars) {
    return full;
  }

  const overhead = assemble('').length;
  const availableForBody = Math.max(80, maxChars - overhead - 3);
  const truncatedBody = `${body.slice(0, availableForBody).trimEnd()}...`;
  return assemble(truncatedBody).slice(0, maxChars);
}
