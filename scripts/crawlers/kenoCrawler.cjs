const axios = require('axios');
const cheerio = require('cheerio');
const { supabaseAdmin } = require('../lib/supabaseAdminClient.cjs');

const SOURCE = 'vietlott.vn';
const KENO_LIST_URL = 'https://vietlott.vn/vi/trung-thuong/ket-qua-trung-thuong/winning-number-keno';

function normalizeDateFragment(input) {
  if (!input) return '';
  const raw = String(input).trim();
  const ymd = raw.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) return `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
  const dmy = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (!dmy) return '';
  return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
}

async function fetchHtml(url) {
  const { data } = await axios.get(url, {
    timeout: 20000,
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
    },
  });
  return data;
}

function cleanPageText(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildAbsoluteUrl(href) {
  if (!href) return '';
  const raw = String(href).trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return `https://vietlott.vn${raw}`;
  return `https://vietlott.vn/${raw.replace(/^\/+/, '')}`;
}

function extractLatestKenoDetailUrl(listHtml) {
  const $ = cheerio.load(listHtml);
  const links = [];
  $('a[href]').each((_, el) => {
    const h = ($(el).attr('href') || '').trim();
    if (!/view-detail-keno-result\?id=\d+/i.test(h)) return;
    const abs = buildAbsoluteUrl(h);
    if (!abs) return;
    if (!links.includes(abs)) links.push(abs);
  });
  return links[0] || '';
}

function parseKenoDetail(detailHtml) {
  const text = cleanPageText(detailHtml);

  const kyMatch = text.match(/#(\d{4,8})\s+/);
  const ky = kyMatch ? kyMatch[1] : '';
  const kyAnchor = ky ? text.indexOf(`#${ky}`) : -1;
  const nearKy =
    kyAnchor >= 0
      ? text.slice(Math.max(0, kyAnchor - 140), kyAnchor + 260)
      : text.slice(0, 900);
  const dateRaw =
    nearKy.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/)?.[1] ||
    text.match(/(?:Ngày quay|ngày)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/i)?.[1] ||
    '';
  const drawDate = normalizeDateFragment(dateRaw);

  const seqMatch = ky
    ? text.match(new RegExp(`#${ky}\\s+((?:\\d{2}\\s+){19}\\d{2})`))
    : text.match(/((?:\d{2}\s+){19}\d{2})/);
  const numbers = (seqMatch?.[1] || '')
    .trim()
    .split(/\s+/)
    .map((n) => n.replace(/[^\d]/g, '').trim())
    .filter((n) => /^\d{2}$/.test(n))
    .slice(0, 20);

  const big = text.match(/(?:LỚN|LON|Big)\s*(\d{1,2})/i)?.[1] || '';
  const small = text.match(/(?:NHỎ|NHO|Small)\s*(\d{1,2})/i)?.[1] || '';

  return {
    draw_date: drawDate,
    ky,
    ky_raw: kyMatch ? kyMatch[0].trim().slice(0, 120) : '',
    draw_numbers: numbers,
    big_small: {
      ...(big ? { big: Number(big) } : {}),
      ...(small ? { small: Number(small) } : {}),
    },
  };
}

function buildKenoRow(parsed, sourceUrl) {
  return {
    draw_date: parsed.draw_date,
    result_type: 'keno',
    region_key: '',
    province: '',
    source: SOURCE,
    source_url: sourceUrl,
    prizes: {},
    draw_numbers: parsed.draw_numbers,
    draw_number_sets: parsed.draw_numbers.length ? [parsed.draw_numbers] : [],
    metadata: {
      parser: 'vietlott-keno-light-v1',
      ...(parsed.ky ? { ky: parsed.ky } : {}),
      ...(parsed.ky_raw ? { ky_raw: parsed.ky_raw } : {}),
      ...(Object.keys(parsed.big_small || {}).length ? { big_small: parsed.big_small } : {}),
      list_url: KENO_LIST_URL,
    },
  };
}

async function runKenoCrawlerJob() {
  const listHtml = await fetchHtml(KENO_LIST_URL);
  const detailUrl = extractLatestKenoDetailUrl(listHtml);
  if (!detailUrl) throw new Error('Keno 상세 링크를 찾지 못했습니다.');

  const detailHtml = await fetchHtml(detailUrl);
  const parsed = parseKenoDetail(detailHtml);
  if (!parsed.draw_date) throw new Error('Keno 날짜 파싱 실패');
  if (!parsed.ky) throw new Error('Keno 회차 파싱 실패');
  if (!Array.isArray(parsed.draw_numbers) || parsed.draw_numbers.length !== 20) {
    throw new Error(`Keno 번호 파싱 실패(개수=${parsed.draw_numbers?.length || 0})`);
  }

  const row = buildKenoRow(parsed, detailUrl);
  // 저장 전 중복 체크: 같은 회차가 이미 있으면 skip
  {
    const { data, error } = await supabaseAdmin
      .from('lottery_results')
      .select('id')
      .eq('result_type', 'keno')
      .eq('region_key', '')
      .eq('province', '')
      .contains('metadata', { ky: parsed.ky })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (data) {
      return row;
    }
  }
  const { error } = await supabaseAdmin.from('lottery_results').upsert([row], {
    onConflict: 'draw_date,result_type,region_key,province',
  });
  if (error) throw error;
  return row;
}

module.exports = {
  runKenoCrawlerJob,
};
