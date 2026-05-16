import type { Session } from '@supabase/supabase-js';
import type { RegionKey } from './provinceMatch';
import { supabase } from './supabase';

export type SearchHistoryRow = {
  device_id: string;
  user_id: string | null;
  region_key: RegionKey;
  region_label: string | null;
  province: string;
  has_draw_lottery: boolean;
  selected_lotteries: string[] | null;
  updated_at?: string;
};

type UpsertInput = {
  deviceId: string;
  regionKey: RegionKey;
  regionLabel: string;
  province: string;
  hasDrawLottery: boolean;
  selectedLotteries: string[];
};

export async function upsertSearchHistoryRow(input: UpsertInput) {
  const user = (await supabase.auth.getSession()).data.session?.user;
  return await supabase.from('search_history').upsert(
    {
      device_id: input.deviceId,
      user_id: user?.id ?? null,
      region_key: input.regionKey,
      region_label: input.regionLabel,
      province: input.province,
      has_draw_lottery: input.hasDrawLottery,
      selected_lotteries: input.selectedLotteries,
    },
    { onConflict: 'device_id' },
  );
}

export async function linkSearchHistoryFromDevice(deviceId: string) {
  const user = (await supabase.auth.getSession()).data.session?.user;
  if (!user?.id) return { error: null };
  return await supabase
    .from('search_history')
    .update({ user_id: user.id })
    .eq('device_id', deviceId)
    .is('user_id', null);
}

export async function fetchLatestSearchHistory(session: Session | null, deviceId: string) {
  let q = supabase
    .from('search_history')
    .select(
      'device_id,user_id,region_key,region_label,province,has_draw_lottery,selected_lotteries,updated_at',
    )
    .order('updated_at', { ascending: false })
    .limit(1);

  if (session?.user?.id) q = q.eq('user_id', session.user.id);
  else q = q.eq('device_id', deviceId);

  const { data, error } = await q.maybeSingle<SearchHistoryRow>();
  if (error) throw error;
  return data ?? null;
}

export function normalizeSearchHistorySelections(
  row: SearchHistoryRow,
  provinces: Record<RegionKey, string[]>,
  lotteries: string[],
): { region: RegionKey; province: string; lotteries: string[] } | null {
  const region = row.region_key;
  if (!region || !provinces[region]) return null;
  const province = provinces[region].includes(row.province) ? row.province : provinces[region][0];
  const selected = Array.isArray(row.selected_lotteries)
    ? row.selected_lotteries.filter((x) => lotteries.includes(x))
    : [];
  return { region, province, lotteries: selected };
}

