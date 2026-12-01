import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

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

async function callGeminiAnalysis(
  cleanBase64: string,
  mimeType: string,
  locationContext: string,
  model = 'gemini-4-hydrogen',
  thinkingLevel: ThinkingLevel = ThinkingLevel.LOW
) {
  const systemInstruction = `You are LaporLah, a Penang public infrastructure triage assistant.
Route issues using this Penang guide:
- TNB: Any electrical issue (fallen power line, damaged cable, faulty transformer, broken streetlight, power outage, exposed wiring, utility pole) anywhere in Penang. Set isElectrical=true and responsible_authority="TNB". If the photo shows a fallen, hanging, sparking, or exposed live wire/power line, set isDangerous=true and severity="High".
- MBPP: Island (Pulau Pinang) non-electrical roads, potholes, drains, rubbish, fallen trees.
- MBSP: Mainland (Seberang Perai) non-electrical roads, potholes, drains, rubbish, fallen trees.
- PBA Penang: Water pipe leaks or burst water pipes anywhere in Penang.
- JKR: Federal/state highways and main arterial roads.
- If unsure (e.g. missing location for Island vs Mainland), state it honestly in authority_reasoning and set responsible_authority to "MBPP / MBSP".

Keep complaint_bm.body and complaint_en.body formal, concise (strictly under 150 words each), stating the problem, urgency, and a polite request for action within 14 days (14 hari). Do not invent road names; the app appends the GPS/map link automatically.`;

  const promptText = `Analyse this Penang infrastructure photo.
Location context: ${locationContext}
Return JSON with: issue_type, severity (Low/Medium/High), severity_reason (one line), responsible_authority, authority_reasoning, isElectrical (boolean), isDangerous (boolean - true if fallen or exposed live wire/power line), complaint_bm (subject, body under 150 words), complaint_en (subject, body under 150 words).`;

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: cleanBase64,
          },
        },
        { text: promptText },
      ],
    },
    config: {
      systemInstruction,
      maxOutputTokens: 8192,
      thinkingConfig: { thinkingLevel },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          issue_type: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ['Low', 'Medium', 'High'],
          },
          severity_reason: { type: Type.STRING },
          responsible_authority: { type: Type.STRING },
          authority_reasoning: { type: Type.STRING },
          isElectrical: { type: Type.BOOLEAN },
          isDangerous: { type: Type.BOOLEAN },
          complaint_bm: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
            },
            propertyOrdering: ['subject', 'body'],
            required: ['subject', 'body'],
          },
          complaint_en: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
            },
            propertyOrdering: ['subject', 'body'],
            required: ['subject', 'body'],
          },
        },
        propertyOrdering: [
          'issue_type',
          'severity',
          'severity_reason',
          'responsible_authority',
          'authority_reasoning',
          'isElectrical',
          'isDangerous',
          'complaint_bm',
          'complaint_en',
        ],
        required: [
          'issue_type',
          'severity',
          'severity_reason',
          'responsible_authority',
          'authority_reasoning',
          'isElectrical',
          'isDangerous',
          'complaint_bm',
          'complaint_en',
        ],
      },
    },
  });

  return response.text ?? '';
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req, res) => {
    let lastRawText = '';
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
        });
        return;
      }

      const { imageBase64, mimeType, latitude, longitude, manualAddress } = req.body ?? {};

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Please upload or capture a photo before analysing.' });
        return;
      }

      const safeMimeType =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const locationContext = inferPenangAreaHint(latitude, longitude, manualAddress);

      const getErrorStatus = (err: unknown): number => {
        if (
          typeof err === 'object' &&
          err !== null &&
          'status' in err &&
          typeof (err as { status: unknown }).status === 'number'
        ) {
          return (err as { status: number }).status;
        }
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
        if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
        return 500;
      };

      const runWithParseRetry = async (model: string, thinkingLevel: ThinkingLevel) => {
        for (let attempt = 1; attempt <= 2; attempt++) {
          try {
            lastRawText = await callGeminiAnalysis(
              cleanBase64,
              safeMimeType,
              locationContext,
              model,
              thinkingLevel
            );
            if (!lastRawText.trim()) {
              throw new Error('Empty response text from Gemini.');
            }
            return parseAndValidateAnalysis(lastRawText);
          } catch (attemptErr) {
            const errStatus = getErrorStatus(attemptErr);
            // Never retry the same model on quota (429) or auth (400/403) errors
            if (errStatus === 429 || errStatus === 403 || errStatus === 400) {
              throw attemptErr;
            }
            console.warn(
              `[LaporLah] /api/analyze (${model}) parse/transient attempt ${attempt} failed:`,
              attemptErr instanceof Error ? attemptErr.message : attemptErr
            );
            if (attempt === 2) {
              throw attemptErr;
            }
          }
        }
        throw new Error('Analysis failed.');
      };

      try {
        const validated = await runWithParseRetry('gemini-4-hydrogen', ThinkingLevel.LOW);
        res.json(validated);
        return;
      } catch (primaryErr) {
        if (getErrorStatus(primaryErr) === 429) {
          console.warn('[LaporLah] gemini-4-hydrogen hit 429 quota; falling back to gemini-3.1-flash-lite.');
          const fallbackValidated = await runWithParseRetry(
            'gemini-3.1-flash-lite',
            ThinkingLevel.MINIMAL
          );
          res.json(fallbackValidated);
          return;
        }
        throw primaryErr;
      }
    } catch (err: unknown) {
      console.error('[LaporLah] /api/analyze final error:', err);
      const rawMessage =
        err instanceof Error ? err.message : 'Unable to analyse the photo right now.';

      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : rawMessage.includes('429') || rawMessage.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;

      if (status === 403 || (status === 400 && rawMessage.toLowerCase().includes('api key'))) {
        res.status(status).json({
          error: 'API key permission issue. Please verify your Gemini API key in Settings > Secrets.',
          debug: rawMessage,
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error:
            'Daily free-tier Gemini API quota exceeded. Please select a billing-enabled API key in Settings > Secrets, or try again after the quota resets.',
          debug: rawMessage,
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: 'We could not analyse this photo. Please try again.',
        debug: rawMessage,
        rawResponse: lastRawText.slice(0, 1000),
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LaporLah server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
