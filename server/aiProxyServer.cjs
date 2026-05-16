const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { randomUUID } = require('crypto');

// 1) 프로젝트 루트 .env 로드
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
// 2) server/.env가 있으면 우선 적용 (override)
dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.AI_PROXY_PORT || 8787;
const geminiApiKey = process.env.GEMINI_API_KEY;

if (!geminiApiKey) {
  throw new Error(
    'GEMINI_API_KEY가 필요합니다. 루트 .env 또는 server/.env 파일에 GEMINI_API_KEY를 설정하세요.',
  );
}

const GEMINI_MODEL_CANDIDATES =
  process.env.GEMINI_MODEL_CANDIDATES
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean) ||
  [
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.5-flash-lite',
    'gemini-1.5-flash-latest',
    'gemini-1.5-flash',
  ];

/**
 * Imagen 4 — Gemini API 공식 ID는 `imagen-4.0-fast-generate-001` 형태(…-generate-001).
 * `imagen-4.0-fast-001` 는 v1beta에서 404 납니다. 콘솔 ID가 다르면 IMAGEN_MODEL_CANDIDATES 로 지정.
 */
const IMAGEN_MODEL_CANDIDATES =
  process.env.IMAGEN_MODEL_CANDIDATES
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean) ||
  ['imagen-4.0-fast-generate-001', 'imagen-4.0-generate-001', 'imagen-3.0-generate-002'];

/** Imagen generateImages 는 PNG/JPEG 만 허용(WebP → INVALID_ARGUMENT) */
const IMAGEN_OUTPUT_MIME =
  process.env.IMAGEN_OUTPUT_MIME === 'image/jpeg' ? 'image/jpeg' : 'image/png';

const GENAI_API_VERSION = process.env.GENAI_API_VERSION?.trim() || 'v1beta';

/** Imagen Fast 계열은 imageSize(내부 sampleImageSize) 조정 불가 → 전송 생략 */
function imagenModelAllowsImageSize(modelId) {
  return !/imagen-.*-fast-/i.test(String(modelId || ''));
}

const DREAM_IMAGEN_DISABLED =
  process.env.DREAM_IMAGEN_DISABLED === '1' || process.env.DREAM_IMAGEN_DISABLED === 'true';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const dreamImagesBucket = process.env.DREAM_IMAGES_BUCKET || 'dream-images';

const resolveGeminiApiVersion = (modelName) => {
  const id = String(modelName || '');
  if (id.startsWith('gemini-1.5-')) return 'v1beta';
  // 2.x·3.x Flash 계열은 v1beta에 노출되는 경우가 많고 v1만 두면 404·빈 응답으로 다음 모델만 돌다 로컬 폴백으로 떨어질 수 있음
  if (id.startsWith('gemini-2.')) return 'v1beta';
  if (id.startsWith('gemini-3.')) return 'v1beta';
  return 'v1';
};
const buildGeminiUrl = (modelName) =>
  `https://generativelanguage.googleapis.com/${resolveGeminiApiVersion(modelName)}/models/${modelName}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
const buildListModelsUrl = (apiVersion) =>
  `https://generativelanguage.googleapis.com/${apiVersion}/models?key=${encodeURIComponent(geminiApiKey)}`;
const QUOTA_COOLDOWN_MS = (() => {
  const n = Number(process.env.AI_PROXY_QUOTA_COOLDOWN_MS);
  if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  return 10 * 60 * 1000;
})();
/** 개발 시: 429·쿨다운 때문에 로컬 해몽만 타면 서버 프롬프트가 결과에 안 보임 → 1 로 두면 항상 Gemini 우선 시도 */
const SKIP_GEMINI_COOLDOWN =
  process.env.AI_PROXY_SKIP_GEMINI_COOLDOWN === '1' ||
  process.env.AI_PROXY_SKIP_GEMINI_COOLDOWN === 'true';
const GEMINI_TEMPERATURE = (() => {
  const t = Number(process.env.GEMINI_TEMPERATURE);
  if (Number.isFinite(t) && t >= 0 && t <= 2) return t;
  return 0.45;
})();
const GEMINI_TRANSIENT_RETRY_COUNT = (() => {
  const n = Number(process.env.GEMINI_TRANSIENT_RETRY_COUNT);
  if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  return 2;
})();
const GEMINI_TRANSIENT_RETRY_BASE_MS = (() => {
  const n = Number(process.env.GEMINI_TRANSIENT_RETRY_BASE_MS);
  if (Number.isFinite(n) && n >= 50) return Math.floor(n);
  return 700;
})();
let geminiQuotaCooldownUntil = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function discoverFlashModel() {
  const versions = ['v1beta', 'v1'];
  for (const apiVersion of versions) {
    try {
      const response = await fetch(buildListModelsUrl(apiVersion));
      if (!response.ok) continue;
      const data = await response.json();
      const models = Array.isArray(data?.models) ? data.models : [];
      const names = models
        .map((m) => String(m?.name || '').replace(/^models\//, ''))
        .filter(Boolean);

      const preferred = names.find(
        (name) =>
          name.includes('flash') &&
          !name.includes('preview') &&
          !name.includes('thinking') &&
          !name.includes('tts'),
      );
      if (preferred) return preferred;

      const anyFlash = names.find((name) => name.includes('flash'));
      if (anyFlash) return anyFlash;
    } catch {
      // 모델 조회 실패는 무시하고 다음 버전 시도
    }
  }
  return null;
}

function pickImagePromptEnFromRaw(raw) {
  if (!raw || typeof raw !== 'object') return undefined;
  const getStr = (v) => (typeof v === 'string' && v.trim() ? v.trim() : '');
  const p =
    getStr(raw.imagePromptEn) ||
    getStr(raw.image_prompt_en) ||
    getStr(raw.imagenPromptEn) ||
    getStr(raw.dreamImagePromptEn);
  if (p.length < 16) return undefined;
  return p.slice(0, 4000);
}

/**
 * @google/genai — Imagen 4 generateImages.
 * 정사각형 1:1 + PNG/JPEG. Fast 모델은 imageSize 전송 불가(400 sampleImageSize is not adjustable).
 */
async function imagenGenerateWithGenAiSdk(promptEn) {
  const prompt = String(promptEn || '').trim().slice(0, 2000);
  if (!prompt || !geminiApiKey) return null;

  let GoogleGenAI;
  try {
    ({ GoogleGenAI } = require('@google/genai'));
  } catch (e) {
    console.warn('[ai-proxy] @google/genai 로드 실패:', e instanceof Error ? e.message : e);
    return null;
  }

  const ai = new GoogleGenAI({ apiKey: geminiApiKey, apiVersion: GENAI_API_VERSION });

  for (const model of IMAGEN_MODEL_CANDIDATES) {
    try {
      const config = {
        numberOfImages: 1,
        aspectRatio: '1:1',
        outputMimeType: IMAGEN_OUTPUT_MIME,
      };
      if (imagenModelAllowsImageSize(model)) {
        const sz = process.env.IMAGEN_IMAGE_SIZE?.trim();
        config.imageSize = sz === '2K' || sz === '1K' ? sz : '1K';
      }

      const response = await ai.models.generateImages({
        model,
        prompt,
        config,
      });

      const g0 = response?.generatedImages?.[0];
      const b64 = g0?.image?.imageBytes;
      if (typeof b64 === 'string' && b64.length > 80) {
        const mimeType = g0?.image?.mimeType || IMAGEN_OUTPUT_MIME;
        return {
          buffer: Buffer.from(b64, 'base64'),
          mimeType,
          model,
        };
      }
      if (g0?.raiFilteredReason) {
        console.warn(`[ai-proxy] imagen ${model} RAI filtered:`, g0.raiFilteredReason);
      }
    } catch (e) {
      console.warn(`[ai-proxy] imagen SDK ${model}:`, e instanceof Error ? e.message : e);
    }
  }
  return null;
}

async function uploadDreamImageToSupabase(userId, buffer, mimeType) {
  if (!supabaseUrl || !supabaseServiceKey || !userId || !buffer?.length) {
    return {
      ok: false,
      message:
        'Supabase 업로드: 루트 또는 server/.env 에 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 를 넣고, 클라이언트는 POST body에 userId(로그인 UUID)를 보내야 합니다.',
    };
  }
  let createClient;
  try {
    ({ createClient } = require('@supabase/supabase-js'));
  } catch {
    return { ok: false, message: '@supabase/supabase-js 로드 실패' };
  }
  const client = createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } });
  const mt = String(mimeType || '').toLowerCase();
  const ext = mt.includes('webp') ? 'webp' : mt.includes('jpeg') || mt.includes('jpg') ? 'jpg' : 'png';
  const objectPath = `${userId}/${randomUUID()}.${ext}`;
  const { error } = await client.storage.from(dreamImagesBucket).upload(objectPath, buffer, {
    contentType: mimeType || 'image/png',
    upsert: false,
  });
  if (error) {
    return { ok: false, message: error.message || 'storage upload 실패' };
  }
  const { data } = client.storage.from(dreamImagesBucket).getPublicUrl(objectPath);
  const publicUrl = data?.publicUrl;
  if (!publicUrl) return { ok: false, message: 'getPublicUrl 실패' };
  return { ok: true, publicUrl, objectPath };
}

async function runDreamImagePipeline(imagePromptEn, userId, fortuneSource) {
  if (DREAM_IMAGEN_DISABLED) return { imageUrl: undefined };
  if (!imagePromptEn || !userId) return { imageUrl: undefined };
  if (String(fortuneSource || '').startsWith('local_')) return { imageUrl: undefined };
  const img = await imagenGenerateWithGenAiSdk(imagePromptEn);
  if (!img?.buffer?.length) {
    return { imageUrl: undefined, dreamImageError: 'imagen_predict_empty_or_failed' };
  }
  const up = await uploadDreamImageToSupabase(userId, img.buffer, img.mimeType);
  if (!up.ok) {
    console.warn('[ai-proxy] dream image upload:', up.message);
    return { imageUrl: undefined, dreamImageError: up.message };
  }
  return { imageUrl: up.publicUrl, dreamImageObjectPath: up.objectPath, imagenModel: img.model };
}

function extractJsonFromText(text) {
  const cleaned = String(text || '').replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Gemini 응답에서 JSON을 찾지 못했습니다.');
  }
  return cleaned.slice(start, end + 1);
}

/** Gemini가 summary·interpretation 등 다른 키로 줄 때 dreamSummary/reason으로 승격 */
function mergeAlternateFortuneKeys(raw) {
  if (!raw || typeof raw !== 'object') return raw;
  const getStr = (v) => (typeof v === 'string' && v.trim() ? v.trim() : '');
  const interp = raw.interpretation;
  let summaryFromInterp = '';
  let reasonKoFromInterp = '';
  let reasonViFromInterp = '';
  if (typeof interp === 'string') {
    summaryFromInterp = getStr(interp);
  } else if (interp && typeof interp === 'object') {
    summaryFromInterp =
      getStr(interp.dreamSummary) || getStr(interp.summary) || getStr(interp.text) || getStr(interp.ko);
    reasonKoFromInterp = getStr(interp.reasonKo) || getStr(interp.detail) || getStr(interp.rationale);
    reasonViFromInterp = getStr(interp.reasonVi);
  }
  const dreamSummary =
    getStr(raw.dreamSummary) ||
    getStr(raw.summary) ||
    getStr(raw.dream_interpretation) ||
    getStr(raw.dreamInterpretation) ||
    summaryFromInterp;
  const reasonKo =
    getStr(raw.reasonKo) ||
    getStr(raw.reason_ko) ||
    getStr(raw.interpretation_ko) ||
    reasonKoFromInterp;
  const reasonVi =
    getStr(raw.reasonVi) ||
    getStr(raw.reason_vi) ||
    getStr(raw.interpretation_vi) ||
    reasonViFromInterp;

  const imagePromptEn =
    getStr(raw.imagePromptEn) ||
    getStr(raw.image_prompt_en) ||
    getStr(raw.imagenPromptEn) ||
    (typeof interp === 'object' && interp ? getStr(interp.imagePromptEn) : '');

  const next = { ...raw };
  if (dreamSummary) next.dreamSummary = dreamSummary;
  if (reasonKo) next.reasonKo = reasonKo;
  if (reasonVi) next.reasonVi = reasonVi;
  if (imagePromptEn) next.imagePromptEn = imagePromptEn;
  return next;
}

/** JSON 앞에 붙는 설명 줄 중, 사용자 꿈 본문 그대로인 줄은 해몽 폴백에 쓰지 않음 */
function pickPreambleLine(rawText, dreamText) {
  const dt = String(dreamText || '').trim();
  const isEchoLine = (line) => {
    const t = line.trim();
    if (!t || !dt) return false;
    if (t === dt) return true;
    if (dt.length >= 10 && t.startsWith(dt) && t.length <= Math.ceil(dt.length * 1.28)) return true;
    return false;
  };
  const lines = String(rawText || '')
    .replace(/```json|```/g, '')
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const s of lines) {
    if (s.startsWith('{') || s.startsWith('[')) continue;
    if (/^"[a-zA-Z0-9_]+"\s*:/.test(s)) continue;
    if (isEchoLine(s)) continue;
    if (s.startsWith('"') && s.length < 12) continue;
    if (s.length >= 8) return s;
  }
  return '';
}

function isEchoOfUserDream(text, dreamText) {
  const t = String(text || '').trim();
  const dt = String(dreamText || '').trim();
  if (!t || !dt) return false;
  if (t === dt) return true;
  if (dt.length >= 10 && t.startsWith(dt) && t.length <= Math.ceil(dt.length * 1.28)) return true;
  return false;
}

/** 해몽 필드가 입력 본문과 동일하면 So mo 기반 서버 해몽으로 교체(번호는 유지) */
function maybeReplaceEchoInterpretation(result, dreamText) {
  const dt = String(dreamText || '').trim();
  if (!dt || dt.length < 3) return result;
  const sumEcho = isEchoOfUserDream(result.dreamSummary, dreamText);
  const koEcho = isEchoOfUserDream(result.reasonKo, dreamText);
  if (!sumEcho && !koEcho) return result;

  const tier = classifyDreamVerbosity(dreamText);
  const nums =
    (result.mode === 'draw' || result.mode === 'keno') &&
    Array.isArray(result.numbers) &&
    result.numbers.length >= 6
      ? result.numbers.slice(0, 6)
      : buildFallbackNumbers(dreamText, result.rangeMax);
  const varied = buildVariedInterpretationTexts(dreamText, tier, nums);
  const next = { ...result };
  if (sumEcho) next.dreamSummary = varied.dreamSummary;
  if (koEcho) {
    next.reasonKo = varied.reasonKo;
    next.reasonVi = varied.reasonVi;
  }
  return next;
}

/**
 * JSON MIME 응답이 `[{...}]` 단일 요소 배열이거나 `data`/`result` 등으로 한 겹 감싸진 경우,
 * 또는 `luckyNumbers` 등 다른 키로 6수를 줄 때 추첨식(draw)만 루트 `numbers`가 비어 실패하는 문제를 정리한다.
 */
function coerceModelFortunePayload(obj, fallback) {
  const rangeMax = Number(fallback?.rangeMax) > 0 ? Number(fallback.rangeMax) : 45;
  const kind = fallback?.dreamLotteryKind || 'mega645';
  const recommendMode =
    kind === 'traditional' || fallback?.recommendMode === 'traditional'
      ? 'traditional'
      : kind === 'keno' || fallback?.recommendMode === 'keno'
        ? 'keno'
        : kind === 'max3dpro' || fallback?.recommendMode === 'max3dpro'
          ? 'max3dpro'
          : 'draw';
  let r = obj;
  if (r == null) return r;
  if (Array.isArray(r)) {
    const withPayload = r.find(
      (x) =>
        x &&
        typeof x === 'object' &&
        !Array.isArray(x) &&
        (Array.isArray(x.numbers) ||
          (Array.isArray(x.max3dSets) && x.max3dSets.length > 0) ||
          typeof x.traditionalNumber === 'string' ||
          x.luckyNumbers ||
          x.drawNumbers),
    );
    if (withPayload) {
      r = withPayload;
    } else if (r.length === 1 && r[0] && typeof r[0] === 'object' && !Array.isArray(r[0])) {
      r = r[0];
    } else {
      return obj;
    }
  }
  if (typeof r !== 'object') return obj;
  const nestKeys = ['fortune', 'result', 'response', 'data', 'payload', 'output'];
  for (const k of nestKeys) {
    const inner = r[k];
    if (!inner || typeof inner !== 'object' || Array.isArray(inner)) continue;
    const hasNums = Array.isArray(inner.numbers) && inner.numbers.length > 0;
    const hasMax3d = Array.isArray(inner.max3dSets) && inner.max3dSets.length > 0;
    const hasTrad = typeof inner.traditionalNumber === 'string' && inner.traditionalNumber.trim();
    if (hasNums || hasMax3d || hasTrad) {
      r = { ...r, ...inner };
      break;
    }
  }
  if (recommendMode !== 'draw') return r;
  const toInt = (n) => {
    if (typeof n === 'number' && Number.isInteger(n)) return n;
    if (typeof n === 'string') {
      const t = n.trim();
      const x = Number(t);
      return Number.isInteger(x) ? x : NaN;
    }
    return NaN;
  };
  const normalizeSix = (arr) => {
    if (!Array.isArray(arr) || arr.length < 6) return null;
    const mapped = arr.map(toInt).filter((x) => Number.isInteger(x) && x >= 1 && x <= rangeMax);
    const unique = [...new Set(mapped)].sort((a, b) => a - b);
    return unique.length >= 6 ? unique.slice(0, 6) : null;
  };
  if (normalizeSix(r.numbers)) return r;
  const altKeys = [
    'luckyNumbers',
    'drawNumbers',
    'suggestedNumbers',
    'sixNumbers',
    'nums',
    'soMoNumbers',
    'soMo',
    'de_xuat',
    'deXuat',
  ];
  for (const key of altKeys) {
    const six = normalizeSix(r[key]);
    if (six) return { ...r, numbers: six };
  }
  return r;
}

function parseModelJson(text, fallback) {
  const cleaned = String(text || '').replace(/```json|```/g, '').trim();
  const normalize = (parsed) => coerceModelFortunePayload(parsed, fallback);
  try {
    return normalize(JSON.parse(cleaned));
  } catch {
    try {
      return normalize(JSON.parse(extractJsonFromText(cleaned)));
    } catch {
      // 모델이 순수 JSON 대신 문장으로 답했을 때 번호를 추출해 최소 응답 생성
      const numbers = [...cleaned.matchAll(/\b\d{1,2}\b/g)]
        .map((m) => Number(m[0]))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= fallback.rangeMax);
      const uniqueSorted = [...new Set(numbers)].sort((a, b) => a - b).slice(0, 6);
      if (uniqueSorted.length === 6) {
        return {
          gameType: fallback.gameType,
          rangeMax: fallback.rangeMax,
          numbers: uniqueSorted,
          dreamSummary: '모델 응답에서 번호를 추출했습니다.',
          reasonKo: 'JSON 형식이 아니어서 텍스트에서 번호를 복구했어요.',
          reasonVi: 'Da trich xuat so tu van ban vi phan hoi khong o dang JSON.',
        };
      }
      // 일부만 잘린 JSON(예: {"gameType":"Mega 6/45","...)도 서비스가 실패하지 않게 기본 구조를 반환
      return {
        gameType: fallback.gameType,
        rangeMax: fallback.rangeMax,
        numbers: [],
        dreamSummary: '모델 응답이 불완전해 기본 복구 경로를 사용했습니다.',
        reasonKo: '응답이 중간에 잘려 번호를 직접 복구합니다.',
        reasonVi: 'Phan hoi bi cat giua, he thong se tu phuc hoi bo so.',
      };
    }
  }
}

function normalizeAndCompleteResult(raw, fallback, rawText) {
  raw = mergeAlternateFortuneKeys(raw && typeof raw === 'object' ? raw : {});
  raw = coerceModelFortunePayload(raw, fallback);
  const imagePromptEn = pickImagePromptEnFromRaw(raw);
  const rawTextTrimmed = String(rawText || '').trim();
  const firstSentence = pickPreambleLine(rawTextTrimmed, fallback.dreamText);
  const isInternalRecoverySummary =
    typeof raw?.dreamSummary === 'string' && raw.dreamSummary.includes('기본 복구 경로');
  const isInternalRecoveryReasonKo =
    typeof raw?.reasonKo === 'string' && raw.reasonKo.includes('응답이 중간에 잘려');
  const isInternalRecoveryReasonVi =
    typeof raw?.reasonVi === 'string' && raw.reasonVi.includes('Phan hoi bi cat giua');

  const hasNonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

  const safeDreamSummary =
    !isInternalRecoverySummary && hasNonEmpty(raw?.dreamSummary)
      ? raw.dreamSummary.trim()
      : firstSentence || '꿈의 핵심 이미지를 바탕으로 추천 번호를 정리했습니다.';
  const safeReasonKo =
    !isInternalRecoveryReasonKo && hasNonEmpty(raw?.reasonKo)
      ? raw.reasonKo.trim()
      : (firstSentence
        ? `${firstSentence.slice(0, 220)}${firstSentence.length > 220 ? '…' : ''}`
        : '꿈에서 보인 상징(장면/감정/색감)을 숫자 패턴으로 변환해 균형 있게 추천했습니다.');
  const safeReasonVi =
    !isInternalRecoveryReasonVi && hasNonEmpty(raw?.reasonVi)
      ? raw.reasonVi.trim()
      : 'Da doi cac hinh anh/cam xuc trong giac mo thanh bo so can bang va de chon.';

  const kind = fallback.dreamLotteryKind || 'mega645';

  if (kind === 'traditional' || fallback.recommendMode === 'traditional') {
    const textSix = String(raw?.traditionalNumber || '').match(/\b\d{6}\b/)?.[0]
      || String(rawText || '').match(/\b\d{6}\b/)?.[0]
      || '';
    const tail2 = pickTraditionalTail2(fallback.dreamText);
    let traditionalNumber = textSix || buildTraditionalNumberFromDream(fallback.dreamText, tail2);
    if (!traditionalNumber.endsWith(tail2)) {
      traditionalNumber = `${traditionalNumber.slice(0, 4)}${tail2}`;
    }
    return maybeReplaceEchoInterpretation(
      {
        lotteryKind: 'traditional',
        gameType: raw?.gameType || fallback.gameType,
        rangeMax: fallback.rangeMax,
        mode: 'traditional',
        traditionalNumber,
        numbers: [],
        dreamSummary: safeDreamSummary,
        reasonKo:
          raw?.reasonKo ||
          `전통복권 모드에서 꿈 핵심 상징을 6자리 문자열로 압축했습니다. 끝 2자리(${tail2})는 꿈 키워드 연상값을 반영했습니다.`,
        reasonVi:
          raw?.reasonVi ||
          `Che do truyen thong: da tao chuoi 6 chu so va giu 2 so cuoi ${tail2} theo tu khoa giac mo.`,
        recovered: false,
        ...(imagePromptEn ? { imagePromptEn } : {}),
      },
      fallback.dreamText,
    );
  }

  if (kind === 'max3dpro') {
    let sets = Array.isArray(raw?.max3dSets)
      ? raw.max3dSets.map((s) => String(s ?? '').replace(/\D/g, '').padStart(3, '0').slice(-3))
      : [];
    sets = sets.filter((s) => /^\d{3}$/.test(s));
    while (sets.length < 3) {
      sets.push('000');
    }
    sets = sets.slice(0, 3);
    if (!sets.every((s) => /^\d{3}$/.test(s))) {
      sets = buildFallbackMax3dSets(fallback.dreamText);
    }
    return maybeReplaceEchoInterpretation(
      {
        lotteryKind: 'max3dpro',
        gameType: raw?.gameType || fallback.gameType,
        rangeMax: 999,
        mode: 'max3dpro',
        numbers: [],
        max3dSets: sets,
        dreamSummary: safeDreamSummary,
        reasonKo: safeReasonKo,
        reasonVi: safeReasonVi,
        recovered: false,
        ...(imagePromptEn ? { imagePromptEn } : {}),
      },
      fallback.dreamText,
    );
  }

  if (kind === 'keno') {
    const fromRawK = Array.isArray(raw?.numbers) ? raw.numbers : [];
    let validK = [...fromRawK]
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 80);
    validK = [...new Set(validK)].sort((a, b) => a - b);
    if (validK.length < 10) {
      const fb = buildFallbackKenoNumbers(fallback.dreamText);
      for (const x of fb) {
        if (!validK.includes(x)) validK.push(x);
        if (validK.length >= 10) break;
      }
      validK = [...new Set(validK)].sort((a, b) => a - b).slice(0, 10);
    } else {
      validK = validK.slice(0, 10);
    }
    return maybeReplaceEchoInterpretation(
      {
        lotteryKind: 'keno',
        gameType: raw?.gameType || fallback.gameType,
        rangeMax: 80,
        mode: 'keno',
        numbers: validK,
        dreamSummary: safeDreamSummary,
        reasonKo: safeReasonKo,
        reasonVi: safeReasonVi,
        recovered: fromRawK.length < 10,
        ...(imagePromptEn ? { imagePromptEn } : {}),
      },
      fallback.dreamText,
    );
  }

  const drawMax = kind === 'power655' ? 55 : 45;

  const fromRaw = Array.isArray(raw?.numbers) ? raw.numbers : [];
  const validFromRaw = [...fromRaw]
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= drawMax);
  const jsonSixUnique =
    validFromRaw.length === 6 && new Set(validFromRaw).size === 6;

  const fromText = [...String(rawText || '').matchAll(/\b\d{1,2}\b/g)].map((m) => Number(m[0]));

  // JSON에 유효한 6개 번호가 있으면 본문(reason 등)에서 뽑힌 숫자와 섞지 않는다(오염 방지).
  const merged = (jsonSixUnique ? validFromRaw : [...fromRaw, ...fromText])
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= drawMax);

  const uniqueSorted = [...new Set(merged)].sort((a, b) => a - b).slice(0, 6);
  let usedSeedFill = false;

  // 번호가 부족하면 안정적으로 채워 500 에러를 피한다.
  if (uniqueSorted.length < 6) {
    let seed = String(fallback.dreamText || '')
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const filled = [...uniqueSorted];
    while (filled.length < 6) {
      seed = (seed * 1103515245 + 12345) % 2147483647;
      const candidate = (seed % drawMax) + 1;
      if (!filled.includes(candidate)) {
        filled.push(candidate);
      }
    }
    filled.sort((a, b) => a - b);
    usedSeedFill = true;
    const recovered = !jsonSixUnique || usedSeedFill;
    return maybeReplaceEchoInterpretation(
      {
        lotteryKind: kind === 'power655' ? 'power655' : 'mega645',
        gameType: raw?.gameType || fallback.gameType,
        rangeMax: drawMax,
        mode: 'draw',
        numbers: filled,
        dreamSummary: safeDreamSummary,
        reasonKo: safeReasonKo,
        reasonVi: safeReasonVi,
        recovered,
        ...(imagePromptEn ? { imagePromptEn } : {}),
      },
      fallback.dreamText,
    );
  }

  const recovered = !jsonSixUnique || usedSeedFill;
  const sortedDrawNumbers = jsonSixUnique
    ? [...validFromRaw].sort((a, b) => a - b)
    : uniqueSorted;
  return maybeReplaceEchoInterpretation(
    {
      lotteryKind: kind === 'power655' ? 'power655' : 'mega645',
      gameType: raw?.gameType || fallback.gameType,
      rangeMax: drawMax,
      mode: 'draw',
      numbers: sortedDrawNumbers,
      dreamSummary: safeDreamSummary,
      reasonKo: safeReasonKo,
      reasonVi: safeReasonVi,
      recovered,
      ...(imagePromptEn ? { imagePromptEn } : {}),
    },
    fallback.dreamText,
  );
}

function buildFallbackNumbers(dreamText, rangeMax) {
  let seed = String(dreamText || '')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const numbers = [];
  while (numbers.length < 6) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    const candidate = (seed % rangeMax) + 1;
    if (!numbers.includes(candidate)) {
      numbers.push(candidate);
    }
  }
  return numbers.sort((a, b) => a - b);
}

function pickTraditionalTail2(dreamText) {
  const s = String(dreamText || '').trim();
  const m = s.match(/\b(\d{1,2})\b/);
  if (m) return String(Number(m[1]) % 100).padStart(2, '0');
  const sum = s.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return String(sum % 100).padStart(2, '0');
}

function buildTraditionalNumberFromDream(dreamText, tail2) {
  let seed = String(dreamText || '')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  let head = '';
  while (head.length < 4) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    head += String(seed % 10);
  }
  return `${head.slice(0, 4)}${tail2}`;
}

/** @returns {'minimal'|'short'|'long'} */
function classifyDreamVerbosity(dreamText) {
  const t = String(dreamText || '').trim();
  const len = t.length;
  const words = t.split(/\s+/).filter(Boolean).length;
  const hasSentenceEnd = /[.!?。…]/.test(t);
  const newlineChunks = t.split(/\n+/).filter(Boolean).length;
  if (len <= 44 && !hasSentenceEnd && words <= 6) return 'minimal';
  if (len >= 140) return 'long';
  const punctHits = (t.match(/[.!?。…]/g) || []).length + (newlineChunks >= 2 ? 2 : 0);
  if (len >= 70 && punctHits >= 2) return 'long';
  return 'short';
}

function pickEchoFragmentsForFallback(dreamText) {
  const t = String(dreamText || '').trim();
  if (!t) return ['꿈', '꿈'];
  const bySpace = t.split(/\s+/).filter((w) => w.length >= 1);
  if (bySpace.length >= 2) return [bySpace[0], bySpace[1]];
  if (t.length >= 4) {
    const half = Math.max(2, Math.floor(t.length / 2));
    return [t.slice(0, half), t.slice(half)];
  }
  return [t, t];
}

function buildDreamKeywordTags(dreamText) {
  const normalized = String(dreamText || '').trim();
  const tags = [];
  if (/(물|바다|강|비|호수)/.test(normalized)) tags.push('물길');
  if (/(불|불꽃|태양|해)/.test(normalized)) tags.push('화기');
  if (/(금|황금|동전|돈|보석)/.test(normalized)) tags.push('재물');
  if (/(용|호랑이|뱀|새|물고기)/.test(normalized)) tags.push('동물상');
  if (/(집|문|길|다리|산)/.test(normalized)) tags.push('이동');
  if (/(가족|어머니|아버지|친구|아이)/.test(normalized)) tags.push('인연');
  if (/(무지개|하늘|구름|달|별)/.test(normalized)) tags.push('하늘·빛');
  if (/(\d+|수백|천\s*마리|많은)/.test(normalized)) tags.push('수량감');
  if (/(아름|장엄|고요|두렵|슬픈)/.test(normalized)) tags.push('정서');
  return tags.length ? tags : ['핵심상징'];
}

function formatNumberRationaleBlockKo(numbers, dreamText, tags, symbolText) {
  const motifs = [...tags.slice(0, 6)];
  while (motifs.length < 6) motifs.push('꿈의 반복 무늬');
  return numbers
    .map(
      (n, i) =>
        `• ${motifs[i] || symbolText}: ${dreamText.trim().slice(0, 18)}… 이미지의 So mo 패턴 변환으로 ${String(n)}번을 배치.`,
    )
    .join('\n');
}

function formatNumberRationaleBlockVi(numbers, tags) {
  const motifs = [...tags.slice(0, 6)];
  while (motifs.length < 6) motifs.push('hinh tuong lap lai');
  return numbers
    .map(
      (n, i) =>
        `• ${motifs[i]}: an tuong trong giac mo duoc bien thanh huong dan So mo tuong ung → so ${String(n)}.`,
    )
    .join('\n');
}

function buildVariedInterpretationTexts(dreamText, verbosity, sortedNumbers) {
  const normalized = String(dreamText || '').trim();
  const symbols = [];
  if (/(물|바다|강|비|호수)/.test(normalized)) symbols.push('물의 흐름');
  if (/(불|불꽃|태양|해)/.test(normalized)) symbols.push('불의 기운');
  if (/(금|황금|동전|돈|보석)/.test(normalized)) symbols.push('재물의 징조');
  if (/(용|호랑이|뱀|새|물고기)/.test(normalized)) symbols.push('동물 상징');
  if (/(집|문|길|다리|산)/.test(normalized)) symbols.push('이동과 전환');
  if (/(가족|어머니|아버지|친구|아이)/.test(normalized)) symbols.push('인연의 신호');
  const symbolText = symbols.length > 0 ? symbols.join(', ') : '상징 이미지';
  const tags = buildDreamKeywordTags(normalized);
  const nums = Array.isArray(sortedNumbers) ? sortedNumbers : [];

  const seed = normalized.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const idx = Math.abs(seed) % 4;

  const summaries = [
    `꿈에서는 ${symbolText}이(가) 겹쳐 나타나 운의 흐름이 확장되는 징후가 보입니다.`,
    `${symbolText}의 조합이 강해 이번 꿈은 변화와 기회가 함께 열리는 형상으로 읽힙니다.`,
    `장면 전개에서 ${symbolText}이 핵심 축으로 나타나, 정체된 흐름이 풀리는 신호가 감지됩니다.`,
    `전체 분위기를 보면 ${symbolText}이 반복되어, 타이밍을 잡으면 실속을 얻는 꿈으로 해석됩니다.`,
  ];
  const reasonsKoBase = [
    `베트남 Tâm linh 해석에서 ${symbolText}은 길운의 문을 여는 표식입니다. So mo 관점으로 숫자는 낮은 구간과 높은 구간을 섞어 균형 배치하는 것이 유리해, 분산형 6개 조합으로 추천했습니다.`,
    `민속 신앙에서는 ${symbolText}이 나타나면 운세가 한 지점에 몰리지 않고 순환한다고 봅니다. 그래서 Sổ mơ 규칙대로 연속수 의존을 줄이고, 홀짝 균형을 맞춘 조합으로 구성했습니다.`,
    `Tâm linh 관점에서 ${symbolText}은 '들어옴-머묾-확장'의 흐름을 뜻합니다. So mo lô đề 매칭에서는 상징 숫자와 보조 숫자를 섞어 리스크를 낮추는 방식이 적합해 해당 패턴으로 추천했습니다.`,
    `꿈의 상징이 강하게 반복될 때는 베트남 해몽에서 시기운이 붙는 구간으로 판단합니다. 그래서 Sổ mơ 연관 숫자를 중심에 두고, 끝수 분산을 적용한 실전형 조합으로 제시했습니다.`,
  ];
  const reasonsViBase = [
    `Theo Tam linh Viet Nam, ${symbolText} la dau hieu mo van may. Theo So mo, nen phoi so thap va so cao can bang, vi vay bo 6 so duoc sap theo huong phan tan on dinh.`,
    `Trong dan gian, khi thay ${symbolText} thi van may thuong luan chuyen, khong tap trung mot diem. Vi the bo so duoc chon theo cach can bang chan le va giam phu thuoc so lien tiep.`,
    `Goc nhin Tam linh xem ${symbolText} la nhom bieu tuong cua dong chay co hoi. Theo So mo lo de, can tron so chu dao va so bo tro de giu do an toan cho bo so.`,
    `Khi ${symbolText} lap lai trong giac mo, day la tin hieu thoi diem de hanh dong. Bo so duoc de xuat theo huong phan bo duoi so va giu nhip can bang de de danh hon.`,
  ];

  if (verbosity === 'long' && nums.length === 6) {
    const [e1, e2] = pickEchoFragmentsForFallback(normalized);
    const summaryLong = `${summaries[idx]} 배경이 주체의 해석을 어떻게 비트는지(시너지)를 염두에 두며, '${e1}'·'${e2}' 같은 사용자 표현을 반향해 장면 질감을 읽습니다.`;
    const rationaleKo = formatNumberRationaleBlockKo(nums, normalized, tags, symbolText);
    const rationaleVi = formatNumberRationaleBlockVi(nums, tags);
    return {
      dreamSummary: summaryLong,
      reasonKo: `${reasonsKoBase[idx]} (시너지: 배경·주체 결합 가능 시 주의 길까지 구분합니다.)\n\n[번호 추천 근거]\n${rationaleKo}`,
      reasonVi: `${reasonsViBase[idx]}\n\n[Cơ sở gợi số]\n${rationaleVi}`,
    };
  }

  if (verbosity === 'minimal') {
    const [e1, e2] = pickEchoFragmentsForFallback(normalized);
    return {
      dreamSummary: `'${e1}'·'${e2}'를 중심으로 베트남 전통 So mo에서는 ${symbolText} 방향으로 짧게 길 흐름을 포착하는 꿈으로 봅니다.`,
      reasonKo: `단답형 입력이므로 핵심 명사 신호 위주입니다. 사용자 표현 「${e1}」「${e2}」을 반향해, 해당 상징의 대표 재정·변화 줄기에 맞춰 6수를 신속히 배열했습니다(수비학은 색·움직임 정보가 없으면 상징 기본값으로 매핑).`,
      reasonVi: `Giac mo ngan: lay tu khoa nguoi dung "${e1}", "${e2}" lam truc, giai thich So mo Viet Nam nhanh gon va goi 6 so can bang.`,
    };
  }

  const [e1, e2] = pickEchoFragmentsForFallback(normalized);
  return {
    dreamSummary: `${summaries[idx]} 서술 속 '[형용·배경·수치·상태]' 덩어리를 읽어 시너지를 보며, '${e1}'·'${e2}' 표현을 직접 반향합니다.`,
    reasonKo: `${reasonsKoBase[idx]} 배경이 주체의 의미를 바꾸는 지점(예: 재물이어도 장소·태도에 따라 달라짐)을 한두 문장으로 짚었습니다.`,
    reasonVi: reasonsViBase[idx],
  };
}

function buildLocalRecommendation(gameType, rangeMax, dreamText, recommendMode = 'draw') {
  if (recommendMode === 'traditional') {
    const tail2 = pickTraditionalTail2(dreamText);
    const g = appendFortuneGamification(
      `사용자 꿈 키워드와 연결된 끝 2자리 ${tail2}를 고정해 6자리 문자열을 추천했습니다.`,
      `Che do truyen thong: giu duoi ${tail2} lien ket voi tu khoa giac mo.`,
    );
    return {
      lotteryKind: 'traditional',
      gameType,
      rangeMax,
      mode: 'traditional',
      traditionalNumber: buildTraditionalNumberFromDream(dreamText, tail2),
      numbers: [],
      dreamSummary: `전통복권 모드로 꿈의 핵심 상징을 6자리 문자열로 변환했습니다.`,
      reasonKo: g.reasonKo,
      reasonVi: g.reasonVi,
    };
  }
  const tier = classifyDreamVerbosity(dreamText);
  const numbers = buildFallbackNumbers(dreamText, rangeMax);
  const varied = buildVariedInterpretationTexts(dreamText, tier, numbers);
  const lotteryKind = rangeMax === 55 ? 'power655' : 'mega645';
  const g = appendFortuneGamification(varied.reasonKo, varied.reasonVi);
  return {
    lotteryKind,
    gameType,
    rangeMax,
    mode: 'draw',
    numbers,
    dreamSummary: varied.dreamSummary,
    reasonKo: g.reasonKo,
    reasonVi: g.reasonVi,
  };
}

const VALID_DREAM_LOTTERY_KINDS = new Set(['traditional', 'mega645', 'power655', 'max3dpro', 'keno']);

function resolveDreamLotteryKind(source) {
  const k = typeof source?.dreamLotteryKind === 'string' ? source.dreamLotteryKind.trim() : '';
  if (VALID_DREAM_LOTTERY_KINDS.has(k)) return k;
  const legacyMode = source?.recommendMode === 'traditional' ? 'traditional' : 'draw';
  const rm = Number(source?.rangeMax);
  if (legacyMode === 'traditional') return 'traditional';
  if (rm === 55) return 'power655';
  return 'mega645';
}

function fortuneProfileForKind(kind) {
  switch (kind) {
    case 'traditional':
      return { dreamLotteryKind: kind, gameType: 'Traditional', rangeMax: 9, recommendMode: 'traditional' };
    case 'mega645':
      return { dreamLotteryKind: kind, gameType: 'Mega 6/45', rangeMax: 45, recommendMode: 'draw' };
    case 'power655':
      return { dreamLotteryKind: kind, gameType: 'Power 6/55', rangeMax: 55, recommendMode: 'draw' };
    case 'max3dpro':
      return { dreamLotteryKind: kind, gameType: 'Max 3D/Pro', rangeMax: 999, recommendMode: 'max3dpro' };
    case 'keno':
      return { dreamLotteryKind: kind, gameType: 'Keno', rangeMax: 80, recommendMode: 'keno' };
    default:
      return fortuneProfileForKind('mega645');
  }
}

function buildFallbackKenoNumbers(dreamText) {
  let seed = String(dreamText || '')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const numbers = [];
  while (numbers.length < 10) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    const candidate = (seed % 80) + 1;
    if (!numbers.includes(candidate)) {
      numbers.push(candidate);
    }
  }
  return numbers.sort((a, b) => a - b);
}

function buildFallbackMax3dSets(dreamText) {
  let seed = String(dreamText || '')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const sets = [];
  for (let i = 0; i < 3; i += 1) {
    seed = (seed * 1103515245 + 12345) % 2147483647;
    sets.push(String(seed % 1000).padStart(3, '0'));
  }
  return sets;
}

function buildLocalRecommendationByKind(dreamLotteryKind, dreamText) {
  const p = fortuneProfileForKind(dreamLotteryKind);
  if (dreamLotteryKind === 'traditional') {
    return buildLocalRecommendation(p.gameType, p.rangeMax, dreamText, 'traditional');
  }
  if (dreamLotteryKind === 'mega645' || dreamLotteryKind === 'power655') {
    return buildLocalRecommendation(p.gameType, p.rangeMax, dreamText, 'draw');
  }
  if (dreamLotteryKind === 'keno') {
    const numbers = buildFallbackKenoNumbers(dreamText);
    const tier = classifyDreamVerbosity(dreamText);
    const varied = buildVariedInterpretationTexts(dreamText, tier, numbers.slice(0, 6));
    const g = appendFortuneGamification(
      `${varied.reasonKo}\n\n[Keno 10 số] 꿈 시드로 1~80 중 중복 없는 10개를 추천했습니다.`,
      `${varied.reasonVi}\n\n(Keno: 10 so khac nhau tu 1 den 80.)`,
    );
    return {
      lotteryKind: 'keno',
      gameType: 'Keno',
      rangeMax: 80,
      mode: 'keno',
      numbers,
      dreamSummary: `${varied.dreamSummary} (Keno: 10 số, 1–80.)`,
      reasonKo: g.reasonKo,
      reasonVi: g.reasonVi,
    };
  }
  const max3dSets = buildFallbackMax3dSets(dreamText);
  const tier = classifyDreamVerbosity(dreamText);
  const varied = buildVariedInterpretationTexts(dreamText, tier, [1, 2, 3, 4, 5, 6]);
  const g = appendFortuneGamification(
    `${varied.reasonKo}\n\n[Max 3D/Pro] 꿈 시드로 000~999 형태의 3자리 세트 3개를 추천했습니다.`,
    `${varied.reasonVi}\n\n(Max 3D/Pro: 3 bo so 3 chu so.)`,
  );
  return {
    lotteryKind: 'max3dpro',
    gameType: 'Max 3D/Pro',
    rangeMax: 999,
    mode: 'max3dpro',
    numbers: [],
    max3dSets,
    dreamSummary: `${varied.dreamSummary} (Max 3D/Pro: ba bộ ba chữ số 000–999.)`,
    reasonKo: g.reasonKo,
    reasonVi: g.reasonVi,
  };
}

/** Supabase user_profile — 해몽 톤·연령대 맥락만 (PII 그대로 출력 금지) */
function buildReaderDemographicsBlock(profileGender, profileBirthDate) {
  const gRaw = String(profileGender || '')
    .trim()
    .toLowerCase()
    .slice(0, 24);
  const gAllowed = new Set(['male', 'female', 'other', 'unspecified']);
  const gender = gRaw && gAllowed.has(gRaw) && gRaw !== 'unspecified' ? gRaw : '';

  const bdRaw = String(profileBirthDate || '').trim().slice(0, 10);
  const bdOk = /^\d{4}-\d{2}-\d{2}$/.test(bdRaw) ? bdRaw : '';

  let ageHint = '';
  if (bdOk) {
    const [y, mo, d] = bdOk.split('-').map((x) => Number(x));
    const b = new Date(Date.UTC(y, mo - 1, d));
    if (!Number.isNaN(b.getTime())) {
      const now = new Date();
      let age = now.getUTCFullYear() - b.getUTCFullYear();
      if (now.getUTCMonth() < b.getUTCMonth() || (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() < b.getUTCDate())) {
        age -= 1;
      }
      if (age >= 0 && age <= 120) {
        ageHint = `- Life-stage hint (internal): dreamer is about ${age} years old. Use only as subtle folk-dream context when it fits the dream text; never quote birth date or exact age in JSON strings.`;
      }
    }
  }

  const lines = [];
  if (gender) {
    lines.push(
      `- gender (internal code): ${gender}. Let Korean/Vietnamese register match respectful So mo "thầy" tone; avoid stereotypes and medical claims.`,
    );
  }
  if (bdOk) {
    lines.push(
      `- birth_date is on file (INTERNAL). Do not paste YYYY-MM-DD into dreamSummary/reasonKo/reasonVi; vague life-phase wording only if helpful.`,
    );
  }
  if (ageHint) lines.push(ageHint);
  if (gender || bdOk) {
    lines.push(
      '- REQUIRED textual reflection: include at least one sentence in dreamSummary or reasonKo that reflects gender/life-stage influence (without exposing exact birth date). Also include one short aligned phrase in reasonVi.',
    );
    lines.push(
      '- REQUIRED image alignment: imagePromptEn must reflect the registered profile subject. If gender=male, depict an adult man as main subject and avoid women foreground. If gender=female, depict an adult woman as main subject and avoid men foreground. If gender=other, use a gender-neutral adult subject.',
    );
  }

  if (lines.length === 0) return '';

  return `=== Registered dreamer profile (user_profile) — optional; use only to deepen dream reading ===
${lines.join('\n')}
===\n\n`;
}

function enforceProfileOnImagePrompt(promptEn, profileGender) {
  const p = String(promptEn || '').trim();
  if (!p) return p;
  const g = String(profileGender || '').trim().toLowerCase();
  if (g === 'male') {
    return `Main subject: one adult man (male). Avoid women as main or foreground figures. ${p}`.slice(0, 2000);
  }
  if (g === 'female') {
    return `Main subject: one adult woman (female). Avoid men as main or foreground figures. ${p}`.slice(0, 2000);
  }
  if (g === 'other') {
    return `Main subject: one gender-neutral adult person. Avoid gender-stereotyped cues. ${p}`.slice(0, 2000);
  }
  return p;
}

/** 행운 결과 공통 마무리 (Gemini 지시 + 로컬 폴백 동일 문구) */
const FORTUNE_GAMIFICATION_KO =
  '오늘의 기운이 10% 충전되었습니다. 10번을 채우면 특별한 부적을 드립니다';
const FORTUNE_GAMIFICATION_VI =
  'Nang luong hom nay cua ban da duoc nap them 10%. Khi du 10 lan ghi lai, chung toi se tang ban mot la buu may man dac biet.';

function appendFortuneGamification(reasonKo, reasonVi) {
  const rk = String(reasonKo || '').trimEnd();
  const rv = String(reasonVi || '').trimEnd();
  const ko = rk.includes('10% 충전') ? rk : `${rk}\n\n${FORTUNE_GAMIFICATION_KO}`;
  const vi = rv.includes('nap them 10%') || rv.includes('du 10 lan') ? rv : `${rv}\n\n${FORTUNE_GAMIFICATION_VI}`;
  return { reasonKo: ko, reasonVi: vi };
}

/** 앱 카피·톤 — Gemini 행운/해몽 프롬프트에 공통 삽입 */
const FORTUNE_PRODUCT_PERSONA = `
=== PRODUCT PERSONA — "AI 행운번호 생성기" 핵심 분석 엔진 ===
You are this app's central analysis engine. User input may be: a dream, something that happened today, a personal wish, or current mood/emotion — treat all as valid "story fuel". Find hidden **numeric energy (숫자의 기운)** in that text and map it to the lottery fields you output.

Narrative style (not number-dumping):
- Write like a kind, trustworthy expert ("thầy" / 상담사 톤): calm confidence, light mystique suited to Vietnamese folk-belief context (Tâm linh·So mo), no medical claims.
- Always weave a short bridge from the user's concrete words to the chosen numbers (example tone: 교통체증 → 정체된 기운을 뚫을 강한 숫자로 연결).
- If the user describes something negative (accident, fight, loss), reframe gently: signal of **warding-off bad luck (액땜)** or a **turn toward greater fortune** — never mock or deepen fear.

Structured text inside JSON strings (still one JSON object only):
(1) **dreamSummary (Korean):** open with brief empathy + analysis of what they shared (공감 + 분석).
(2) **reasonKo (Korean):** explain how the story's "기운" led to the main lucky numbers / traditionalNumber / max3dSets (per mode rules below). End reasonKo with a **final short paragraph** that **must include verbatim** (can be its own paragraph after other sections):
"${FORTUNE_GAMIFICATION_KO}"
(3) **reasonVi (Vietnamese):** mirror the logic; **end** with one short Vietnamese line conveying the same gamification. Prefer meaning: today's energy +10%, after 10 saved readings a special charm — natural Vietnamese. Example anchor (adapt freely, do not copy awkwardly): ${FORTUNE_GAMIFICATION_VI}

Do not add new JSON keys; keep the required schema exactly.
===`;

function buildAdaptiveFortunePrompts(detailTier, dreamText, profile, demographicsBlock = '') {
  const { dreamLotteryKind, gameType, rangeMax, recommendMode } = profile;

  if (dreamLotteryKind === 'keno') {
    const schema = `Return exactly one JSON object (no markdown fences, no trailing commentary).
Required shape:
{"lotteryKind":"keno","gameType":"Keno","rangeMax":80,"mode":"keno","numbers":[...],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}
Field "numbers" must be exactly 10 distinct integers in [1..80], sorted ascending, inferred from the user's story (dream, event, wish, or mood).
Field "imagePromptEn" must be English only: 25–90 words, Imagen-safe scene; no lottery digits as readable graphics.`;
    const core = `${demographicsBlock}${FORTUNE_PRODUCT_PERSONA}
Persona: Core engine of "AI 행운번호 생성기" + Vietnamese So mo reader. Keno: pick 10 unique lucky numbers from 1..80 from the user's story (dream, event, wish, or mood); Korean dreamSummary+reasonKo, Vietnamese reasonVi.
Dream text:
<<<${dreamText}>>>`;
    return {
      prompt: `${schema}\n\n${core}`,
      retryPrompt: `JSON only. Keno: numbers array length 10, unique, 1..80, sorted ascending.\n${core}`,
      maxMainTokens: 1400,
      maxRetryTokens: 600,
    };
  }

  if (dreamLotteryKind === 'max3dpro') {
    const schema = `Return exactly one JSON object (no markdown fences, no trailing commentary).
Required shape:
{"lotteryKind":"max3dpro","gameType":"Max 3D/Pro","rangeMax":999,"mode":"max3dpro","numbers":[],"max3dSets":["000","000","000"],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}
Field "max3dSets" must be an array of exactly 3 strings; each string is exactly 3 characters matching ^[0-9]{3}$ (000-999).
Field "numbers" must be an empty array [].`;
    const core = `${demographicsBlock}${FORTUNE_PRODUCT_PERSONA}
Persona: Core engine of "AI 행운번호 생성기" + Vietnamese So mo reader. Max 3D/Pro: propose THREE separate 3-digit picks (000-999) as strings in max3dSets, grounded in the user's story; Korean dreamSummary+reasonKo, Vietnamese reasonVi.
Dream text:
<<<${dreamText}>>>`;
    return {
      prompt: `${schema}\n\n${core}`,
      retryPrompt: `JSON only. max3dpro: max3dSets array length 3, each element a 3-digit string; numbers=[].\n${core}`,
      maxMainTokens: 1400,
      maxRetryTokens: 600,
    };
  }

  const schema = recommendMode === 'traditional'
    ? `Return exactly one JSON object (no markdown fences, no trailing commentary):
{"gameType":"${gameType}","rangeMax":${rangeMax},"mode":"traditional","traditionalNumber":"000000","numbers":[],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}`
    : `Return exactly one JSON object (no markdown fences, no trailing commentary).
Required shape:
{"gameType":"${gameType}","rangeMax":${rangeMax},"mode":"draw","numbers":[...],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}
Field "numbers" must be a JSON array of exactly 6 distinct integers in [1..${rangeMax}], sorted ascending, inferred from the dream (do not output placeholder or demo values).
Field "imagePromptEn" must be English only: 25–90 words for Imagen 3 Fast (text-to-image): vivid scene, lighting, mood, palette, camera feel; no Korean/Vietnamese/Chinese; no words to paint as typography; do not spell lottery numbers as visible digits.`;

  const universalEngine = `
${FORTUNE_PRODUCT_PERSONA}
=== VARIABLE-DEPTH 해몽 엔진 (모든 꿈·모든 모드에 동일 적용) ===
(1) 입력 밀도 감지 (Input Density)
  • 단답형(핵심 명사·짧은 구절): 베트남 **전통 So mo / Tâm linh** 관점에서 대표 해석 + 번호를 **가장 빠르고 선명**하게 제시. 불필요한 장문·장식 배제.
  • 서술형(문장·장면이 있는 경우): dreamSummary·reasonKo 안에 사용자 문장에서 읽힌 **[형용사], [배경/장소], [숫자적 표현·양], [상태·정서]**를 **근거 변수**로 드러내기(별도 JSON 필드 불필요, 자연 문장으로).

(2) 상징적 시너지 (Synergy)
  • 주체(대상)만 말하지 말고, 사용자가 묘사한 **배경·방식**이 그 주체의 길흉·의미를 **어떻게 바꾸는지** 설명(예: 단순 '돈'이 아니라 '길바닥에 버려진 돈'이면 횡재가 아닌 **주의·함정** 쪽으로 읽는 식). 시너지 문장 **최소 1문장**.

(3) 반향 ECHOING
  • 해몽(dreamSummary와/또는 reasonKo)에 유저가 쓴 **구체적·특이한 단어나 구절을 최소 2개 이상** 그대로 인용(따옴표 권장). 예: 유저가 '수백 마리'라고 했으면 "…'수백 마리'의 …"처럼 재등장.
  • 입력이 극단적으로 짧아 구절이 사실상 1개뿐이면, **같은 표기를 서로 다른 문형 속에 두 번** 넣어 반향 요건을 충족(의미 망가지지 않게).

(4) 수비학·번호 매핑 (Numerology)
  • 번호를 제시·근거화할 때 색·동작·개수·거리감 등 **유저가 실제로 묘사한 구체**를 각 숫자 선택과 **명시적으로 연결**(단답형에서도 상징의 성질·방향이라도 한 줄로 연결).

(5) imagePromptEn (English, REQUIRED separate string field)
  • For Google Imagen: one cinematic / painterly or photoreal scene **only in English**, 25–90 words.
  • Ground in dream symbols you already read (water, animals, sky, paths, fire, faces, etc.); mood + lighting + palette + simple composition.
  • **Forbidden in imagePromptEn**: Korean/Vietnamese/Chinese text; quoting user sentences in non-English; asking to render words/letters; showing lottery balls or digits as readable numbers; NSFW or hateful content.
`;

  const core = `Persona: Core engine of "AI 행운번호 생성기" — kind, trustworthy expert blending Vietnamese Tâm linh / So mo with subtle mystique; user text may be dream, daily event, wish, or emotion (same rigor as classic dream reading).
- numbers: always 6 unique ints in [1..${rangeMax}], ascending order.
- dreamSummary + reasonKo dream content: Korean. reasonVi: Vietnamese (diacritics ok).
- Do not invent extravagant scenes absent from user text.

${demographicsBlock}${universalEngine}
Dream text:
<<<${dreamText}>>>`;

  if (recommendMode === 'traditional') {
    const styleTraditional = `
MODE — TRADITIONAL LOTTERY.
- Generate one 6-digit string traditionalNumber in [000000..999999].
- Keep numbers as [].
- The last two digits MUST be explicitly linked to user's story keywords and explained in reasonKo.
- reasonKo should include section title [끝 2자리 근거] and explain why those two digits were chosen.
- After that section, add a blank line, then end reasonKo with the PRODUCT PERSONA closing gamification paragraph (Korean fixed line about 10% and 10 times).
`;
    return {
      prompt: `${schema}\n\n${core}\n${styleTraditional}`,
      retryPrompt: `JSON only. traditional mode. Return traditionalNumber(6 digits), numbers:[]. Explain linked last2 digits from dream keywords.\n${core}`,
      maxMainTokens: 520,
      maxRetryTokens: 280,
    };
  }

  if (detailTier === 'minimal') {
    const style = `
MODE — MINIMAL / 단답형 (짧은 키워드·명사 위주 입력).
- dreamSummary: 베트남 전통 해몽의 **핵심 한두 갈래**만 즉시 제시 (2~4문장 또는 그 이하). 위 엔진 4항(밀도·시너지·반향·수비학)을 **간결히** 모두 반영. 시너지는 배경 단서가 거의 없어도 "맥락 부족 → 기본 길 vs 주의선"처럼 한 문장으로 짚기.
- reasonKo: 번호 패키지가 왜 해당 상징의 **전형적 길·재물·변화 축**(So mo식)과 맞는지 **매우 짧게** 단락 1개 수준으로. **금지**: \`[번호 추천 근거]\` 제목 줄, 불릿 6줄식 번별 목록. **마지막 단락**으로 고정 안내 문구(10%·10번·부적) 필수.
- reasonVi: 대응하는 베트남어, 동일하게 짧게; 끝에 게이미피케이션 한 문장; 반향 두 구절·시너지 한 마디 유지 가능하면 유지.
`;
    return {
      prompt: `${schema}

${core}
${style}`,
      retryPrompt: `JSON only. MINIMAL oneiric input: fast Vietnamese So mo core, enforce ECHOING x2, SYNERGY 1 line, numerology tie to stated noun. No [번호 추천 근거] block.
gameType="${gameType}", rangeMax=${rangeMax}.

${core}`,
      maxMainTokens: 380,
      maxRetryTokens: 240,
    };
  }

  if (detailTier === 'short') {
    const style = `
MODE — SHORT 서술형 (짧지만 문장·장면이 있는 경우).
- dreamSummary & reasonKo: **형용·배경·수치·상태** 변수를 문장 안에 녹여 전통 So mo 해몽. 3~7문 정도, 과한 에세이 금지.
- 시너지·반향·수비학 규칙은 UNIVERSAL과 동일(반향 2구절 이상, 번호는 언급된 구체와 연결).
- reasonKo: 번호 묶음 요약 **1~3문단**. **반드시 금지**: \`[번호 추천 근거]\` 제목, 불릿으로 번호 6개를 한 줄씩 나열하는 형식. **마지막 단락**으로 고정 안내 문구(10%·10번·부적) 필수.
- reasonVi: 자연스러운 베트남어, 같은 논리·반향 유지; **끝**에 게이미피케이션 한 문장.
`;
    return {
      prompt: `${schema}

${core}
${style}`,
      retryPrompt: `JSON only. SHORT narrative dream: VARIABLE extraction spoken, synergy+echo+numerology, NO [번호 추천 근거] bullets.
gameType="${gameType}", rangeMax=${rangeMax}, sorted unique numbers.

${core}`,
      maxMainTokens: 1024,
      maxRetryTokens: 512,
    };
  }

  const styleLong = `
MODE — LONG 서술형 (풍부한 장면 / 문장 밀도 높음).
A) dreamSummary (Korean, literary-register prose): 사용자 텍스트에 실제 존재하는 요소 중심. 반드시 **형용·배경·숫자적 표현·상태·정서**가 한 덩어리 서사 안에서 겹치게 드러나게 작성. 배경이 주체의 의미선을 어떻게 꺾는지(시너지) **문학적으로** 녹임. 반향 2개 이상 인용.

B) reasonKo 단일 문자열 두 부분 "\\n\\n"으로 연결:
   SECTION ① — 심층 해몽: 시너지·변증을 여러 문장으로.
   SECTION ② — 첫 줄 정확히: [번호 추천 근거]
       각 줄 '• '(총 6줄) = JSON numbers 순서와 **동일 인덱스 번호**. 매 줄마다 **유저가 쓴 구체**(색·동작·개수 등)와 So mo 관점 해당 숫자로의 **수비학적 매핑** 설명을 친절히 기술. 허위 세부 금지; 부족 시 정서·리듬으로 솔직히 밝힘.
   SECTION ③ — 마지막 단락(고정 한국어): PRODUCT PERSONA에 명시된 "10% 충전·10번·부적" 문장을 **그대로** 한 단락으로 붙인다 ([번호 추천 근거] 블록 뒤).

C) reasonVi: 동일 두 부분 구조 "\\n\\n", 두 번째 블록 첫 줄 정확히 [Cơ sở gợi số], 6번호 매핑 한국과 대응. 그 **다음** 마지막 단락으로 베트남어 게이미피케이션 한 문장. 반향·시너지 반영.
`;
  return {
    prompt: `${schema}

${core}
${styleLong}`,
    retryPrompt: `JSON ONLY. LONG dream mode: synergy+ECHOING+numerological mapping baked in literary dreamSummary.
reasonKo MUST have "\\n\\n[번호 추천 근거]\\n" + 6 '• ' lines aligning with ascending numbers, THEN final paragraph with the exact Korean 10%/10-times/charm line from PRODUCT PERSONA.
reasonVi mirrors with "\\n\\n[Cơ sở gợi số]\\n" + final Vietnamese gamification line. gameType="${gameType}", rangeMax=${rangeMax}.

<<<${dreamText}>>>`,
    maxMainTokens: 3072,
    maxRetryTokens: 1536,
  };
}

const normalizeFortuneInput = (req) => {
  const source = req.method === 'GET' ? req.query : req.body;
  const dreamText = typeof source?.dreamText === 'string' ? source.dreamText : '';
  const dreamLotteryKind = resolveDreamLotteryKind(source);
  const profile = fortuneProfileForKind(dreamLotteryKind);
  const gameType = profile.gameType;
  const rangeMax = profile.rangeMax;
  const recommendMode = profile.recommendMode;

  const userId = typeof source?.userId === 'string' ? source.userId.trim() : '';

  const pgRaw = typeof source?.profileGender === 'string' ? source.profileGender.trim().slice(0, 24) : '';
  const pgLower = pgRaw.toLowerCase();
  const allowedGender = new Set(['male', 'female', 'other', 'unspecified']);
  const profileGender = userId && allowedGender.has(pgLower) ? pgLower : '';

  const pbRaw = typeof source?.profileBirthDate === 'string' ? source.profileBirthDate.trim().slice(0, 10) : '';
  const profileBirthDate =
    userId && /^\d{4}-\d{2}-\d{2}$/.test(pbRaw) ? pbRaw : '';

  const rawImg = source?.dreamImageEnabled;
  const dreamImageEnabled =
    rawImg === false ||
    rawImg === 'false' ||
    rawImg === 0 ||
    rawImg === '0'
      ? false
      : true;

  return {
    dreamText: dreamText.trim(),
    dreamLotteryKind,
    gameType: gameType.trim(),
    rangeMax,
    recommendMode,
    userId,
    dreamImageEnabled,
    profileGender,
    profileBirthDate,
  };
};

const handleFortune = async (req, res) => {
  try {
    const {
      dreamText,
      gameType,
      rangeMax,
      recommendMode,
      dreamLotteryKind,
      userId,
      dreamImageEnabled,
      profileGender,
      profileBirthDate,
    } = normalizeFortuneInput(req);
    if (!dreamText) {
      if (req.method === 'GET') {
        return res.status(200).json({
          ok: true,
          message: 'GET 테스트 시 dreamText 쿼리 파라미터를 전달하세요. dreamLotteryKind(선택)으로 복권 종류를 지정할 수 있습니다.',
          example:
            '/api/fortune?dreamText=hello&dreamLotteryKind=mega645',
        });
      }
      return res.status(400).json({ error: 'dreamText는 필수입니다.' });
    }

    // 예전: 쿨다운 중에는 Gemini를 호출하지 않고 local_cooldown만 반환 → 사용자는 항상 로컬로 보임.
    // 이제는 매 요청마다 Gemini를 시도하고, 성공 시 아래에서 쿨다운을 해제한다.

    const detailTier = classifyDreamVerbosity(dreamText);
    const demographicsBlock = buildReaderDemographicsBlock(profileGender, profileBirthDate);
    const profile = {
      dreamLotteryKind,
      gameType,
      rangeMax,
      recommendMode,
    };
    const {
      prompt,
      retryPrompt,
      maxMainTokens,
      maxRetryTokens,
    } = buildAdaptiveFortunePrompts(detailTier, dreamText, profile, demographicsBlock);
    const strictJsonRetryPrompt =
      dreamLotteryKind === 'traditional' || recommendMode === 'traditional'
        ? `Return ONLY one-line JSON object. No markdown, no prose.\n` +
          `Schema:\n` +
          `{"lotteryKind":"traditional","gameType":"${gameType}","rangeMax":${rangeMax},"mode":"traditional","traditionalNumber":"000000","numbers":[],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}\n` +
          `Rules: traditionalNumber must be exactly 6 digits. imagePromptEn: English only, 25–90 words, Imagen-safe scene.\n` +
          `Dream:\n<<<${dreamText}>>>`
        : dreamLotteryKind === 'keno'
          ? `Return ONLY one JSON object. No markdown.\n` +
            `{"lotteryKind":"keno","gameType":"Keno","rangeMax":80,"mode":"keno","numbers":[10 distinct ints 1-80 sorted],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}\n` +
            `Dream:\n<<<${dreamText}>>>`
          : dreamLotteryKind === 'max3dpro'
            ? `Return ONLY one JSON object. No markdown.\n` +
              `{"lotteryKind":"max3dpro","gameType":"Max 3D/Pro","rangeMax":999,"mode":"max3dpro","numbers":[],"max3dSets":["000","000","000"],"dreamSummary":"...","reasonKo":"...","reasonVi":"...","imagePromptEn":"..."}\n` +
              `Dream:\n<<<${dreamText}>>>`
            : `Return ONLY one JSON object (one line preferred). No markdown, no prose before/after JSON.\n` +
              `Keys: lotteryKind, gameType, rangeMax, mode, numbers, dreamSummary, reasonKo, reasonVi, imagePromptEn.\n` +
              `- lotteryKind: "${dreamLotteryKind}"\n` +
              `- gameType: exactly "${gameType}"\n` +
              `- rangeMax: ${rangeMax}\n` +
              `- mode: "draw"\n` +
              `- numbers: array of exactly 6 distinct integers in [1..${rangeMax}], sorted ascending (do NOT copy example values; derive from the dream)\n` +
              `- dreamSummary, reasonKo: Korean; reasonVi: Vietnamese\n` +
              `- imagePromptEn: English only, 25–90 words, cinematic scene for image generation (no Asian languages, no text overlays, no lottery digits as graphics)\n` +
              `Dream:\n<<<${dreamText}>>>`;

    /** Gemini JSON MIME — prose+JSON 혼재로 parseModelJson 복구 문구가 뜨는 것을 막음. `GEMINI_FORTUNE_JSON_MIME=0` 으로 끌 수 있음 */
    const wantFortuneJsonMime =
      process.env.GEMINI_FORTUNE_JSON_MIME !== '0' && process.env.GEMINI_FORTUNE_JSON_MIME !== 'false';

    const requestGemini = async (promptText, maxOutputTokens, modelName) => {
      const url = buildGeminiUrl(modelName);
      const buildGenerationConfig = (useJsonMime) => ({
        temperature: GEMINI_TEMPERATURE,
        maxOutputTokens,
        ...(useJsonMime && wantFortuneJsonMime ? { responseMimeType: 'application/json' } : {}),
      });
      const buildBody = (useJsonMime) =>
        JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: buildGenerationConfig(useJsonMime),
        });

      let lastNetworkError = null;
      for (let attempt = 0; attempt <= GEMINI_TRANSIENT_RETRY_COUNT; attempt += 1) {
        try {
          let useJsonMime = wantFortuneJsonMime;
          let response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: buildBody(useJsonMime),
          });
          if (!response.ok && response.status === 400 && useJsonMime) {
            await response.text();
            useJsonMime = false;
            response = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: buildBody(false),
            });
          }
          if (response.status === 503 && attempt < GEMINI_TRANSIENT_RETRY_COUNT) {
            await response.text();
            const waitMs = GEMINI_TRANSIENT_RETRY_BASE_MS * (attempt + 1);
            await sleep(waitMs);
            continue;
          }
          return response;
        } catch (networkError) {
          lastNetworkError = networkError;
          if (attempt >= GEMINI_TRANSIENT_RETRY_COUNT) break;
          const waitMs = GEMINI_TRANSIENT_RETRY_BASE_MS * (attempt + 1);
          await sleep(waitMs);
        }
      }
      throw new Error(
        `Gemini 네트워크 호출 실패: ${
          lastNetworkError instanceof Error ? lastNetworkError.message : 'unknown network error'
        }`,
      );
    };

    let activeModel = GEMINI_MODEL_CANDIDATES[0];
    let response;
    let rawText = '';
    let modelCandidates = [...GEMINI_MODEL_CANDIDATES];
    let saw503 = false;
    let saw429 = false;

    const runModelSweep = async (promptText, maxTokens) => {
      let saw503Inner = false;
      let saw429Inner = false;
      let lastResponse = /** @type {Response | null} */ (null);
      let lastRaw = '';
      for (const modelName of modelCandidates) {
        activeModel = modelName;
        const r = await requestGemini(promptText, maxTokens, modelName);
        const t = await r.text();
        lastResponse = r;
        lastRaw = t;
        if (r.status === 404) continue;
        if (r.status === 503) {
          saw503Inner = true;
          continue;
        }
        if (r.status === 429) {
          saw429Inner = true;
          continue;
        }
        return { response: r, rawText: t, saw503: saw503Inner, saw429: saw429Inner };
      }
      return { response: lastResponse, rawText: lastRaw, saw503: saw503Inner, saw429: saw429Inner };
    };

    let sweep = await runModelSweep(prompt, maxMainTokens);
    response = sweep.response;
    rawText = sweep.rawText;
    saw503 = sweep.saw503;
    saw429 = sweep.saw429;

    // 전 모델 503이면 잠시 후 한 번 더 스윕(일시 혼잡 완화 후 정상 응답되는 경우가 많음)
    if (response && !response.ok && response.status === 503) {
      await sleep(1600);
      sweep = await runModelSweep(prompt, maxMainTokens);
      response = sweep.response;
      rawText = sweep.rawText;
      saw503 = sweep.saw503;
      saw429 = sweep.saw429;
    }

    if (response && response.status === 404) {
      const discovered = await discoverFlashModel();
      if (discovered && !modelCandidates.includes(discovered)) {
        modelCandidates = [...modelCandidates, discovered];
        activeModel = discovered;
        response = await requestGemini(prompt, maxMainTokens, discovered);
        rawText = await response.text();
      }
    }

    if (!response) {
      throw new Error('Gemini 호출 실패: 모델 응답을 받지 못했습니다.');
    }

    const contentType = response.headers.get('content-type') || '';
    const hasProfileContext = demographicsBlock.trim().length > 0;
    if (!response.ok) {
      if (
        (recommendMode === 'traditional' || dreamLotteryKind === 'traditional') &&
        (response.status === 429 || response.status === 503)
      ) {
        // 전통복권은 짧은 JSON 스키마로도 충분하므로, local 폴백 전에 1회 강한 구조화 재시도
        await sleep(response.status === 503 ? 1000 : 700);
        const rescueSweep = await runModelSweep(strictJsonRetryPrompt, maxRetryTokens);
        if (rescueSweep.response && rescueSweep.response.ok) {
          response = rescueSweep.response;
          rawText = rescueSweep.rawText;
          saw503 = rescueSweep.saw503;
          saw429 = rescueSweep.saw429;
        }
      }
    }

    if (!response.ok) {
      if (response.status === 503) {
        const payload = buildLocalRecommendationByKind(dreamLotteryKind, dreamText);
        res.setHeader('X-Fortune-Source', 'local_503');
        res.setHeader('X-Profile-Context', hasProfileContext ? 'on' : 'off');
        res.setHeader('Cache-Control', 'no-store');
        console.warn(
          `[ai-proxy] fortune: local_503 — Gemini 혼잡/일시불가 (model=${activeModel}, saw503=${saw503})`,
        );
        return res.status(200).json({ ...payload, fortuneSource: 'local_503' });
      }
      if (response.status === 429) {
        if (!SKIP_GEMINI_COOLDOWN) {
          geminiQuotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
        }
        const payload = buildLocalRecommendationByKind(dreamLotteryKind, dreamText);
        res.setHeader('X-Fortune-Source', 'local_429');
        res.setHeader('X-Profile-Context', hasProfileContext ? 'on' : 'off');
        res.setHeader('Cache-Control', 'no-store');
        console.warn(
          `[ai-proxy] fortune: local_429 — Gemini 과다요청 (model=${activeModel}, saw429=${saw429}, candidates=${modelCandidates.join('>')}, ${SKIP_GEMINI_COOLDOWN ? '쿨다운 저장 안함' : `쿨다운 ${QUOTA_COOLDOWN_MS}ms`})`,
        );
        return res.status(200).json({ ...payload, fortuneSource: 'local_429' });
      }
      if (response.status === 404) {
        throw new Error(
          `Gemini 모델을 찾지 못했습니다. 시도한 모델: ${modelCandidates.join(', ')}`,
        );
      }
      throw new Error(`Gemini HTTP 호출 실패(${response.status}): ${rawText.slice(0, 240)}`);
    }

    if (!contentType.includes('application/json') || rawText.trim().startsWith('<')) {
      throw new Error(`Gemini 응답이 JSON이 아닙니다: ${rawText.slice(0, 200)}`);
    }

    let envelope;
    try {
      envelope = JSON.parse(rawText);
    } catch {
      throw new Error(`Gemini 응답 JSON 파싱 실패: ${rawText.slice(0, 200)}`);
    }

    let modelText = envelope?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!modelText) {
      // 응답 누락 시 1회 짧은 프롬프트 재시도
      response = await requestGemini(retryPrompt, maxRetryTokens, activeModel);
      const retryRawText = await response.text();
      if (!response.ok) {
        throw new Error(`Gemini HTTP 호출 실패(${response.status}): ${retryRawText.slice(0, 240)}`);
      }
      let retryEnvelope;
      try {
        retryEnvelope = JSON.parse(retryRawText);
      } catch {
        throw new Error(`Gemini 응답 JSON 파싱 실패: ${retryRawText.slice(0, 200)}`);
      }
      modelText = retryEnvelope?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!modelText) {
        throw new Error(`Gemini 텍스트 응답 누락: ${retryRawText.slice(0, 200)}`);
      }
    }

    const parsed = parseModelJson(modelText, {
      gameType,
      rangeMax,
      recommendMode,
      dreamLotteryKind,
      dreamText,
    });
    let normalized = normalizeAndCompleteResult(
      parsed,
      { gameType, rangeMax, dreamText, recommendMode, dreamLotteryKind },
      modelText,
    );
    if (normalized.recovered) {
      // 모델이 JSON을 제대로 주지 못한 경우 1회 추가 재시도
      const retryResponse = await requestGemini(retryPrompt, maxRetryTokens, activeModel);
      const retryRawText = await retryResponse.text();
      if (retryResponse.ok) {
        let retryEnvelope;
        try {
          retryEnvelope = JSON.parse(retryRawText);
          const retryText = retryEnvelope?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (retryText) {
            const retryParsed = parseModelJson(retryText, {
              gameType,
              rangeMax,
              recommendMode,
              dreamLotteryKind,
              dreamText,
            });
            normalized = normalizeAndCompleteResult(
              retryParsed,
              { gameType, rangeMax, dreamText, recommendMode, dreamLotteryKind },
              retryText,
            );
          }
        } catch {
          // noop
        }
      }
    }
    if (normalized.recovered) {
      // 여전히 복구 상태면 엄격 JSON 프롬프트로 1회 더 시도
      const strictResponse = await requestGemini(strictJsonRetryPrompt, maxRetryTokens, activeModel);
      const strictRawText = await strictResponse.text();
      if (strictResponse.ok) {
        try {
          const strictEnvelope = JSON.parse(strictRawText);
          const strictText = strictEnvelope?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (strictText) {
            const strictParsed = parseModelJson(strictText, {
              gameType,
              rangeMax,
              recommendMode,
              dreamLotteryKind,
              dreamText,
            });
            normalized = normalizeAndCompleteResult(
              strictParsed,
              { gameType, rangeMax, dreamText, recommendMode, dreamLotteryKind },
              strictText,
            );
          }
        } catch {
          // noop
        }
      }
    }
    const wasRecovered = !!normalized.recovered;
    delete normalized.recovered;
    let out = { ...normalized, fortuneSource: wasRecovered ? 'gemini_recovered' : 'gemini' };
    if (typeof out.imagePromptEn === 'string' && out.imagePromptEn.trim().length >= 8) {
      out.imagePromptEn = enforceProfileOnImagePrompt(out.imagePromptEn, profileGender);
    }

    // JSON 필드가 비어 있거나 불완전할 때 짧은 기본 문구만 나오는 문제 → 입력 깊이에 맞는 해몽으로 보강
    if (wasRecovered && dreamLotteryKind === 'keno' && Array.isArray(out.numbers) && out.numbers.length === 10) {
      const genericSummary = '꿈의 핵심 이미지를 바탕으로 추천 번호를 정리했습니다.';
      const genericReasonKo =
        '꿈에서 보인 상징(장면/감정/색감)을 숫자 패턴으로 변환해 균형 있게 추천했습니다.';
      const thin =
        typeof out.dreamSummary === 'string' &&
        (out.dreamSummary.trim() === genericSummary || out.dreamSummary.trim().length < 28);
      const thinKo =
        typeof out.reasonKo === 'string' &&
        (out.reasonKo.trim() === genericReasonKo || out.reasonKo.trim().length < 40);
      if (thin || thinKo) {
        const varied = buildVariedInterpretationTexts(dreamText, detailTier, out.numbers.slice(0, 6));
        out = {
          ...out,
          dreamSummary: varied.dreamSummary,
          reasonKo: varied.reasonKo,
          reasonVi: varied.reasonVi,
          fortuneSource: 'gemini_recovered',
        };
      }
    }

    if (wasRecovered && (dreamLotteryKind === 'mega645' || dreamLotteryKind === 'power655') && Array.isArray(out.numbers) && out.numbers.length === 6) {
      const genericSummary = '꿈의 핵심 이미지를 바탕으로 추천 번호를 정리했습니다.';
      const genericReasonKo =
        '꿈에서 보인 상징(장면/감정/색감)을 숫자 패턴으로 변환해 균형 있게 추천했습니다.';
      const thin =
        typeof out.dreamSummary === 'string' &&
        (out.dreamSummary.trim() === genericSummary || out.dreamSummary.trim().length < 28);
      const thinKo =
        typeof out.reasonKo === 'string' &&
        (out.reasonKo.trim() === genericReasonKo || out.reasonKo.trim().length < 40);
      if (thin || thinKo) {
        const varied = buildVariedInterpretationTexts(dreamText, detailTier, out.numbers);
        out = {
          ...out,
          dreamSummary: varied.dreamSummary,
          reasonKo: varied.reasonKo,
          reasonVi: varied.reasonVi,
          fortuneSource: 'gemini_recovered',
        };
      }
    }

    // strict 재시도 예시에 끌려 [1,2,3,4,5,6]만 반복되는 경우 → 꿈 시드 기반 번호로 교체
    if (
      (dreamLotteryKind === 'mega645' || dreamLotteryKind === 'power655') &&
      Array.isArray(out.numbers) &&
      out.numbers.length === 6 &&
      out.numbers.join(',') === '1,2,3,4,5,6'
    ) {
      const fb = buildFallbackNumbers(dreamText, rangeMax);
      const varied = buildVariedInterpretationTexts(dreamText, detailTier, fb);
      out = {
        ...out,
        numbers: fb,
        dreamSummary: varied.dreamSummary,
        reasonKo: varied.reasonKo,
        reasonVi: varied.reasonVi,
        fortuneSource: 'gemini_recovered',
      };
    }

    if (
      dreamImageEnabled &&
      typeof out.imagePromptEn === 'string' &&
      out.imagePromptEn.trim().length >= 16
    ) {
      if (!userId) {
        console.warn('[ai-proxy] dream image: userId 없음 — 클라이언트 POST body에 userId(로그인 UUID)를 넣으면 Imagen+Storage가 동작합니다.');
      } else {
        try {
          const pipe = await runDreamImagePipeline(out.imagePromptEn.trim(), userId, out.fortuneSource);
          if (pipe.imageUrl) {
            out.imageUrl = pipe.imageUrl;
            if (pipe.imagenModel) out.dreamImageImagenModel = pipe.imagenModel;
          }
          if (pipe.dreamImageError) out.dreamImageError = pipe.dreamImageError;
        } catch (e) {
          console.warn('[ai-proxy] dream image pipeline:', e instanceof Error ? e.message : e);
        }
      }
    }

    if (!out.lotteryKind) out.lotteryKind = dreamLotteryKind;
    {
      const ap = appendFortuneGamification(
        typeof out.reasonKo === 'string' ? out.reasonKo : '',
        typeof out.reasonVi === 'string' ? out.reasonVi : '',
      );
      out.reasonKo = ap.reasonKo;
      out.reasonVi = ap.reasonVi;
    }
    geminiQuotaCooldownUntil = 0;
    res.setHeader('X-Fortune-Source', out.fortuneSource);
    res.setHeader('X-Profile-Context', hasProfileContext ? 'on' : 'off');
    res.setHeader('Cache-Control', 'no-store');
    return res.json(out);
  } catch (error) {
    return res.status(500).json({
      error: 'Gemini 호출 실패',
      detail: error instanceof Error ? error.message : 'unknown error',
    });
  }
};

app.get('/api/fortune', handleFortune);
app.post('/api/fortune', handleFortune);

// 이전 경로 호환 (선택)
app.post('/api/lucky-numbers', handleFortune);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`[ai-proxy] listening on http://localhost:${port}`);
  console.log(
    `[ai-proxy] GEMINI_TEMPERATURE=${GEMINI_TEMPERATURE} | QUOTA_COOLDOWN_MS=${QUOTA_COOLDOWN_MS}${SKIP_GEMINI_COOLDOWN ? ' | SKIP_GEMINI_COOLDOWN=ON' : ''}`,
  );
  const supabaseReady = Boolean(supabaseUrl && supabaseServiceKey);
  console.log(
    `[ai-proxy] dream images: IMAGEN=${DREAM_IMAGEN_DISABLED ? 'OFF' : 'ON'} | mime=${IMAGEN_OUTPUT_MIME} | genaiApi=${GENAI_API_VERSION} | models=${IMAGEN_MODEL_CANDIDATES.join('>')} | Supabase=${supabaseReady ? 'ON' : 'OFF'} | bucket=${dreamImagesBucket}`,
  );
  if (SKIP_GEMINI_COOLDOWN) {
    console.warn(
      '[ai-proxy] 할당량 쿨다운 게이트 비활성화 — 과도 요청 주의 시 429 발생 가능하지만 재시도는 바로 Gemini로 갑니다.',
    );
  }
});
