import type { SupabaseClient } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';

export type UserProfileDemographics = {
  gender: string | null;
  /** YYYY-MM-DD */
  birthDate: string | null;
};

export type DreamDemographicsGender = 'male' | 'female' | 'other';

/** 꿈해몽 맞춤용 — 성별(male|female|other) + 생일 둘 다 있을 때만 완료로 본다. */
export function profileHasCompleteDreamDemographics(d: UserProfileDemographics | null): boolean {
  if (!d?.birthDate) return false;
  const g = (d.gender || '').toLowerCase();
  return g === 'male' || g === 'female' || g === 'other';
}

/**
 * 꿈해몽 화면 최초 진입 등 — auth 기준으로 `user_profile` 1행 upsert (이메일·표시명·아바타).
 * gender/birth_date 는 건드리지 않음(기존 값 유지).
 */
export async function ensureUserProfileOnDreamEntry(client: SupabaseClient, user: User): Promise<void> {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const displayName =
    typeof meta?.full_name === 'string'
      ? meta.full_name.trim()
      : typeof meta?.name === 'string'
        ? meta.name.trim()
        : null;
  const avatarUrl =
    typeof meta?.avatar_url === 'string'
      ? meta.avatar_url.trim()
      : typeof meta?.picture === 'string'
        ? meta.picture.trim()
        : null;
  const profileEmail = user.email?.trim() || null;

  const { error } = await client.from('user_profile').upsert(
    {
      user_id: user.id,
      profile_email: profileEmail,
      display_name: displayName || null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );

  if (error && __DEV__) {
    console.warn('[user_profile] ensureUserProfileOnDreamEntry:', error.message);
  }
}

/**
 * 꿈해몽 프롬프트용 — `user_profile` 의 gender, birth_date 조회.
 */
export async function fetchUserProfileDemographics(
  client: SupabaseClient,
  userId: string,
): Promise<UserProfileDemographics | null> {
  const uid = typeof userId === 'string' ? userId.trim() : '';
  if (!uid) return null;

  const { data, error } = await client
    .from('user_profile')
    .select('gender, birth_date')
    .eq('user_id', uid)
    .maybeSingle();

  if (error) {
    if (__DEV__) console.warn('[user_profile] fetchUserProfileDemographics:', error.message);
    return null;
  }
  if (!data) return null;

  const genderRaw = typeof data.gender === 'string' ? data.gender.trim().toLowerCase() : '';
  const gender =
    genderRaw === 'male' || genderRaw === 'female' || genderRaw === 'other' || genderRaw === 'unspecified'
      ? genderRaw
      : 'unspecified';

  let birthDate: string | null = null;
  const raw = data.birth_date;
  if (typeof raw === 'string') {
    const m = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) birthDate = m[1];
  }

  return { gender, birthDate };
}

export async function upsertDreamDemographics(
  client: SupabaseClient,
  userId: string,
  params: { gender: DreamDemographicsGender; birthDate: string },
): Promise<{ ok: true } | { ok: false; message: string }> {
  const uid = typeof userId === 'string' ? userId.trim() : '';
  if (!uid) return { ok: false, message: '로그인이 필요합니다.' };
  const g = params.gender;
  if (g !== 'male' && g !== 'female' && g !== 'other') {
    return { ok: false, message: '성별 값이 올바르지 않습니다.' };
  }
  const bd = String(params.birthDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) {
    return { ok: false, message: '생년월일 형식(YYYY-MM-DD)이 올바르지 않습니다.' };
  }

  const { error } = await client.from('user_profile').upsert(
    {
      user_id: uid,
      gender: g,
      birth_date: bd,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    return { ok: false, message: error.message || '프로필 저장에 실패했습니다.' };
  }
  return { ok: true };
}
