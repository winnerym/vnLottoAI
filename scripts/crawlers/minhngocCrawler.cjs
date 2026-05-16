const axios = require('axios');
const cheerio = require('cheerio');
const { supabaseAdmin } = require('../lib/supabaseAdminClient.cjs');

const SOURCE = 'minhngoc.net.vn';

const REGION_PATH = {
  north: 'mien-bac',
  south: 'mien-nam',
  central: 'mien-trung',
};

const LIVE_URLS = {
  north: 'https://www.minhngoc.net.vn/free/xo-so-mien-bac.html',
  south: 'https://www.minhngoc.net.vn/free/xo-so-mien-nam.html',
  central: 'https://www.minhngoc.net.vn/free/xo-so-mien-trung.html',
};

const DRAW_SOURCES = [
  {
    key: 'mega645',
    name: 'Mega 6/45',
    url: 'https://www.minhngoc.net.vn/xo-so-vietlott/mega-6-45.html',
    official_url: 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/645',
    official_list_url: 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/winning-number-645',
    slug: 'mega-6-45',
  },
  {
    key: 'power655',
    name: 'Power 6/55',
    url: 'https://www.minhngoc.net.vn/xo-so-vietlott/power-6-55.html',
    official_url: 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/655',
    official_list_url: 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/winning-number-655',
    slug: 'power-6-55',
  },
  {
    key: 'keno',
    name: 'Keno',
    url: 'https://www.minhngoc.net.vn/xo-so-vietlott/keno.html',
    slug: 'keno',
  },
  {
    key: 'max3d',
    name: 'Max 3D',
    url: 'https://www.minhngoc.net.vn/xo-so-vietlott/max-3d.html',
    official_list_url: 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/winning-number-max-3D',
    slug: 'max-3d',
  },
  {
    key: 'max3dpro',
    name: 'Max 3D Pro',
    url: 'https://www.minhngoc.net.vn/xo-so-vietlott/max-3d-pro.html',
    official_list_url: 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/winning-number-max-3Dpro',
    slug: 'max-3d-pro',
  },
];

const PRIZE_KEYS = ['giai8', 'giai7', 'giai6', 'giai5', 'giai4', 'giai3', 'giai2', 'giai1', 'giaiDb'];

const SOUTH_CLASS_MAP = {
  giai8: 'giai8',
  giai7: 'giai7',
  giai6: 'giai6',
  giai5: 'giai5',
  giai4: 'giai4',
  giai3: 'giai3',
  giai2: 'giai2',
  giai1: 'giai1',
  giaidb: 'giaiDb',
};

/** @type {Array<[RegExp, string]>} — northern label → prize key */
const NORTH_ROW_MAP = [
  [/Giải\s*(Đặc\s*Biệt|ĐB)\b/i, 'giaiDb'],
  [/Giải\s*nhất/i, 'giai1'],
  [/Giải\s*nhì/i, 'giai2'],
  [/Giải\s*ba/i, 'giai3'],
  [/Giải\s*tư/i, 'giai4'],
  [/Giải\s*năm/i, 'giai5'],
  [/Giải\s*sáu/i, 'giai6'],
  [/Giải\s*bảy/i, 'giai7'],
  [/Giải\s*tám/i, 'giai8'],
];

function emptyPrizes() {
  return Object.fromEntries(PRIZE_KEYS.map((k) => [k, []]));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function isoToTitleDate(iso) {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return '';
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

function normalizeDateFragment(input) {
  if (!input) return '';
  const raw = String(input).trim();
  /** CLI 인자 호환: YYYY-MM-DD / YYYY/MM/DD */
  const ymd = raw.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) {
    const yyyy = ymd[1];
    const mm = ymd[2].padStart(2, '0');
    const dd = ymd[3].padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  /** 페이지 파싱 호환: DD-MM-YYYY / DD/MM/YYYY */
  const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!dmy) return '';
  const dd = dmy[1].padStart(2, '0');
  const mm = dmy[2].padStart(2, '0');
  const yyyy = dmy[3];
  return `${yyyy}-${mm}-${dd}`;
}

async function fetchHtml(url) {
  const baseHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml',
    'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
    Referer: 'https://www.minhngoc.net.vn/',
  };
  const attempts = [0, 220, 550];
  let lastErr;
  for (const waitMs of attempts) {
    if (waitMs > 0) await sleep(waitMs);
    try {
      const { data } = await axios.get(url, {
        timeout: 25000,
        headers: baseHeaders,
      });
      return data;
    } catch (error) {
      lastErr = error;
      const status = error?.response?.status;
      /** 403/429 등 일시 차단은 재시도, 그 외는 즉시 종료 */
      if (status && status !== 403 && status !== 429) break;
    }
  }
  throw lastErr;
}

function getBodyText(html) {
  const $ = cheerio.load(html);
  return $('body').text().replace(/\s+/g, ' ').trim();
}

/** 라벨이 있는 경우(복권 본문) — 전체 페이지에서는 날짜가 많아 라벨 없이 쓰지 않음 */
function parseDrawDate(bodyText) {
  const match = bodyText.match(/(?:ngay|ngày|date)\s*:?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i);
  return normalizeDateFragment(match ? match[1] : null);
}

/** Vietlott 등 라벨이 없을 때 첫 번째 DD/MM/YYYY 패턴 시도 → 없으면 '' */
function parseFirstLooseDdMmYyyy(bodyText) {
  const match = bodyText.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/);
  return normalizeDateFragment(match ? match[1] : null);
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function coerceDrawDateForRow(rowIso, hints = []) {
  if (rowIso && ISO_DATE_RE.test(String(rowIso))) return rowIso;
  for (const h of hints) {
    const x = normalizeDateFragment(h);
    if (x && ISO_DATE_RE.test(x)) return x;
  }
  const today = vnTodayIso();
  return ISO_DATE_RE.test(today) ? today : new Date().toISOString().slice(0, 10);
}

function pickBoxForDate($, isoDate) {
  const needle = isoToTitleDate(isoDate);
  if (!needle) return null;
  let picked = null;
  $('.box_kqxs').each((_, el) => {
    const t = $(el).find('.title').first().text();
    if (t.includes(needle)) {
      picked = $(el);
      return false;
    }
    return undefined;
  });
  return picked;
}

function normalizePrizeArrays(prizes) {
  const out = emptyPrizes();
  for (const k of PRIZE_KEYS) {
    const v = prizes[k];
    if (v == null) out[k] = [];
    else if (Array.isArray(v)) out[k] = v.map((x) => String(x).trim()).filter(Boolean);
    else if (typeof v === 'string' && v.trim()) out[k] = [v.trim()];
    else out[k] = [];
  }
  return out;
}

function cellValuesFromDivs($, td) {
  const divs = $(td).find('div');
  if (divs.length) {
    return divs
      .map((_, d) => $(d).text().replace(/\s+/g, '').trim())
      .get()
      .filter(Boolean);
  }
  const t = $(td).text().replace(/\s+/g, '').trim();
  return t ? [t] : [];
}

function parseSouthernCentralRightcl($, table) {
  const prizes = emptyPrizes();
  $(table)
    .find('td')
    .each((_, td) => {
      const cls = ($(td).attr('class') || '').trim();
      const key = SOUTH_CLASS_MAP[cls];
      if (!key) return;
      const vals = cellValuesFromDivs($, td);
      if (vals.length) prizes[key] = vals;
    });
  return normalizePrizeArrays(prizes);
}

function parseNorthTable($, table) {
  const prizes = emptyPrizes();
  $(table)
    .find('tr')
    .each((_, tr) => {
      const tds = $(tr).find('td');
      if (tds.length < 2) return;
      const label = tds.eq(0).text().replace(/\s+/g, ' ').trim();
      const key = NORTH_ROW_MAP.find(([re]) => re.test(label))?.[1];
      if (!key) return;
      const nums = cellValuesFromDivs($, tds.eq(1));
      if (nums.length) prizes[key] = nums;
    });
  return normalizePrizeArrays(prizes);
}

function parseSouthernCentralDated(html, regionKey, isoDate, url) {
  const $ = cheerio.load(html);
  const box = pickBoxForDate($, isoDate);
  if (!box || !box.length) return [];

  const tables = box.find('.content table.bkqmiennam');
  if (!tables.length) return [];

  const rows = [];
  tables.each((_, outer) => {
    $(outer)
      .find('table.rightcl')
      .each((__, inner) => {
        const tinhTd = $(inner).find('td.tinh').first();
        const province = tinhTd.find('a').text().trim() || tinhTd.text().replace(/\s+/g, ' ').trim();
        if (!province) return;
        const prizes = parseSouthernCentralRightcl($, inner);
        rows.push({
          draw_date: isoDate,
          result_type: 'traditional',
          region_key: regionKey,
          province,
          source: SOURCE,
          source_url: url,
          prizes,
          draw_numbers: [],
          draw_number_sets: [],
          metadata: { parser: 'minhngoc-traditional-v2', kind: 'dated' },
        });
      });
  });
  return rows;
}

function parseNorthDated(html, isoDate, url) {
  const $ = cheerio.load(html);
  const box = pickBoxForDate($, isoDate);
  if (!box || !box.length) return [];
  const tab = box.find('table.bkqtinhmienbac').first();
  if (!tab.length) return [];
  const prizes = parseNorthTable($, tab);
  return [
    {
      draw_date: isoDate,
      result_type: 'traditional',
      region_key: 'north',
      province: '',
      source: SOURCE,
      source_url: url,
      prizes,
      draw_numbers: [],
      draw_number_sets: [],
      metadata: { parser: 'minhngoc-traditional-v2', kind: 'dated' },
    },
  ];
}

function parseSouthernCentralLive(html, regionKey, url, isoDateHint) {
  const $ = cheerio.load(html);
  const hint = isoDateHint || parseDrawDate(getBodyText(html)) || vnTodayIso();
  const box = pickBoxForDate($, hint) || $('.box_kqxs').first();
  if (!box || !box.length) return [];
  const bodyText = getBodyText(html);
  const drawDate = coerceDrawDateForRow(parseDrawDate(bodyText) || hint, [hint]);
  const rows = [];
  box.find('.content table.bkqmiennam table.rightcl').each((_, inner) => {
    const tinhTd = $(inner).find('td.tinh').first();
    const province = tinhTd.find('a').text().trim() || tinhTd.text().replace(/\s+/g, ' ').trim();
    if (!province) return;
    rows.push({
      draw_date: drawDate,
      result_type: 'traditional',
      region_key: regionKey,
      province,
      source: SOURCE,
      source_url: url,
      prizes: parseSouthernCentralRightcl($, inner),
      draw_numbers: [],
      draw_number_sets: [],
      metadata: { parser: 'minhngoc-traditional-v2', kind: 'live' },
    });
  });
  return rows;
}

function parseNorthLive(html, url, isoDateHint) {
  const $ = cheerio.load(html);
  const hint = isoDateHint || parseDrawDate(getBodyText(html)) || vnTodayIso();
  const box = pickBoxForDate($, hint) || $('.box_kqxs').first();
  const tab = box.find('table.bkqtinhmienbac').first();
  if (!tab.length) return [];
  const bodyText = getBodyText(html);
  const drawDate = coerceDrawDateForRow(parseDrawDate(bodyText) || hint, [hint]);
  return [
    {
      draw_date: drawDate,
      result_type: 'traditional',
      region_key: 'north',
      province: '',
      source: SOURCE,
      source_url: url,
      prizes: parseNorthTable($, tab),
      draw_numbers: [],
      draw_number_sets: [],
      metadata: { parser: 'minhngoc-traditional-v2', kind: 'live' },
    },
  ];
}

/** Vietlott: 본문에서 6개 2자리(또는 power 2자리 패턴) 휴리스틱 */
function parseDrawNumbers(bodyText, count = 6) {
  const allTwoDigit = [...bodyText.matchAll(/\b\d{2}\b/g)].map((m) => m[0]);
  const numbers = [];
  for (const n of allTwoDigit) {
    if (!numbers.includes(n)) numbers.push(n);
    if (numbers.length === count) break;
  }
  return numbers;
}

function parseDrawNumbersByType(compactBody, resultType) {
  const c = String(compactBody || '').replace(/\s+/g, ' ').trim();
  if (!c) return [];

  if (resultType === 'mega645') return parseDrawNumbers(c, 6);

  if (resultType === 'power655') {
    const m = c.match(/(?:Kỳ|Ky)\s*quay[\s\S]{0,280}?(?:ngày|ngay)\s*(?:\d{1,2}[\/\-]){2}\d{4}\s*((?:\d{2}\s+){5}\d{2})(?:\s*\|\s*(\d{2}))?/i);
    if (m) {
      const main = m[1]
        .trim()
        .split(/\s+/)
        .filter((n) => /^\d{2}$/.test(n))
        .slice(0, 6);
      const bonus = m[2] && /^\d{2}$/.test(m[2]) ? [m[2]] : [];
      return [...main, ...bonus];
    }
    return parseDrawNumbers(c, 7);
  }

  if (resultType === 'keno') {
    // Keno는 보통 20개 2자리 수
    return parseDrawNumbers(c, 20);
  }

  if (resultType === 'max3d' || resultType === 'max3dpro') {
    // Max3D 류는 지면상 숫자가 한 자리씩 분리될 수 있어 3자리 문자열로 재조합
    const section = c.match(
      /(?:Giải|Giai)\s*Đặc biệt[\s\S]{0,1800}?(?:Các con số|Cac con so|Truyền Hình|Truyen Hinh)/i,
    );
    const raw = (section ? section[0] : c).replace(/[^\d]/g, '');
    const picked = [];
    for (let i = 0; i + 2 < raw.length; i += 3) {
      const n = raw.slice(i, i + 3).trim();
      if (/^\d{3}$/.test(n)) picked.push(n);
      if (picked.length >= 80) break;
    }
    return picked;
  }

  return parseDrawNumbers(c, 6);
}

/**
 * Vietlott 회차(Minh Ngọc 등: Kỳ 12345, Ky: 12345, JSON ky/draw_id 등).
 * @returns {{ ky: number | null, ky_raw: string }}
 */
function parseVietlottKy(html, compactBody) {
  const c = String(compactBody || '')
    .replace(/\s+/g, ' ')
    .trim();

  const regexes = [
    /** Kỳ / kỳ / Ky 등 + 선택적 quay 텍스트 + 구분자 + 숫자 */
    /(?:Kỳ|kỳ|Kì|kì)\s*(?:quay[^\d]{0,48})?[:\s#]*(\d{2,8})\b/iu,
    /\b(?:Ky|KY|ky)\s*[:\s#]+(\d{2,8})\b/,
    /k[ỳy]\s*(?:số|so)\s*[:\s]*(\d{2,8})\b/iu,
    /(?:lần|lan)\s*quay\s*(?:thứ|thu)\s*[:\s]*(\d{2,8})\b/i,
    /(?:Draw|Issue|Period)\s*#?\s*(\d{2,8})\b/i,
  ];

  function tryStrings(...chunks) {
    for (const chunk of chunks) {
      const text = String(chunk || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!text) continue;
      for (const re of regexes) {
        const m = text.match(re);
        if (m) {
          const n = parseInt(m[1], 10);
          if (Number.isFinite(n) && n > 0)
            return { ky: n, ky_raw: m[0].trim().slice(0, 160) };
        }
      }
    }
    return null;
  }

  let hit = tryStrings(c);

  // JSON·스크립트 상의 draw_id / ky 등
  if (!hit) {
    const raw = String(html || '');
    const embedded = [
      /"draw_id"\s*:\s*"(\d{2,8})"/i,
      /'draw_id'\s*:\s*'(\d{2,8})'/i,
      /"ky"\s*:\s*"(\d{2,8})"/i,
      /\bdraw_id\b\s*[:=]\s*["']?(\d{2,8})\b/i,
      /\bperiodId\b\s*[:=]\s*["']?(\d{2,8})\b/i,
    ];
    for (const jp of embedded) {
      const hm = raw.match(jp);
      if (hm) {
        const n = parseInt(hm[1], 10);
        if (Number.isFinite(n) && n > 0) {
          hit = { ky: n, ky_raw: hm[0].trim().slice(0, 160) };
          break;
        }
      }
    }
  }

  // MinhNgọc Vietlott 테이블 제목 행 등
  if (!hit && html) {
    try {
      const $ = cheerio.load(html);
      let titles = '';
      $('.box_kqxs .title, table.bangkqmega td.title, .bangkqmega td.title').each((_, el) => {
        titles += ` ${$(el).text()}`;
      });
      hit = tryStrings(titles);
    } catch (_) {
      /* noop */
    }
  }

  return hit || { ky: null, ky_raw: '' };
}

/**
 * Vietlott 공식 페이지 보조 파싱.
 * MinhNgoc에서 `ky`가 누락될 때만 사용해 회차/날짜/번호를 보강한다.
 */
async function fetchOfficialVietlottSnapshot(source) {
  if (!source.official_url) return null;
  const html = await fetchHtml(source.official_url);
  /**
   * cheerio body.text()는 번호가 붙는 경우(예: 03 04 ... -> 0304...)가 있어
   * 태그를 공백으로 치환한 원문 기반 텍스트를 함께 사용한다.
   */
  const compact = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const kyMatch = compact.match(/(?:Kỳ|Ky)\s*quay\s*(?:thưởng|thuong)\s*#?\s*(\d{2,8})/i);
  const ky = kyMatch ? parseInt(kyMatch[1], 10) : null;
  const drawDate = normalizeDateFragment(
    compact.match(/(?:ngày|ngay)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i)?.[1] || '',
  );
  const anchor = kyMatch ? compact.indexOf(kyMatch[0]) : compact.search(/(?:Kỳ|Ky)\s*quay\s*(?:thưởng|thuong)/i);
  const nearKy = anchor >= 0 ? compact.slice(anchor, anchor + 420) : compact;

  let numbers = [];
  let bonusNumber = '';
  if (source.key === 'mega645') {
    const section = nearKy.match(
      /(?:ngày|ngay)[^\d]*(?:\d{1,2}[\/\-]){2}\d{4}\s*((?:\d{2}\s+){5}\d{2})/iu,
    );
    if (section) {
      numbers = section[1]
        .trim()
        .split(/\s+/)
        .filter((n) => /^\d{2}$/.test(n))
        .slice(0, 6);
    }
  } else if (source.key === 'power655') {
    const section = nearKy.match(
      /(?:ngày|ngay)[^\d]*(?:\d{1,2}[\/\-]){2}\d{4}\s*((?:\d{2}\s+){5}\d{2})(?:\s*\|\s*(\d{2}))?/iu,
    );
    if (section) {
      numbers = section[1]
        .trim()
        .split(/\s+/)
        .filter((n) => /^\d{2}$/.test(n))
        .slice(0, 6);
      if (section[2] && /^\d{2}$/.test(section[2])) bonusNumber = section[2];
    }
  }

  return {
    draw_date: drawDate,
    draw_numbers: numbers,
    main_numbers: source.key === 'power655' ? numbers.slice(0, 6) : [],
    bonus_number: bonusNumber,
    ky: Number.isFinite(ky) && ky > 0 ? ky : null,
    ky_raw: kyMatch ? kyMatch[0].trim().slice(0, 160) : '',
    source_url: source.official_url,
    parser: 'vietlott-official-fallback-v1',
  };
}

async function crawlDrawLottery(source) {
  const html = await fetchHtml(source.url);
  const bodyText = getBodyText(html);
  const compact = bodyText.replace(/\s+/g, ' ');
  const kyInfo = parseVietlottKy(html, compact);

  const drawDate = coerceDrawDateForRow(
    parseDrawDate(bodyText) || parseFirstLooseDdMmYyyy(bodyText),
    [],
  );
  const numbers = parseDrawNumbers(bodyText, 6);
  let finalDate = drawDate;
  let finalNumbers = numbers;
  let finalKy = kyInfo.ky;
  let finalKyRaw = kyInfo.ky_raw;
  let finalMainNumbers = source.key === 'power655' ? numbers.slice(0, 6) : [];
  let finalBonusNumber = '';
  let finalSourceUrl = source.url;
  let parserTag = 'minhngoc-draw-v2';

  if ((finalKy == null || !finalNumbers.length) && source.official_url) {
    try {
      const official = await fetchOfficialVietlottSnapshot(source);
      if (official) {
        let improved = false;
        if (official.draw_date) finalDate = official.draw_date;
        if (Array.isArray(official.draw_numbers) && official.draw_numbers.length >= 6) {
          finalNumbers = official.draw_numbers.slice(0, 6);
          if (source.key === 'power655') finalMainNumbers = official.main_numbers?.slice(0, 6) || finalNumbers.slice(0, 6);
          improved = true;
        }
        if (source.key === 'power655' && official.bonus_number && /^\d{2}$/.test(official.bonus_number)) {
          finalBonusNumber = official.bonus_number;
          improved = true;
        }
        if (official.ky != null) {
          finalKy = official.ky;
          improved = true;
        }
        if (official.ky_raw) finalKyRaw = official.ky_raw;
        if (improved) {
          finalSourceUrl = official.source_url || finalSourceUrl;
          parserTag = official.parser || parserTag;
        }
      }
    } catch (e) {
      console.warn(`[minhngoc] official vietlott fallback failed (${source.key}): ${e.message}`);
    }
  }

  if (source.key === 'power655') {
    finalMainNumbers = finalNumbers.slice(0, 6);
    const bodyBonus = compact.match(/\|\s*(\d{2})\b/);
    if (!finalBonusNumber && bodyBonus && /^\d{2}$/.test(bodyBonus[1])) {
      finalBonusNumber = bodyBonus[1];
    }
    if (finalBonusNumber && !finalNumbers.includes(finalBonusNumber)) {
      finalNumbers = [...finalNumbers.slice(0, 6), finalBonusNumber];
    }
  }

  const sets = finalNumbers.length ? [finalNumbers] : [];
  return {
    draw_date: finalDate,
    result_type: source.key,
    region_key: '',
    province: '',
    source: SOURCE,
    source_url: finalSourceUrl,
    prizes: emptyPrizes(),
    draw_numbers: finalNumbers,
    draw_number_sets: sets,
    metadata: {
      parser: parserTag,
      display_name: source.name,
      ...(typeof finalKy === 'number' ? { ky: finalKy } : {}),
      ...(finalKyRaw ? { ky_raw: finalKyRaw } : {}),
      ...(source.key === 'power655' && finalMainNumbers.length ? { main_numbers: finalMainNumbers } : {}),
      ...(finalBonusNumber ? { bonus_number: finalBonusNumber } : {}),
      ...(source.official_url ? { official_url: source.official_url } : {}),
    },
  };
}

function drawDatedUrl(source, isoDate) {
  const [y, m, d] = String(isoDate).split('-');
  if (!y || !m || !d || !source?.slug) return '';
  const ddmmyyyy = `${d}-${m}-${y}`;
  return `https://www.minhngoc.net.vn/ket-qua-xo-so/vietlott/${source.slug}/${ddmmyyyy}.html`;
}

async function crawlDrawLotteryByDate(source, isoDate) {
  const dated = drawDatedUrl(source, isoDate);
  if (!dated) throw new Error(`invalid draw source/date: ${source?.key} ${isoDate}`);

  const html = await fetchHtml(dated);
  const bodyText = getBodyText(html);
  const compact = bodyText.replace(/\s+/g, ' ').trim();
  const kyInfo = parseVietlottKy(html, compact);
  const numbers = parseDrawNumbersByType(compact, source.key);
  const mainNumbers = source.key === 'power655' ? numbers.slice(0, 6) : [];
  const bonusNumber = source.key === 'power655' && numbers.length > 6 ? numbers[6] : '';

  return {
    draw_date: coerceDrawDateForRow(
      parseDrawDate(bodyText) || parseFirstLooseDdMmYyyy(bodyText) || isoDate,
      [isoDate],
    ),
    result_type: source.key,
    region_key: '',
    province: '',
    source: SOURCE,
    source_url: dated,
    prizes: emptyPrizes(),
    draw_numbers: numbers,
    draw_number_sets: numbers.length ? [numbers] : [],
    metadata: {
      parser: 'minhngoc-draw-dated-v1',
      display_name: source.name,
      ...(typeof kyInfo.ky === 'number' ? { ky: kyInfo.ky } : {}),
      ...(kyInfo.ky_raw ? { ky_raw: kyInfo.ky_raw } : {}),
      ...(mainNumbers.length ? { main_numbers: mainNumbers } : {}),
      ...(bonusNumber ? { bonus_number: bonusNumber } : {}),
    },
  };
}

function currentMonthRangeVn() {
  const today = vnTodayIso();
  const [y, m] = today.split('-');
  const from = `${y}-${m}-01`;
  return { from, to: today };
}

function buildAbsoluteOfficialUrl(href) {
  if (!href) return '';
  const raw = String(href).trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return `https://vietlott.vn${raw}`;
  return `https://vietlott.vn/${raw.replace(/^\/+/, '')}`;
}

function extractOfficialDetailLinks(html, sourceKey) {
  const $ = cheerio.load(html);
  let detailPattern = /\/vi\/trung-thuong\/ket-qua-trung-thuong\/645\?id=\d+/i;
  if (sourceKey === 'power655') detailPattern = /\/vi\/trung-thuong\/ket-qua-trung-thuong\/655\?id=\d+/i;
  if (sourceKey === 'max3d') detailPattern = /\/vi\/trung-thuong\/ket-qua-trung-thuong\/max-3D\?id=\d+/i;
  if (sourceKey === 'max3dpro') detailPattern = /\/vi\/trung-thuong\/ket-qua-trung-thuong\/max-3DPro\?id=\d+/i;
  const out = [];
  $('a[href]').each((_, el) => {
    const h = ($(el).attr('href') || '').trim();
    if (!detailPattern.test(h)) return;
    const abs = buildAbsoluteOfficialUrl(h);
    if (!abs) return;
    if (!out.includes(abs)) out.push(abs);
  });
  return out;
}

function parseOfficialDrawDetail(html, source) {
  const compact = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const kyMatch = compact.match(/(?:Kỳ|Ky)\s*quay\s*(?:thưởng|thuong)\s*#?\s*(\d{2,8})/i);
  const ky = kyMatch ? parseInt(kyMatch[1], 10) : null;
  const drawDate = normalizeDateFragment(
    compact.match(/(?:ngày|ngay)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i)?.[1] || '',
  );
  const anchor = kyMatch ? compact.indexOf(kyMatch[0]) : compact.search(/(?:Kỳ|Ky)\s*quay\s*(?:thưởng|thuong)/i);
  const nearKy = anchor >= 0 ? compact.slice(anchor, anchor + 1600) : compact;

  let numbers = [];
  let bonus = '';
  let rankNumbers = null;

  function parseDigitsAsTriples(rawText) {
    const onlyDigits = String(rawText || '').replace(/[^\d]/g, '');
    const out = [];
    for (let i = 0; i < onlyDigits.length; i += 3) {
      const part = onlyDigits.slice(i, i + 3);
      if (!part) continue;
      // 3자리가 아니면 앞에 0을 채워 3자리 문자열 보장
      out.push(part.padStart(3, '0'));
    }
    return out;
  }

  function parseMax3DRankMap(rawText) {
    const text = String(rawText || '');
    const iDb = text.search(/(?:Giải|Giai)\s*Đặc\s*biệt/i);
    const i1 = text.search(/(?:Giải|Giai)\s*Nhất/i);
    const i2 = text.search(/(?:Giải|Giai)\s*Nhì/i);
    const i3 = text.search(/(?:Giải|Giai)\s*Ba/i);
    if (iDb < 0 || i1 < 0 || i2 < 0 || i3 < 0) return null;

    const stop = text.search(/(?:Các con số|Cac con so|Truyền Hình|Truyen Hinh)/i);
    const end = stop >= 0 ? stop : text.length;
    const secDb = text.slice(iDb, i1);
    const sec1 = text.slice(i1, i2);
    const sec2 = text.slice(i2, i3);
    const sec3 = text.slice(i3, end);

    return {
      special: parseDigitsAsTriples(secDb),
      first: parseDigitsAsTriples(sec1),
      second: parseDigitsAsTriples(sec2),
      third: parseDigitsAsTriples(sec3),
    };
  }

  if (source.key === 'mega645') {
    const m = nearKy.match(/(?:ngày|ngay)[^\d]*(?:\d{1,2}[\/\-]){2}\d{4}\s*((?:\d{2}\s+){5}\d{2})/i);
    if (m) {
      numbers = m[1]
        .trim()
        .split(/\s+/)
        .filter((n) => /^\d{2}$/.test(n))
        .slice(0, 6);
    }
  } else if (source.key === 'power655') {
    const m = nearKy.match(/(?:ngày|ngay)[^\d]*(?:\d{1,2}[\/\-]){2}\d{4}\s*((?:\d{2}\s+){5}\d{2})(?:\s*\|\s*(\d{2}))?/i);
    if (m) {
      const main = m[1]
        .trim()
        .split(/\s+/)
        .filter((n) => /^\d{2}$/.test(n))
        .slice(0, 6);
      bonus = m[2] && /^\d{2}$/.test(m[2]) ? m[2] : '';
      numbers = bonus ? [...main, bonus] : main;
    }
  } else if (source.key === 'max3d' || source.key === 'max3dpro') {
    const section = nearKy.match(
      /(?:Giải|Giai)\s*Đặc biệt[\s\S]{0,1800}?(?:Các con số|Cac con so|Truyền Hình|Truyen Hinh)/i,
    );
    const raw = section ? section[0] : nearKy;
    rankNumbers = parseMax3DRankMap(raw);
    if (rankNumbers) {
      numbers = [
        ...rankNumbers.special,
        ...rankNumbers.first,
        ...rankNumbers.second,
        ...rankNumbers.third,
      ];
    } else {
      numbers = parseDigitsAsTriples(raw).slice(0, 120);
    }
  }

  let numberSets = [];
  if (source.key === 'max3dpro' && numbers.length) {
    // Max 3D Pro: 2개 3자리 번호가 한 세트인 경우가 많아 set 단위 보존
    for (let i = 0; i < numbers.length; i += 2) {
      const one = numbers[i];
      const two = numbers[i + 1];
      if (one && two) numberSets.push([one, two]);
      else if (one) numberSets.push([one]);
    }
  }

  return {
    draw_date: drawDate,
    ky,
    ky_raw: kyMatch ? kyMatch[0].trim().slice(0, 160) : '',
    draw_numbers: numbers,
    rank_numbers: rankNumbers,
    draw_number_sets: numberSets,
    bonus_number: bonus,
  };
}

async function crawlOfficialDrawRowsForMonth(source, fromIso, toIso) {
  if (!source.official_list_url) return [];
  const listHtml = await fetchHtml(source.official_list_url);
  const detailLinks = extractOfficialDetailLinks(listHtml, source.key);
  const rows = [];

  for (const link of detailLinks) {
    try {
      const detailHtml = await fetchHtml(link);
      const parsed = parseOfficialDrawDetail(detailHtml, source);
      const iso = coerceDrawDateForRow(parsed.draw_date || '', []);
      if (!iso || iso < fromIso || iso > toIso) continue;
      if (!Array.isArray(parsed.draw_numbers) || parsed.draw_numbers.length === 0) continue;
      if (!(typeof parsed.ky === 'number' && Number.isFinite(parsed.ky) && parsed.ky > 0)) continue;

      const mainNumbers = source.key === 'power655' ? parsed.draw_numbers.slice(0, 6) : [];
      const bonusNumber =
        source.key === 'power655'
          ? parsed.bonus_number || (parsed.draw_numbers.length > 6 ? parsed.draw_numbers[6] : '')
          : '';
      const drawNumberSets =
        source.key === 'max3dpro' && Array.isArray(parsed.draw_number_sets) && parsed.draw_number_sets.length
          ? parsed.draw_number_sets
          : parsed.draw_numbers.length
            ? [parsed.draw_numbers]
            : [];

      rows.push({
        draw_date: iso,
        result_type: source.key,
        region_key: '',
        province: '',
        source: SOURCE,
        source_url: link,
        prizes: emptyPrizes(),
        draw_numbers: parsed.draw_numbers,
        draw_number_sets: drawNumberSets,
        metadata: {
          parser: 'vietlott-official-monthly-v1',
          display_name: source.name,
          ky: parsed.ky,
          ...(parsed.ky_raw ? { ky_raw: parsed.ky_raw } : {}),
          ...(mainNumbers.length ? { main_numbers: mainNumbers } : {}),
          ...(bonusNumber ? { bonus_number: bonusNumber } : {}),
          ...(parsed.rank_numbers ? { rank_numbers: parsed.rank_numbers } : {}),
          ...(source.key === 'max3dpro' ? { pair_size: 2 } : {}),
          official_list_url: source.official_list_url,
        },
      });
    } catch (e) {
      console.warn(`[minhngoc] official detail failed (${source.key}): ${e.message}`);
    }
  }

  return rows;
}

function datedUrl(regionKey, isoDate) {
  const slug = REGION_PATH[regionKey];
  const [y, m, d] = isoDate.split('-');
  const ddmmyyyy = `${d}-${m}-${y}`;
  return `https://www.minhngoc.net.vn/free/ket-qua-xo-so/${slug}/${ddmmyyyy}.html`;
}

function vnTodayIso() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = fmt.formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

/** @yields yyyy-mm-dd, Asia/Ho_Chi_Minh 캘린더 기준 연속 증가 */
function* eachDateInclusiveVn(fromIso, toIso) {
  let cur = fromIso;
  for (;;) {
    yield cur;
    if (cur >= toIso) break;
    const next = new Date(`${cur}T12:00:00+07:00`);
    next.setDate(next.getDate() + 1);
    const y = next.getFullYear();
    const m = String(next.getMonth() + 1).padStart(2, '0');
    const d = String(next.getDate()).padStart(2, '0');
    cur = `${y}-${m}-${d}`;
  }
}

async function fetchTraditionalForDate(isoDate, delayMs) {
  const out = [];
  const tasks = [
    {
      key: 'south',
      getHtml: () => fetchHtml(datedUrl('south', isoDate)),
      parse: (html) => parseSouthernCentralDated(html, 'south', isoDate, datedUrl('south', isoDate)),
    },
    {
      key: 'central',
      getHtml: () => fetchHtml(datedUrl('central', isoDate)),
      parse: (html) =>
        parseSouthernCentralDated(html, 'central', isoDate, datedUrl('central', isoDate)),
    },
    {
      key: 'north',
      getHtml: () => fetchHtml(datedUrl('north', isoDate)),
      parse: (html) => parseNorthDated(html, isoDate, datedUrl('north', isoDate)),
    },
  ];
  for (const t of tasks) {
    try {
      const html = await t.getHtml();
      out.push(...t.parse(html));
    } catch (e) {
      console.warn(`[minhngoc] skip ${isoDate} ${t.key}: ${e.message}`);
    }
    if (delayMs > 0) await sleep(delayMs);
  }
  return out;
}

async function crawlLatestTraditional(delayMs) {
  const rows = [];
  const today = vnTodayIso();
  for (const key of /** @type {const} */ (['south', 'central', 'north'])) {
    try {
      const url = LIVE_URLS[key];
      const html = await fetchHtml(url);
      if (key === 'north') rows.push(...parseNorthLive(html, url, today));
      else rows.push(...parseSouthernCentralLive(html, key, url, today));
    } catch (e) {
      console.warn(`[minhngoc] live ${key} failed: ${e.message}`);
    }
    if (delayMs > 0) await sleep(delayMs);
  }
  const datedFallback = await fetchTraditionalForDate(today, delayMs);
  const byKey = new Set(rows.map((r) => `${r.draw_date}|${r.region_key}|${r.province}`));
  for (const r of datedFallback) {
    const k = `${r.draw_date}|${r.region_key}|${r.province}`;
    if (!byKey.has(k)) {
      rows.push(r);
      byKey.add(k);
    }
  }
  return rows;
}

async function saveResultsToSupabase(results, batchSize) {
  async function isDuplicateDrawResult(row) {
    if (!row || row.result_type === 'traditional') return false;
    let q = supabaseAdmin
      .from('lottery_results')
      .select('id, metadata, draw_numbers')
      .eq('result_type', row.result_type)
      .eq('region_key', '')
      .eq('province', '')
      .limit(1);

    const ky =
      row.metadata && typeof row.metadata === 'object' && typeof row.metadata.ky !== 'undefined'
        ? row.metadata.ky
        : null;

    if (ky != null && String(ky).trim()) {
      q = q.contains('metadata', { ky: String(ky) });
    } else {
      q = q.eq('draw_date', row.draw_date).contains('draw_numbers', row.draw_numbers || []);
    }

    const { data, error } = await q.maybeSingle();
    if (error) {
      console.warn(`[minhngoc] duplicate-check failed (${row.result_type}): ${error.message}`);
      return false;
    }
    return !!data;
  }

  const size = Math.max(1, batchSize || 200);
  for (let i = 0; i < results.length; i += size) {
    const chunk = results.slice(i, i + size).filter((r) => {
      const ok = r && r.draw_date && ISO_DATE_RE.test(String(r.draw_date));
      if (!ok) {
        console.warn(
          `[minhngoc] skip upsert (invalid draw_date): result_type=${r?.result_type} region=${r?.region_key}`,
        );
      }
      return ok;
    });
    const deduped = [];
    for (const row of chunk) {
      // 동일 실행 내 중복도 함께 방지
      const key = `${row.result_type}|${row.draw_date}|${JSON.stringify(row.draw_numbers || [])}|${
        row?.metadata?.ky ?? '-'
      }`;
      if (deduped.some((d) => `${d.result_type}|${d.draw_date}|${JSON.stringify(d.draw_numbers || [])}|${d?.metadata?.ky ?? '-'}` === key)) {
        continue;
      }
      // DB 기존 회차/결과 중복 방지
      // eslint-disable-next-line no-await-in-loop
      const dup = await isDuplicateDrawResult(row);
      if (dup) continue;
      deduped.push(row);
    }
    if (!deduped.length) continue;
    const { error } = await supabaseAdmin.from('lottery_results').upsert(deduped, {
      onConflict: 'draw_date,result_type,region_key,province',
    });
    if (error) throw error;
  }
}

function readCliArgs() {
  const argv = process.argv.slice(2);
  const has = (f) => argv.includes(f);
  const get = (name) => {
    const i = argv.indexOf(name);
    if (i === -1 || i + 1 >= argv.length) return '';
    return argv[i + 1];
  };
  return {
    historical: has('--historical') || process.env.LOTTERY_HISTORICAL === '1',
    from: get('--from') || process.env.LOTTERY_FROM || '',
    to: get('--to') || process.env.LOTTERY_TO || '',
    delayMs: Number(process.env.LOTTERY_DELAY_MS || 400),
    batch: Number(process.env.LOTTERY_BATCH || 200),
  };
}

async function runCrawlerJob() {
  const { historical, from, to, delayMs, batch } = readCliArgs();
  const results = [];

  if (historical) {
    const fromIso = normalizeDateFragment(from) || '2018-01-01';
    const toIso = normalizeDateFragment(to) || vnTodayIso();
    let n = 0;
    for (const iso of eachDateInclusiveVn(fromIso, toIso)) {
      n += 1;
      const chunk = await fetchTraditionalForDate(iso, delayMs);
      results.push(...chunk);
      if (n % 10 === 0) console.log(`[minhngoc] historical ${iso} … rows+${chunk.length} (total ${results.length})`);
    }
  } else {
    results.push(...(await crawlLatestTraditional(delayMs)));
  }

  /**
   * 추첨식: 현재 시스템(Asia/Ho_Chi_Minh) 년월 전체를 날짜별로 수집(upsert).
   * keno/max3d/max3dpro 공백 문제를 피하려고 월 범위 전부를 채운다.
   */
  const { from: drawFrom, to: drawTo } = currentMonthRangeVn();
  const monthlyDrawSources = DRAW_SOURCES.filter((s) => s.key !== 'keno');
  for (const src of monthlyDrawSources) {
    try {
      const chunk = await crawlOfficialDrawRowsForMonth(src, drawFrom, drawTo);
      results.push(...chunk);
    } catch (e) {
      console.warn(`[minhngoc] draw monthly failed (${src.key}): ${e.message}`);
    }
    if (delayMs > 0) await sleep(delayMs);
  }

  await saveResultsToSupabase(results, batch);
  return results;
}

module.exports = {
  crawlLatestTraditional,
  fetchTraditionalForDate,
  crawlDrawLottery,
  parseVietlottKy,
  saveResultsToSupabase,
  runCrawlerJob,
  vnTodayIso,
};
