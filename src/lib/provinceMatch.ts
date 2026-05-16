export type RegionKey = 'north' | 'central' | 'south';

function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/\p{M}/gu, '');
}

export function slugifyProvinceName(raw: string): string {
  return stripDiacritics(String(raw ?? ''))
    .replace(/\./g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function canonicalRegion(raw: string): RegionKey | 'any' | null {
  const t = slugifyProvinceName(String(raw ?? '').replace(/_/g, '-'));
  if (!t) return 'any';
  if (t === 'north' || t === 'mien bac' || t === 'mien-bac') return 'north';
  if (t === 'central' || t === 'mien trung' || t === 'mien-trung') return 'central';
  if (t === 'south' || t === 'mien nam' || t === 'mien-nam') return 'south';
  return null;
}

export function traditionalRowMatchesProvince(
  row: { region_key: string; province: string | null },
  selectedRegion: RegionKey,
  selectedProvinceLabel: string,
): boolean {
  const rk = canonicalRegion(row.region_key);
  if (rk === null) return false;
  if (rk !== 'any' && rk !== selectedRegion) return false;

  const dbProvince = String(row.province ?? '').trim();
  if (selectedRegion === 'north') {
    if (!dbProvince) return true;
  } else if (!dbProvince) {
    return false;
  }

  return slugifyProvinceName(dbProvince) === slugifyProvinceName(selectedProvinceLabel);
}

/** DB `region_key` 가 해당 miền(북·중·남)과 일치하는 전통복권 행인지 */
export function traditionalRowMatchesMien(row: { region_key: string }, mien: RegionKey): boolean {
  const rk = slugifyProvinceName(String(row.region_key || '').replace(/_/g, '-'));
  if (!rk) return false;
  if (mien === 'south') return rk === 'south' || rk === 'mien nam' || rk === 'mien-nam';
  if (mien === 'central')
    return rk === 'central' || rk === 'mien trung' || rk === 'mien-trung';
  return rk === 'north' || rk === 'mien bac' || rk === 'mien-bac';
}

