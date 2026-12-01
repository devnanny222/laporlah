// Vercel serverless function: LaporLah photo analysis via Hugging Face.
// Replaces the Express /api/analyze route from server.ts (Gemini).

function inferPenangAreaHint(lat?: number | null, lng?: number | null, manualAddress?: string): string {
  const parts: string[] = [];

  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    const inPenangBounds = lat >= 5.1 && lat <= 5.62 && lng >= 100.14 && lng <= 100.58;
    if (inPenangBounds) {
      if (lng <= 100.352) {
        parts.push(
          `GPS coordinates (${lat.toFixed(5)}, ${lng.toFixed(5)}) are on Penang Island (Pulau Pinang), where local council jurisdiction is MBPP.`
        );
      } else {
        parts.push(
          `GPS coordinates (${lat.toFixed(5)}, ${lng.toFixed(5)}) are on the Penang Mainland (Seberang Perai), where local council jurisdiction is MBSP.`
        );
      }
    } else {
      parts.push(
        `GPS coordinates provided: (${lat.toFixed(5)}, ${lng.toFixed(5)}). Verify whether this falls under Penang Island (MBPP) or Seberang Perai (MBSP), or note uncertainty.`
      );
    }
  } else {
    parts.push('No GPS coordinates were provided.');
  }

  if (manualAddress && manualAddress.trim().length > 0) {
    parts.push(`User-provided address/landmark: "${manualAddress.trim()}".`);
  }

  return parts.join(' ');
}

function getAuthorityFullName(code: string): string {
  const upper = code.toUpperCase();
  if (upper.includes('MBPP') && upper.includes('MBSP')) {
    return 'MBPP / MBSP (Majlis Bandaraya Pulau Pinang atau Seberang Perai)';
  }
  if (upper.includes('MBPP')) {
    return 'Majlis Bandaraya Pulau Pinang (MBPP)';
  }
  if (upper.includes('MBSP')) {
    return 'Majlis Bandaraya Seberang Perai (MBSP)';
  }
  if (upper.includes('PBA')) {
    return 'Perbadanan Bekalan Air Pulau Pinang (PBAPP)';
  }
  if (upper.includes('TNB')) {
    return 'Tenaga Nasional Berhad (TNB)';
  }
  if (upper.includes('JKR')) {
    return 'Jabatan Kerja Raya Pulau Pinang (JKR)';
  }
  return code;
}

function stripJsonFences(rawText: string): string {
  let cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

function normalizeDraftObject(candidate: unknown): { subject: string; body: string } | null {
  if (!candidate || typeof candidate !== 'object') {
    return null;
  }
  const obj = candidate as Record<string, unknown>;
  const subject = typeof obj.subject === 'string' ? obj.subject.trim() : '';
  const body =
    typeof obj.body === 'string'
      ? obj.body.trim()
      : [obj.description, obj.urgency, obj.request]
          .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
          .map((v) => v.trim())
          .join('\n\n');

  if (!subject || !body) {
    return null;
  }
  return { subject, body };
}

function parseAndValidateAnalysis(rawText: string) {
  const cleanedJson = stripJsonFences(rawText);
  let parsed: unknown = JSON.parse(cleanedJson);

  if (Array.isArray(parsed)) {
    parsed = parsed[0];
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Parsed response is not a JSON object.');
  }

  const obj = parsed as Record<string, unknown>;
  const issueType = typeof obj.issue_type === 'string' ? obj.issue_type.trim() : '';
  const rawSeverity = typeof obj.severity === 'string' ? obj.severity.trim().toLowerCase() : '';
  const severity: 'Low' | 'Medium' | 'High' =
    rawSeverity === 'high' ? 'High' : rawSeverity === 'low' ? 'Low' : 'Medium';
  const severityReason =
    typeof obj.severity_reason === 'string' ? obj.severity_reason.trim() : '';
  const responsibleAuthority =
    typeof obj.responsible_authority === 'string' ? obj.responsible_authority.trim() : '';
  const authorityReasoning =
    typeof obj.authority_reasoning === 'string' ? obj.authority_reasoning.trim() : '';

  const complaintBm = normalizeDraftObject(obj.complaint_bm ?? obj.complaintBm);
  const complaintEn = normalizeDraftObject(obj.complaint_en ?? obj.complaintEn);

  if (!issueType || !responsibleAuthority || !complaintBm || !complaintEn) {
    throw new Error(
      `Missing required fields in parsed JSON. Keys present: ${Object.keys(obj).join(', ')}`
    );
  }

  const isElectricalFlag = Boolean(obj.isElectrical);
  const isDangerousFlag = Boolean(obj.isDangerous);

  const electricalKeywordMatch =
    /\b(electrical|electric|power\s*line|power\s*lines|cable|cables|transformer|streetlight|street\s*light|lamp\s*post|power\s*outage|blackout|live\s*wire|exposed\s*wire|utility\s*pole|feeder\s*pillar|tnb)\b/i.test(
      issueType
    );
  const effectiveElectrical =
    isElectricalFlag ||
    electricalKeywordMatch ||
    responsibleAuthority.toUpperCase().includes('TNB');

  const finalAuthority = effectiveElectrical ? 'TNB' : responsibleAuthority;

  const isUncertain =
    !effectiveElectrical &&
    (finalAuthority.includes('/') ||
      finalAuthority.toLowerCase().includes('unsure') ||
      finalAuthority.toLowerCase().includes('local council') ||
      authorityReasoning.toLowerCase().includes('unsure'));

  return {
    issue_type: issueType,
    severity: isDangerousFlag ? 'High' : severity,
    severity_reason: severityReason || 'Requires inspection by the responsible authority.',
    responsible_authority: finalAuthority,
    authority_full_name: getAuthorityFullName(finalAuthority),
    authority_reasoning: authorityReasoning || 'Routed based on the observed infrastructure issue.',
    is_uncertain_authority: isUncertain,
    isElectrical: effectiveElectrical,
    isDangerous: isDangerousFlag,
    complaint_bm: complaintBm,
    complaint_en: complaintEn,
  };
}

const SYSTEM_PROMPT = `You are LaporLah, a Penang public infrastructure triage assistant.
Route issues using this Penang guide:
- TNB: Any electrical issue (fallen power line, damaged cable, faulty transformer, broken streetlight, power outage, exposed wiring, utility pole) anywhere in Penang. Set isElectrical=true and responsible_authority="TNB". If the photo shows a fallen, hanging, sparking, or exposed live wire/power line, set isDangerous=true and severity="High".
- MBPP: Island (Pulau Pinang) non-electrical roads, potholes, drains, rubbish, fallen trees.
- MBSP: Mainland (Seberang Perai) non-electrical roads, potholes, drains, rubbish, fallen trees.
- PBA Penang: Water pipe leaks or burst water pipes anywhere in Penang.
- JKR: Federal/state highways and main arterial roads.
- If unsure (e.g. missing location for Island vs Mainland), state it honestly in authority_reasoning and set responsible_authority to "MBPP / MBSP".

Keep complaint_bm.body and complaint_en.body formal, concise (strictly under 120 words each), stating the problem, urgency, and a polite request for action within 14 days (14 hari). Do not invent road names; the app appends the GPS/map link automatically.`;

async function callHuggingFace(dataUrl: string, locationContext: string): Promise<string> {
  const promptText = `Analyse this Penang infrastructure photo.
Location context: ${locationContext}

Reply with ONLY one valid JSON object (no markdown, no extra text) using exactly these fields:
{"issue_type": string, "severity": "Low"|"Medium"|"High", "severity_reason": string (one line), "responsible_authority": string, "authority_reasoning": string, "isElectrical": boolean, "isDangerous": boolean, "complaint_bm": {"subject": string, "body": string}, "complaint_en": {"subject": string, "body": string}}`;

  const r = await fetch('https://router.huggingface.co/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.HF_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.HF_MODEL,
      max_tokens: 4000,
      temperature: 0.2,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: promptText },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });
  const data: any = await r.json();
  if (!r.ok) {
    const err: any = new Error(`Hugging Face error ${r.status}: ${JSON.stringify(data).slice(0, 300)}`);
    err.status = r.status;
    throw err;
  }
  return data?.choices?.[0]?.message?.content ?? '';
}

export const config = { maxDuration: 60 };

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' });
  }
  try {
    if (!process.env.HF_TOKEN || !process.env.HF_MODEL) {
      return res.status(500).json({
        error: 'Server is missing HF_TOKEN or HF_MODEL. Add them in Vercel > Settings > Environment Variables.',
      });
    }
    const { imageBase64, mimeType, latitude, longitude, manualAddress } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Please upload or capture a photo before analysing.' });
    }
    const safeMime =
      typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';
    const clean = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const dataUrl = `data:${safeMime};base64,${clean}`;
    const locationContext = inferPenangAreaHint(latitude, longitude, manualAddress);

    let lastErr: unknown;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const raw = await callHuggingFace(dataUrl, locationContext);
        if (!raw.trim()) throw new Error('Empty response from model.');
        return res.status(200).json(parseAndValidateAnalysis(raw));
      } catch (e: any) {
        lastErr = e;
        if (e?.status && [400, 401, 402, 403, 429].includes(e.status)) break;
      }
    }
    throw lastErr;
  } catch (err: any) {
    console.error('[LaporLah] /api/analyze error:', err);
    const status = typeof err?.status === 'number' ? err.status : 500;
    const msg =
      status === 401 || status === 403
        ? 'Hugging Face token problem. Check HF_TOKEN has Inference Providers permission.'
        : status === 402 || status === 429
          ? 'Free usage limit reached. Please try again later.'
          : 'The analysis response was incomplete. Please try again.';
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      error: msg,
      debug: err instanceof Error ? err.message : String(err),
    });
  }
}
