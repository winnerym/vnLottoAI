const path = require('path');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
/** anon 키로는 lottery_results RLS 에 쓰기 불가 → 서비스 역할 키만 사용 */
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error(
    'Supabase: EXPO_PUBLIC_SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 필요합니다. ' +
      'anon 키(EXPO_PUBLIC_SUPABASE_ANON_KEY)로 Upsert 할 수 없습니다(RLS 정책). ' +
      'Dashboard → Project Settings → API → service_role 키를 scripts/.env 또는 루트 .env 에 넣으세요.',
  );
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

module.exports = { supabaseAdmin };
