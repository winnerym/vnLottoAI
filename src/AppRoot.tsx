import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Animated,
  Alert,
  Image,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  createElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  slugifyProvinceName,
  traditionalRowMatchesMien,
  traditionalRowMatchesProvince,
  type RegionKey,
} from './lib/provinceMatch';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import {
  getOAuthRedirectTo,
  googleAndroidClientId,
  googleWebClientId,
  isLikelyJwtAccessToken,
  sanitizeStoredAuthSession,
  supabase,
} from './lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  dreamKindsForFortuneScreen,
  dreamLotteryOptionsForFortuneScreen,
  dreamRevealTotal,
  generateLuckyNumbersFromDream,
  type DreamLotteryKind,
  type LuckyNumberResponse,
} from './lib/dreamFortune';
import { insertDreamRecord } from './lib/dreamsRepository';
import {
  DREAM_FORTUNE_MIN_LOADING_MS,
  delay,
  goldenBellCountAfterSuccess,
  isMilestoneRewardRequest,
  loadGoldenBellCount,
  saveGoldenBellCount,
} from './lib/goldenBellReward';
import { LuckRedGradientBall } from './components/LuckRedGradientBall';
import { DreamDemographicsModal } from './components/DreamDemographicsModal';
import { AdmobTestBanner } from './components/AdmobTestBanner';
import { LotteryResultBannerAd } from './components/LotteryResultBannerAd';
import { ResultAdBannerSlot } from './components/ResultAdBannerSlot';
import { initMobileAds } from './lib/initMobileAds';
import { GLASS_BUTTON } from './theme/glassButton';
import { GLASS_PANEL, glassWebBackdropStyle } from './theme/glassPanel';
import { SEMI, semiCardShadow } from './theme/semiDarkTheme';
import {
  AppHeaderBrand,
  getAppHeaderScrollContentPaddingTop,
  getAppHeaderScrollContentPaddingTopWelcome,
} from './components/AppHeaderBrand';
import { injectMysticCssVariables } from './theme/mysticWebCss';
import {
  ensureUserProfileOnDreamEntry,
  fetchUserProfileDemographics,
  profileHasCompleteDreamDemographics,
  upsertDreamDemographics,
  type DreamDemographicsGender,
} from './lib/userProfileRepository';
import { getOrCreateDeviceId } from './lib/deviceId';
import {
  fetchLatestSearchHistory,
  linkSearchHistoryFromDevice,
  normalizeSearchHistorySelections,
  upsertSearchHistoryRow,
} from './lib/searchHistory';
import {
  formatLocalIsoYmd,
  isoToDdMmYyyy,
  normalizeUserOrApiDateToIso,
  parseIsoToLocalDate,
  vnTodayIso,
} from './lib/lotteryDateFormat';
import { DreamAnalysisScreen } from './screens/DreamAnalysisScreen';
import { MyDreamJournalScreen } from './screens/MyDreamJournalScreen';
import { DrawLotteryHistoryScreen } from './screens/DrawLotteryHistoryScreen';
import { UserAccountScreen } from './screens/UserAccountScreen';
import { AppFloatingTabDock } from './navigation/AppFloatingTabDock';
import { CollapsibleStickyBar } from './components/CollapsibleScrollHeader';
import { useFloatingTabBarScroll } from './hooks/useFloatingTabBarScroll';
import { RESULT_SCREEN_CHROME, WELCOME_SCREEN_CHROME } from './navigation/resultScreenChrome';
import { FadeSlideIn } from './components/ui/FadeSlideIn';
import { GlassCard } from './components/ui/GlassCard';
import { GlassPanel } from './components/ui/GlassPanel';
import { GlassButton } from './components/GlassButton';
import { GoldGradientCtaButton } from './components/GoldGradientCtaButton';
import {
  GoldGradientSurface,
  glassChipActiveTextStyle,
  glassChipIdleTextStyle,
  goldGradientActiveTextStyle,
} from './components/GoldGradientSurface';
import { NavyGradientSegmentTabs } from './components/NavyGradientSegmentTabs';
import {
  NavyGradientSelectChip,
} from './components/NavyGradientSelectChip';
import { MODERN_SPACE } from './theme/modernLayout';
import { LoginBottomSheet } from './components/LoginBottomSheet';
import { TraditionalHistoryCheckBottomSheet } from './components/TraditionalHistoryCheckBottomSheet';
import { VietlottSearchBottomSheet } from './components/vietlott/VietlottSearchBottomSheet';
import { fetchVietlottSearchHit } from './lib/vietlottSearchMatch';
import type { VietlottGameKey, VietlottSearchPayload } from './lib/vietlottSearchConfig';
import { loginComingSoonApple, loginComingSoonZalo } from './screens/LoginScreen';
import type { PrizeDisplayMode } from './lib/prizeTailFormat';
import { formatBallWithMode, formatPrizeValueWithMode } from './lib/prizeTailFormat';
import {
  sanitizeTraditionalHistorySixInput,
  type TraditionalHistoryScanRow,
} from './lib/traditionalUserHistoryMatch';
import {
  searchSixDigitInDrawHistory,
  rowsToDrawRecords,
  TRADITIONAL_QUICK_SEARCH_MOCK,
  type QuickSearchListItem,
  type TraditionalDrawRecord,
} from './lib/traditionalQuickSearch';
import { appStyles as styles } from './styles/appStyles';
type LotteryResultType =
  | 'traditional'
  | 'mega645'
  | 'power655'
  | 'keno'
  | 'max3d'
  | 'max3dpro';
type LotteryResultRow = {
  id: number;
  draw_date: string;
  result_type: LotteryResultType;
  region_key: string;
  province: string;
  prizes: Record<string, unknown>;
  draw_numbers: string[];
  /** Supabase JSON: [["01","02"], ...] 또는 비어 있으면 draw_numbers 사용 */
  draw_number_sets?: unknown;
  metadata?: unknown;
  source: string;
  source_url: string;
};

/** DB metadata.ky — 없으면 표시용 '-' */
function formatDrawResultKy(metadata: unknown): string {
  if (!metadata || typeof metadata !== 'object') return '-';
  const rec = metadata as Record<string, unknown>;
  const ky = rec.ky;
  if (typeof ky === 'number' && Number.isFinite(ky)) return String(ky);
  if (typeof ky === 'string' && ky.trim()) return ky.trim();
  return '-';
}

/** 웹에서는 RN `Alert`가 뜨지 않는 경우가 있어 `window.alert`로 폴백 */
function showCrossPlatformAlert(title: string, message: string) {
  const body = `${title}\n\n${message}`;
  const run = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.alert(body);
      return;
    }
    Alert.alert(title, message);
  };
  setTimeout(run, 0);
}

type TraditionalBrowseScope = 'province' | 'region';

const REGIONS: { key: RegionKey; ko: string; vi: string }[] = [
  { key: 'north', ko: 'Miền Bắc (북부)', vi: 'Bac Bo' },
  { key: 'central', ko: 'Miền Trung (중부)', vi: 'Trung Bo' },
  { key: 'south', ko: 'Miền Nam (남부)', vi: 'Nam Bo' },
];

/** 구독 화면 지역 칩: 괄호 안 비베트남 표기 제거 후 베트남어만 한 줄 */
function regionChipVietnameseLabel(primaryKo: string): string {
  return primaryKo.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

/** Minh Ngọc/DB `province` 표기와 맞춘 베트남어 성명(성조 포함) */
const PROVINCES: Record<RegionKey, string[]> = {
  north: ['Hà Nội', 'Quảng Ninh', 'Bắc Ninh', 'Hải Phòng', 'Nam Định', 'Thái Bình'],
  central: [
    'Đà Nẵng',
    'Quảng Bình',
    'Quảng Trị',
    'Thừa Thiên Huế',
    'Quảng Nam',
    'Quảng Ngãi',
    'Bình Định',
    'Phú Yên',
    'Khánh Hòa',
    'Ninh Thuận',
    'Đắk Lắk',
    'Đắk Nông',
    'Gia Lai',
    'Kon Tum',
  ],
  south: [
    'TP. HCM',
    'Đồng Tháp',
    'Cà Mau',
    'Bến Tre',
    'Vũng Tàu',
    'Bạc Liêu',
    'Đồng Nai',
    'Cần Thơ',
    'Sóc Trăng',
    'Tây Ninh',
    'An Giang',
    'Bình Thuận',
    'Vĩnh Long',
    'Bình Dương',
    'Trà Vinh',
    'Long An',
    'Hậu Giang',
    'Bình Phước',
    'Tiền Giang',
    'Kiên Giang',
    'Đà Lạt',
  ],
};

const LOTTERIES = ['Mega 6/45', 'Power 6/55', 'Keno', 'Max 3D', 'Max 3D Pro']; // dreamFortune SUBSCRIPTION_DRAW_LABEL_TO_DREAM_KIND 와 라벨 동기화
const LAST_SELECTION_KEY = 'vnlotto:last-selection';
const AUTH_RESUME_KEY = 'vnlotto:auth-resume';
const AUTH_RESUME_WEB_KEY = 'vnlotto:auth-resume-web';

const PRIZE_DISPLAY_SEGMENTS: { key: PrizeDisplayMode; label: string }[] = [
  { key: 'full', label: 'Đầy đủ' },
  { key: 'lo2', label: '2 số' },
  { key: 'lo3', label: '3 số' },
];

const PRIZE_FIELDS: { key: string; label: string }[] = [
  { key: 'giai8', label: 'Giai 8 (8등)' },
  { key: 'giai7', label: 'Giai 7 (7등)' },
  { key: 'giai6', label: 'Giai 6 (6등)' },
  { key: 'giai5', label: 'Giai 5 (5등)' },
  { key: 'giai4', label: 'Giai 4 (4등)' },
  { key: 'giai3', label: 'Giai 3 (3등)' },
  { key: 'giai2', label: 'Giai 2 (2등)' },
  { key: 'giai1', label: 'Giai 1 (1등)' },
  { key: 'giaiDb', label: 'Giai Dac Biet (특등)' },
];
const PRIZE_SHORT_LABEL: Record<string, string> = {
  giaiDb: 'GĐB',
  giai1: 'G1',
  giai2: 'G2',
  giai3: 'G3',
  giai4: 'G4',
  giai5: 'G5',
  giai6: 'G6',
  giai7: 'G7',
  giai8: 'G8',
};

/** 등수별 번호를 한 줄에 최대 3개까지 보이도록 줄 단위로 나눔(마지막 줄만 1~2개일 수 있음). */
function chunkPrizeTokens(tokens: string[]): string[][] {
  if (tokens.length === 0) return [];
  const rows: string[][] = [];
  for (let i = 0; i < tokens.length; i += 3) {
    rows.push(tokens.slice(i, i + 3));
  }
  return rows;
}

const LOTTERY_TYPE_MAP: Record<string, LotteryResultType> = {
  'Mega 6/45': 'mega645',
  'Power 6/55': 'power655',
  Keno: 'keno',
  'Max 3D': 'max3d',
  'Max 3D Pro': 'max3dpro',
};
/** Vietlott 등 추첨식 — 결과 화면에서는 캘린더와 무관하게 베트남 기준 오늘 일자로 조회 */
const DRAW_LOTTERY_RESULT_TYPES: LotteryResultType[] = [
  'mega645',
  'power655',
  'keno',
  'max3d',
  'max3dpro',
];

/** 웹: 추첨일 바텀시트 안의 date 입력 스타일 */
const webDatePickerSheetInputStyle: CSSProperties = {
  width: '100%',
  minHeight: 48,
  fontSize: 18,
  fontWeight: 700,
  padding: '12px 14px',
  boxSizing: 'border-box',
  borderRadius: 12,
  border: `1px solid ${GLASS_PANEL.borderHairline}`,
  backgroundColor: GLASS_BUTTON.inputBg,
  color: SEMI.bodyText,
  ...glassWebBackdropStyle,
};

const LOTTERY_ICON_MAP: Record<string, string> = {
  'Mega 6/45': 'https://media.vietlott.vn//main/06.2018/cms/game/mega-645_full-color_cut-copy.png',
  'Power 6/55': 'https://media.vietlott.vn//main/06.2018/cms/game/Power655.png',
  Keno: 'https://media.vietlott.vn//main/06.2018/cms/game/keno.png',
  'Max 3D': 'https://media.vietlott.vn//main/04.2019/bcc/game/thumbnail_max3d-01.jpg',
  'Max 3D Pro': 'https://media.vietlott.vn//main/logo/logomax3dpro.png',
};

type LastSelection = {
  regionKey: RegionKey;
  province: string;
  lotteries: string[];
};

type AuthResumeState = {
  /** OAuth 복귀 후 열 화면 */
  currentScreen: 'dream' | 'result' | 'user';
  dreamInput: string;
  luckyResult: LuckyNumberResponse | null;
};

export type AppRootInitialScreen =
  | 'welcome'
  | 'result'
  | 'dream'
  | 'dreamJournal'
  | 'vietlottHistory'
  | 'user';

type AppRootProps = {
  /** 스플래시 종료 후 첫 화면 (기본 welcome) */
  initialScreen?: AppRootInitialScreen;
};

export function AppRoot({ initialScreen = 'welcome' }: AppRootProps) {
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const resultScrollPaddingTop = useMemo(
    () => getAppHeaderScrollContentPaddingTop(viewportHeight),
    [viewportHeight],
  );
  const welcomeScrollPaddingTop = useMemo(
    () => getAppHeaderScrollContentPaddingTopWelcome(viewportHeight),
    [viewportHeight],
  );
  const [currentScreen, setCurrentScreen] = useState<AppRootInitialScreen>(initialScreen);
  const [vietlottHistoryInitialLottery, setVietlottHistoryInitialLottery] = useState('Mega 6/45');
  const [selectedRegion, setSelectedRegion] = useState<RegionKey>('south');
  const [selectedProvince, setSelectedProvince] = useState<string>(PROVINCES.south[0]);
  const [selectedLotteries, setSelectedLotteries] = useState<string[]>(['Mega 6/45']);
  const [isSavingHistory, setIsSavingHistory] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [selectedDateInput, setSelectedDateInput] = useState('');
  const [resultDatePickerOpen, setResultDatePickerOpen] = useState(false);
  /** 결과 화면 전통복권 필터(구독과 별개로 타 miền 확인) */
  const [resultBrowseScope, setResultBrowseScope] = useState<TraditionalBrowseScope>('province');
  const [resultBrowseRegion, setResultBrowseRegion] = useState<RegionKey>('south');
  const [resultBrowseProvince, setResultBrowseProvince] = useState<string>(PROVINCES.south[0]);
  const [provincePickerOpen, setProvincePickerOpen] = useState(false);
  const [lotteryResults, setLotteryResults] = useState<LotteryResultRow[]>([]);
  /** 전통복권 / Vietlott 표시 — Đầy đủ(전체)·끝 2자리·끝 3자리 */
  const [prizeDisplayMode, setPrizeDisplayMode] = useState<PrizeDisplayMode>('full');
  const [resultError, setResultError] = useState('');
  const historyScanGenRef = useRef(0);
  const [historyCheckText, setHistoryCheckText] = useState('');
  const [quickSearchListItems, setQuickSearchListItems] = useState<QuickSearchListItem[]>([]);
  const [quickSearchDrawById, setQuickSearchDrawById] = useState<Record<string, TraditionalDrawRecord>>(
    {},
  );
  const [historyCheckLoading, setHistoryCheckLoading] = useState(false);
  const [historyCheckError, setHistoryCheckError] = useState('');
  const [historyCheckHasRun, setHistoryCheckHasRun] = useState(false);
  const [historyCheckSheetVisible, setHistoryCheckSheetVisible] = useState(false);
  const [vietlottSearchSheetVisible, setVietlottSearchSheetVisible] = useState(false);
  const [vietlottSearchLoading, setVietlottSearchLoading] = useState(false);
  const [vietlottSearchMessage, setVietlottSearchMessage] = useState<string | null>(null);
  const [vietlottSearchOk, setVietlottSearchOk] = useState<boolean | null>(null);
  const onHistoryCheckSixChange = useCallback((text: string) => {
    setHistoryCheckText(sanitizeTraditionalHistorySixInput(text));
  }, []);
  const historyCheckSubmitReady = historyCheckText.length === 6;
  const [dreamInput, setDreamInput] = useState('');
  const [dreamLotteryKind, setDreamLotteryKind] = useState<DreamLotteryKind>('mega645');
  const [dreamImageEnabled, setDreamImageEnabled] = useState(true);
  const [isGeneratingLucky, setIsGeneratingLucky] = useState(false);
  const [luckyResult, setLuckyResult] = useState<LuckyNumberResponse | null>(null);
  const [luckyError, setLuckyError] = useState('');
  const [goldenBellCount, setGoldenBellCount] = useState(0);
  const [fortuneSheetVisible, setFortuneSheetVisible] = useState(false);
  const [fortuneSheetMilestone, setFortuneSheetMilestone] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthBootstrapping, setIsAuthBootstrapping] = useState(true);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [revealedLuckyCount, setRevealedLuckyCount] = useState(0);
  const luckyBallAnimations = useRef(
    Array.from({ length: 12 }, () => new Animated.Value(0)),
  ).current;
  const luckyCardAnimation = useRef(new Animated.Value(0)).current;
  const luckyGlowAnimation = useRef(new Animated.Value(0)).current;
  const [dreamDemographicsModalOpen, setDreamDemographicsModalOpen] = useState(false);
  const [dreamDemographicsSaveBusy, setDreamDemographicsSaveBusy] = useState(false);
  const [journalReturnScreen, setJournalReturnScreen] = useState<'welcome' | 'result' | 'dream'>('dream');
  const [loginReturnScreen, setLoginReturnScreen] = useState<'welcome' | 'result'>('result');
  const [loginSheetOpen, setLoginSheetOpen] = useState(false);
  /** 웹 Google OAuth 후 `restoreAfterAuth`에 넘길 화면 — 로그인 시트를 연 진입점에서 설정 */
  const loginOAuthResumeTargetRef = useRef<'dream' | 'result' | 'user'>('result');
  const pendingDreamUserIdRef = useRef<string | null>(null);
  /**
   * search_history hydrate 가 비동기로 늦게 끝나면 region/province 를 이전 선택으로 덮어,
   * 로또 행 필터/traditionalRows 가 비게 되는 레이스를 막음.
   */
  const preventSearchHistoryOverwritingSelectionsRef = useRef(false);
  /** 동일 조회키(날짜·지역·성) 연속 실행 방지 — 빈 날짜 초기 조회 후 `setSelectedDateInput` 으로 이펙트가 두 번 도는 경우 */
  const lastFetchedResultParamsRef = useRef<string>('');
  /** 환영→결과 진입 시 표시 지역을 구독 선택과 맞출 때 사용 */
  const prevScreenForBrowseRef = useRef(currentScreen);
  /** 구독 저장(또는 저장 실패 후 결과 보기) 시마다 증가 → 결과 메인 스크롤을 맨 위로 */
  const [resultScrollToTopToken, setResultScrollToTopToken] = useState(0);
  const resultMainScrollRef = useRef<InstanceType<typeof ScrollView> | null>(null);
  const resultCollapsibleScrollY = useRef(new Animated.Value(0)).current;
  const welcomeCollapsibleScrollY = useRef(new Animated.Value(0)).current;
  const welcomeMainScrollRef = useRef<Animated.ScrollView | null>(null);

  const floatingTabBarScrollEnabled =
    currentScreen === 'result' ||
    currentScreen === 'welcome' ||
    currentScreen === 'dream' ||
    currentScreen === 'user' ||
    currentScreen === 'dreamJournal';

  const {
    opacity: floatingTabBarOpacity,
    translateY: floatingTabBarTranslateY,
    handleScroll: handleFloatingTabBarScroll,
    showTabBar: showFloatingTabBar,
  } = useFloatingTabBarScroll(floatingTabBarScrollEnabled);

  const onResultMainScrollAnimated = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: resultCollapsibleScrollY } } }], {
        useNativeDriver: false,
        listener: handleFloatingTabBarScroll,
      }),
    [handleFloatingTabBarScroll, resultCollapsibleScrollY],
  );

  const onWelcomeScrollAnimated = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: welcomeCollapsibleScrollY } } }], {
        useNativeDriver: false,
        listener: handleFloatingTabBarScroll,
      }),
    [handleFloatingTabBarScroll, welcomeCollapsibleScrollY],
  );

  const goToSubscriptionSettings = useCallback(() => {
    setSelectedDateInput('');
    lastFetchedResultParamsRef.current = '';
    setCurrentScreen('welcome');
  }, []);

  const isLoggedIn = !!session;
  const loggedInEmail = session?.user?.email || '';
  const refreshGoldenBell = useCallback(async () => {
    const count = await loadGoldenBellCount(session?.user?.id ?? null);
    setGoldenBellCount(count);
  }, [session?.user?.id]);

  const closeFortuneSheet = useCallback(() => {
    setFortuneSheetVisible(false);
    setFortuneSheetMilestone(false);
  }, []);

  const loggedInProfile = useMemo(() => {
    const user = session?.user;
    if (!user) {
      return { displayName: '', email: '', avatarUrl: null as string | null };
    }
    const meta = user.user_metadata as Record<string, unknown> | undefined;
    const fromMeta =
      (typeof meta?.full_name === 'string' && meta.full_name.trim()) ||
      (typeof meta?.name === 'string' && meta.name.trim()) ||
      (typeof meta?.given_name === 'string' && meta.given_name.trim()) ||
      '';
    const email = typeof user.email === 'string' ? user.email : '';
    const displayName =
      fromMeta ||
      (email ? email.split('@')[0] : '') ||
      'Google 사용자';
    const avatarUrlRaw =
      (typeof meta?.avatar_url === 'string' && meta.avatar_url) ||
      (typeof meta?.picture === 'string' && meta.picture) ||
      null;
    return {
      displayName,
      email,
      avatarUrl: avatarUrlRaw,
    };
  }, [session]);

  useEffect(() => {
    injectMysticCssVariables();
  }, []);

  /** 웹 OAuth 팝업이 동일 오리진으로 돌아온 뒤 세션이 잡히면 창을 닫아 부모 탭에서 폴링이 이어지게 함 */
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (!window.opener) return;
    let cancelled = false;
    const run = async () => {
      for (let i = 0; i < 50 && !cancelled; i++) {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          window.setTimeout(() => {
            try {
              window.close();
            } catch {
              /* ignore */
            }
          }, 300);
          return;
        }
        await new Promise<void>((r) => setTimeout(r, 200));
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (currentScreen !== 'dream' || !session?.user) return;
    void ensureUserProfileOnDreamEntry(supabase, session.user);
  }, [currentScreen, session?.user]);

  useEffect(() => {
    if (currentScreen !== 'dream') setDreamDemographicsModalOpen(false);
  }, [currentScreen]);

  useEffect(() => {
    void refreshGoldenBell();
  }, [refreshGoldenBell]);

  useEffect(() => {
    if (currentScreen !== 'dream') {
      closeFortuneSheet();
    }
  }, [currentScreen, closeFortuneSheet]);

  useEffect(() => {
    void initMobileAds().catch((e: unknown) => {
      if (__DEV__) console.warn('[admob] initialize failed:', e);
    });
  }, []);

  const provinceList = useMemo(() => PROVINCES[selectedRegion], [selectedRegion]);

  /** 구독 화면 세부 지역 — 카드 안 가용 너비 기준 열 수(행마다 flex로 균등 분배) */
  const welcomeProvinceGrid = useMemo(() => {
    const gap = 10;
    const horizontalInset = 2 * MODERN_SPACE.screenX + 2 * MODERN_SPACE.cardPad;
    const usable = Math.max(280, viewportWidth - horizontalInset);
    const cols = usable >= 300 ? 3 : 2;
    return { cols, gap };
  }, [viewportWidth]);

  const welcomeProvinceRows = useMemo(() => {
    const { cols } = welcomeProvinceGrid;
    const rows: string[][] = [];
    for (let i = 0; i < provinceList.length; i += cols) {
      rows.push(provinceList.slice(i, i + cols));
    }
    return rows;
  }, [provinceList, welcomeProvinceGrid]);

  const onSelectRegion = (region: RegionKey) => {
    preventSearchHistoryOverwritingSelectionsRef.current = true;
    setSelectedRegion(region);
    setSelectedProvince(PROVINCES[region][0]);
  };

  const onSelectProvinceChip = (province: string) => {
    preventSearchHistoryOverwritingSelectionsRef.current = true;
    setSelectedProvince(province);
  };

  const onToggleLottery = (lottery: string) => {
    setSelectedLotteries((prev) =>
      prev.includes(lottery) ? prev.filter((item) => item !== lottery) : [...prev, lottery],
    );
  };

  const selectedRegionLabel = REGIONS.find((it) => it.key === selectedRegion)?.ko ?? '';
  const resultBrowseRegionLabel = REGIONS.find((it) => it.key === resultBrowseRegion)?.ko ?? '';
  const hasDrawLottery = selectedLotteries.length > 0;
  const dreamScreenAllowedKinds = useMemo(
    () => dreamKindsForFortuneScreen(selectedLotteries),
    [selectedLotteries],
  );
  const dreamLotteryPickerOptions = useMemo(
    () => dreamLotteryOptionsForFortuneScreen(selectedLotteries),
    [selectedLotteries],
  );

  useEffect(() => {
    if (!dreamScreenAllowedKinds.includes(dreamLotteryKind)) {
      setDreamLotteryKind(dreamScreenAllowedKinds[0]!);
    }
  }, [dreamScreenAllowedKinds, dreamLotteryKind]);

  const traditionalRowsAll = lotteryResults.filter((row) => row.result_type === 'traditional');
  const traditionalRows = useMemo(() => {
    if (resultBrowseScope === 'region') {
      const regionSlug = resultBrowseRegion;
      const picked = traditionalRowsAll.filter((row) => {
        const rk = slugifyProvinceName(String(row.region_key || '').replace(/_/g, '-'));
        if (!rk) return false;
        if (regionSlug === 'south') return rk === 'south' || rk === 'mien nam' || rk === 'mien-nam';
        if (regionSlug === 'central')
          return rk === 'central' || rk === 'mien trung' || rk === 'mien-trung';
        return rk === 'north' || rk === 'mien bac' || rk === 'mien-bac';
      });
      return picked;
    }

    const matched = traditionalRowsAll.filter((row) =>
      traditionalRowMatchesProvince(row, resultBrowseRegion, resultBrowseProvince),
    );
    const normalizedSelected = slugifyProvinceName(resultBrowseProvince);
    const exact = matched.filter(
      (row) => slugifyProvinceName(String(row.province || '')) === normalizedSelected,
    );
    if (exact.length) return exact;
    return matched;
  }, [resultBrowseScope, resultBrowseRegion, resultBrowseProvince, traditionalRowsAll]);

  const traditionalColumns = useMemo(() => {
    const dedup = new Map<string, LotteryResultRow>();
    for (const row of traditionalRows) {
      const province = String(row.province || '').trim();
      const label = province || resultBrowseRegionLabel;
      const key = `${resultBrowseRegion}|${slugifyProvinceName(label)}`;
      if (!dedup.has(key)) dedup.set(key, row);
    }
    return Array.from(dedup.values()).sort((a, b) =>
      String(a.province || '').localeCompare(String(b.province || ''), 'vi'),
    );
  }, [traditionalRows, resultBrowseRegionLabel, resultBrowseRegion]);

  const browseDisplayLabel =
    resultBrowseScope === 'region' ? resultBrowseRegionLabel : resultBrowseProvince;
  const drawRows = useMemo(
    () => lotteryResults.filter((row) => row.result_type !== 'traditional'),
    [lotteryResults],
  );

  /** 당일 batch에 없을 때 회차별 Supabase 최신 1건 (없음은 null) */
  const [vietlottFallbackRows, setVietlottFallbackRows] = useState<
    Partial<Record<LotteryResultType, LotteryResultRow | null>>
  >({});

  const selectedDrawResultTypes = useMemo(() => {
    const list: LotteryResultType[] = [];
    for (const l of selectedLotteries) {
      const rt = LOTTERY_TYPE_MAP[l];
      if (rt && DRAW_LOTTERY_RESULT_TYPES.includes(rt)) list.push(rt);
    }
    return list;
  }, [selectedLotteries]);

  const fetchLatestDrawLotteryRow = useCallback(async (resultType: LotteryResultType) => {
    if (resultType === 'traditional') return null;
    const selectCols =
      'id, draw_date, result_type, region_key, province, prizes, draw_numbers, draw_number_sets, metadata, source, source_url';
    const { data, error } = await supabase
      .from('lottery_results')
      .select(selectCols)
      .eq('result_type', resultType)
      .order('draw_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      ...(data as LotteryResultRow),
      draw_date: normalizeUserOrApiDateToIso((data as LotteryResultRow).draw_date),
    };
  }, []);

  /** 구독에서 고른 miền(selectedRegion)에 해당하는 전통복권 행만 전부(날짜 제한 없이 DB에 있는 만큼) */
  const fetchAllTraditionalRowsForSelectedRegion = useCallback(async () => {
    const PAGE = 500;
    const cols = 'draw_date, result_type, region_key, province, prizes, metadata';
    const out: TraditionalHistoryScanRow[] = [];
    let from = 0;
    for (;;) {
      const { data, error } = await supabase
        .from('lottery_results')
        .select(cols)
        .eq('result_type', 'traditional')
        .order('draw_date', { ascending: false })
        .range(from, from + PAGE - 1);
      if (error) throw error;
      const chunk = (data ?? []) as TraditionalHistoryScanRow[];
      if (!chunk.length) break;
      const cl = chunk.length;
      for (let i = 0; i < cl; i++) {
        const r = chunk[i]!;
        const row: TraditionalHistoryScanRow = {
          draw_date: normalizeUserOrApiDateToIso(r.draw_date) || String(r.draw_date ?? ''),
          region_key: String(r.region_key ?? ''),
          province: String(r.province ?? ''),
          prizes: (r.prizes && typeof r.prizes === 'object' ? r.prizes : {}) as Record<string, unknown>,
          metadata: r.metadata,
        };
        if (traditionalRowMatchesMien(row, selectedRegion)) out.push(row);
      }
      if (cl < PAGE) break;
      from += PAGE;
    }
    return out;
  }, [selectedRegion]);

  const onPressScanTraditionalHistory = useCallback(async () => {
    const digits6 = sanitizeTraditionalHistorySixInput(historyCheckText);
    if (digits6.length !== 6) return;

    const myGen = ++historyScanGenRef.current;
    setHistoryCheckSheetVisible(true);
    setHistoryCheckLoading(true);
    setHistoryCheckError('');
    setHistoryCheckHasRun(true);
    try {
      const rows = await fetchAllTraditionalRowsForSelectedRegion();
      if (myGen !== historyScanGenRef.current) return;
      const records = rowsToDrawRecords(rows);
      const pool =
        records.length > 0 ? records : TRADITIONAL_QUICK_SEARCH_MOCK;
      const { listItems, drawById } = searchSixDigitInDrawHistory(
        digits6,
        pool,
        selectedRegion,
      );
      setQuickSearchListItems(listItems);
      setQuickSearchDrawById(drawById);
    } catch (e) {
      if (myGen !== historyScanGenRef.current) return;
      const message = e instanceof Error ? e.message : '역대 조회에 실패했습니다.';
      setHistoryCheckError(message);
      setQuickSearchListItems([]);
      setQuickSearchDrawById({});
    } finally {
      if (myGen === historyScanGenRef.current) {
        setHistoryCheckLoading(false);
      }
    }
  }, [historyCheckText, fetchAllTraditionalRowsForSelectedRegion, selectedRegion]);

  const vietlottSheetInitialGame = useMemo((): VietlottGameKey => {
    const first = selectedLotteries[0];
    const rt = first ? LOTTERY_TYPE_MAP[first] : undefined;
    if (rt === 'mega645' || rt === 'power655' || rt === 'keno' || rt === 'max3d' || rt === 'max3dpro') {
      return rt;
    }
    return 'mega645';
  }, [selectedLotteries]);

  const handleVietlottSheetSearch = useCallback(async (payload: VietlottSearchPayload) => {
    setVietlottSearchLoading(true);
    setVietlottSearchMessage(null);
    setVietlottSearchOk(null);
    try {
      const { row, error } = await fetchVietlottSearchHit(payload);
      if (error) {
        setVietlottSearchOk(false);
        setVietlottSearchMessage(error);
        return;
      }
      if (!row) {
        setVietlottSearchOk(false);
        setVietlottSearchMessage('해당 회차·날짜의 추첨 결과를 찾을 수 없습니다.');
        return;
      }
      const dateLabel = isoToDdMmYyyy(row.draw_date) || row.draw_date;
      setVietlottSearchOk(true);
      setVietlottSearchMessage(`${dateLabel} · ${row.matchSummary}`);
    } catch (e) {
      setVietlottSearchOk(false);
      setVietlottSearchMessage(e instanceof Error ? e.message : '조회에 실패했습니다.');
    } finally {
      setVietlottSearchLoading(false);
    }
  }, []);

  const closeVietlottSearchSheet = useCallback(() => {
    setVietlottSearchSheetVisible(false);
    setVietlottSearchMessage(null);
    setVietlottSearchOk(null);
    setVietlottSearchLoading(false);
  }, []);

  const traditionalTableUsableWidth = useMemo(() => {
    // container(12*2) + resultSection(4*2) 보정
    const raw = viewportWidth - 32;
    return Math.max(280, raw);
  }, [viewportWidth]);
  const regionRankWidth = useMemo(
    () => Math.max(64, Math.floor(traditionalTableUsableWidth * 0.15)),
    [traditionalTableUsableWidth],
  );
  const regionDataWidth = useMemo(() => {
    const count = Math.max(1, traditionalColumns.length);
    return Math.max(88, Math.floor((traditionalTableUsableWidth * 0.85) / count));
  }, [traditionalColumns.length, traditionalTableUsableWidth]);

  const regionTableScrollContentStyle = useMemo(() => {
    const colCount = traditionalColumns.length;
    const tableW = regionRankWidth + colCount * regionDataWidth;
    const avail = Math.max(280, viewportWidth - 2 * MODERN_SPACE.screenX);
    if (tableW >= avail - 2) {
      return undefined;
    }
    return {
      flexGrow: 1,
      justifyContent: 'center' as const,
      minWidth: avail,
    };
  }, [regionRankWidth, regionDataWidth, traditionalColumns.length, viewportWidth]);

  useEffect(() => {
    if (typeof __DEV__ === 'undefined' || !__DEV__) return;
    const rawTraditional = lotteryResults.filter((row) => row.result_type === 'traditional');
    if (!rawTraditional.length || traditionalRows.length > 0) return;
    console.warn(
      '[vnlotto] DB에 전통복권 행은 있으나 지역·province 가 현재 선택과 맞지 않아 필터에서 제외됨. region_key 는 비우지 말고 south|central|north(또는 mien-nam 등)로 두세요.',
      {
        selectedRegion: resultBrowseRegion,
        selectedProvince: resultBrowseProvince,
        rows: rawTraditional.map((r) => ({
          id: r.id,
          region_key: r.region_key,
          province: r.province,
        })),
      },
    );
  }, [lotteryResults, traditionalRows.length, resultBrowseRegion, resultBrowseProvince]);

  const getPrimaryDrawNumbers = (row: LotteryResultRow): string[] => {
    const sets = row.draw_number_sets;
    if (Array.isArray(sets) && sets.length > 0) {
      const first = sets[0];
      if (Array.isArray(first) && first.every((x) => typeof x === 'string')) return first as string[];
    }
    return row.draw_numbers ?? [];
  };

  const getDrawDisplayParts = (row: LotteryResultRow): { main: string[]; bonus: string } => {
    const seq = getPrimaryDrawNumbers(row).map((x) => String(x).trim()).filter(Boolean);
    if (row.result_type !== 'power655') {
      return { main: seq, bonus: '' };
    }
    const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
    const metaMain =
      rec && Array.isArray(rec.main_numbers)
        ? rec.main_numbers.map((x) => String(x ?? '').trim()).filter(Boolean)
        : [];
    const metaBonus = rec && typeof rec.bonus_number === 'string' ? rec.bonus_number.trim() : '';
    const baseMain = metaMain.length >= 6 ? metaMain.slice(0, 6) : seq.slice(0, 6);
    const seqBonus = seq.length > baseMain.length ? seq[baseMain.length] : '';
    const bonus = seqBonus || metaBonus;
    return { main: baseMain, bonus };
  };

  /** Max 3D/Pro 특등 2개의 3자리(또는 6자리) → 화면용 한 자리 6개 */
  const getMax3DSixDigitCells = (row: LotteryResultRow): string[] => {
    const normalizeTriple = (raw: string): string => {
      const d = String(raw ?? '').replace(/\D/g, '');
      if (!d) return '000';
      return d.padStart(3, '0').slice(-3);
    };
    const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
    const rank = rec && typeof rec.rank_numbers === 'object' ? (rec.rank_numbers as Record<string, unknown>) : null;
    const special =
      rank && Array.isArray(rank.special)
        ? rank.special.map((x) => String(x ?? '').replace(/\D/g, '').trim()).filter(Boolean)
        : [];
    if (special.length >= 2) {
      const a = normalizeTriple(special[0]!);
      const b = normalizeTriple(special[1]!);
      return [...a.split(''), ...b.split('')];
    }
    if (special.length === 1) {
      const digits = special[0]!.replace(/\D/g, '');
      const six = digits.padStart(6, '0').slice(-6);
      return six.split('');
    }
    const sets = row.draw_number_sets;
    if (Array.isArray(sets) && sets.length > 0) {
      const first = sets[0];
      if (Array.isArray(first) && first.length >= 2) {
        const a = normalizeTriple(String(first[0]));
        const b = normalizeTriple(String(first[1]));
        return [...a.split(''), ...b.split('')];
      }
    }
    const seq = getPrimaryDrawNumbers(row)
      .map((x) => String(x ?? '').replace(/\D/g, '').trim())
      .filter(Boolean);
    if (seq.length >= 2) {
      return [...normalizeTriple(seq[0]!).split(''), ...normalizeTriple(seq[1]!).split('')];
    }
    if (seq.length === 1) {
      const six = seq[0]!.replace(/\D/g, '').padStart(6, '0').slice(-6);
      return six.split('');
    }
    return ['-', '-', '-', '-', '-', '-'];
  };

  const getKenoMeta = (row: LotteryResultRow): { big: string; small: string; nums: string[] } => {
    const rec = row.metadata && typeof row.metadata === 'object' ? (row.metadata as Record<string, unknown>) : null;
    const bs = rec && typeof rec.big_small === 'object' ? (rec.big_small as Record<string, unknown>) : null;
    const big = bs && typeof bs.big !== 'undefined' ? String(bs.big).trim() : '';
    const small = bs && typeof bs.small !== 'undefined' ? String(bs.small).trim() : '';
    const nums = getPrimaryDrawNumbers(row)
      .map((x) => String(x ?? '').replace(/[^\d]/g, '').trim())
      .filter(Boolean)
      .slice(0, 20);
    return { big, small, nums };
  };

  const prizeLinesForCell = (value: unknown): string[] => {
    const rawLines = Array.isArray(value)
      ? value.map((v) => String(v ?? '').trim()).filter(Boolean)
      : String(value ?? '')
          .split(/\s+/)
          .map((v) => v.trim())
          .filter(Boolean);
    if (!rawLines.length) return ['-'];
    return rawLines.map((line) => formatPrizeValueWithMode(line, prizeDisplayMode));
  };

  const renderTraditionalPrizeCell = (value: unknown, prizeKey: string) => {
    const highlightG8Db = prizeKey === 'giai8' || prizeKey === 'giaiDb';
    const tokens = prizeLinesForCell(value);
    if (!tokens.length || (tokens.length === 1 && tokens[0] === '-')) {
      return <Text style={styles.prizeGroupedSingle}>-</Text>;
    }
    /** 북부/중부/남부 등 지역별 표: 번호 많을 때 한 줄에 하나만(세로) */
    if (resultBrowseScope === 'region') {
      return (
        <View style={[styles.prizeGroupedWrap, styles.prizeGroupedWrapStack]}>
          {tokens.map((t, ti) => (
            <Text
              key={ti}
              style={[
                styles.prizeGroupedToken,
                styles.prizeGroupedStackLine,
                highlightG8Db && styles.prizeGroupedTokenG8Db,
              ]}
            >
              {t}
            </Text>
          ))}
        </View>
      );
    }
    const rows = chunkPrizeTokens(tokens);
    return (
      <View style={styles.prizeGroupedWrap}>
        {rows.map((row, ri) => (
          <View key={ri} style={styles.prizeGroupedRow}>
            {row.map((t, ti) => (
              <Text
                key={`${ri}-${ti}`}
                style={[styles.prizeGroupedToken, highlightG8Db && styles.prizeGroupedTokenG8Db]}
              >
                {t}
              </Text>
            ))}
          </View>
        ))}
      </View>
    );
  };

  const fetchLatestDrawDate = async () => {
    const { data, error } = await supabase
      .from('lottery_results')
      .select('draw_date')
      .order('draw_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return normalizeUserOrApiDateToIso(data?.draw_date);
  };

  const fetchResultsByDate = async (params: {
    traditionalIso: string;
    drawLotteryIso: string;
    /** 결과 화면: 해당 일·성에 전통복권이 없으면 구독 miền 전체(또는 최신 miền 일자)로 보정 */
    userMien?: RegionKey;
    userProvince?: string;
    applyMienFallback?: boolean;
  }): Promise<boolean> => {
    setIsLoadingResults(true);
    setResultError('');
    try {
      let traditionalDate = normalizeUserOrApiDateToIso(params.traditionalIso);
      if (!traditionalDate) {
        traditionalDate = await fetchLatestDrawDate();
      }
      let drawLotteryDate = normalizeUserOrApiDateToIso(params.drawLotteryIso);
      if (!drawLotteryDate) {
        drawLotteryDate = vnTodayIso();
      }
      if (!traditionalDate) {
        setLotteryResults([]);
        return false;
      }

      const selectCols =
        'id, draw_date, result_type, region_key, province, prizes, draw_numbers, draw_number_sets, metadata, source, source_url';

      const normalizeRows = (data: LotteryResultRow[] | null): LotteryResultRow[] =>
        (data ?? []).map((row) => ({
          ...row,
          draw_date: normalizeUserOrApiDateToIso(row.draw_date),
        }));

      let rows: LotteryResultRow[];
      if (traditionalDate === drawLotteryDate) {
        const { data, error } = await supabase
          .from('lottery_results')
          .select(selectCols)
          .eq('draw_date', traditionalDate)
          .order('result_type', { ascending: true });
        if (error) throw error;
        rows = normalizeRows(data as LotteryResultRow[] | null);
      } else {
        const [tradRes, drawRes] = await Promise.all([
          supabase
            .from('lottery_results')
            .select(selectCols)
            .eq('draw_date', traditionalDate)
            .eq('result_type', 'traditional')
            .order('result_type', { ascending: true }),
          supabase
            .from('lottery_results')
            .select(selectCols)
            .eq('draw_date', drawLotteryDate)
            .in('result_type', DRAW_LOTTERY_RESULT_TYPES)
            .order('result_type', { ascending: true }),
        ]);
        if (tradRes.error) throw tradRes.error;
        if (drawRes.error) throw drawRes.error;
        rows = [
          ...normalizeRows(tradRes.data as LotteryResultRow[] | null),
          ...normalizeRows(drawRes.data as LotteryResultRow[] | null),
        ];
      }

      const mien = params.userMien;
      const prov = String(params.userProvince ?? '').trim();
      const applyMien = !!(params.applyMienFallback && mien);

      if (applyMien) {
        let tradRows = rows.filter((r) => r.result_type === 'traditional');
        const sameDayProv = tradRows.filter((r) =>
          traditionalRowMatchesProvince(r, mien, prov || PROVINCES[mien][0]),
        );
        const sameDayMien = tradRows.filter((r) => traditionalRowMatchesMien(r, mien));

        if (sameDayProv.length > 0) {
          setResultBrowseScope('province');
          setResultBrowseRegion(mien);
          setResultBrowseProvince(prov || PROVINCES[mien][0]);
        } else if (sameDayMien.length > 0) {
          setResultBrowseScope('region');
          setResultBrowseRegion(mien);
          setResultBrowseProvince(prov || PROVINCES[mien][0]);
        } else {
          const { data: fbData, error: fbErr } = await supabase
            .from('lottery_results')
            .select(selectCols)
            .eq('result_type', 'traditional')
            .order('draw_date', { ascending: false })
            .limit(900);
          if (fbErr) throw fbErr;
          const normalizedFb = normalizeRows(fbData as LotteryResultRow[] | null);
          const matched = normalizedFb.filter((r) => traditionalRowMatchesMien(r, mien));
          if (matched.length) {
            const byDate = new Map<string, LotteryResultRow[]>();
            for (const r of matched) {
              const d = r.draw_date;
              if (!d) continue;
              const arr = byDate.get(d) ?? [];
              arr.push(r);
              byDate.set(d, arr);
            }
            const bestDate = Array.from(byDate.keys()).sort((a, b) => b.localeCompare(a))[0];
            if (bestDate) {
              const nonTrad = rows.filter((r) => r.result_type !== 'traditional');
              rows = [...nonTrad, ...(byDate.get(bestDate) ?? [])];
              traditionalDate = bestDate;
              setResultBrowseScope('region');
              setResultBrowseRegion(mien);
              setResultBrowseProvince(prov || PROVINCES[mien][0]);
            }
          }
        }
      }

      setLotteryResults(rows);
      setSelectedDateInput(traditionalDate);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : '결과 조회 중 오류가 발생했어요.';
      setResultError(message);
      setLotteryResults([]);
      return false;
    } finally {
      setIsLoadingResults(false);
    }
  };

  useEffect(() => {
    const restoreLastSelection = async () => {
      try {
        let resume: AuthResumeState | null = null;
        const webResumeRaw =
          Platform.OS === 'web' && typeof window !== 'undefined'
            ? window.sessionStorage.getItem(AUTH_RESUME_WEB_KEY)
            : null;
        if (webResumeRaw) {
          try {
            resume = JSON.parse(webResumeRaw) as AuthResumeState;
          } catch {
            resume = null;
          }
        }
        if (!resume) {
          const resumeRaw = await AsyncStorage.getItem(AUTH_RESUME_KEY);
          if (resumeRaw) {
            try {
              resume = JSON.parse(resumeRaw) as AuthResumeState;
            } catch {
              resume = null;
            }
          }
        }

        let openResultFromSavedLocal = false;
        const raw = await AsyncStorage.getItem(LAST_SELECTION_KEY);
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as LastSelection;
            const validRegion =
              parsed.regionKey && PROVINCES[parsed.regionKey] ? parsed.regionKey : null;
            if (validRegion) {
              const validProvince = PROVINCES[validRegion].includes(parsed.province)
                ? parsed.province
                : PROVINCES[validRegion][0];
              const validLotteries = Array.isArray(parsed.lotteries)
                ? parsed.lotteries.filter((lottery) => LOTTERIES.includes(lottery))
                : [];
              setSelectedRegion(validRegion);
              setSelectedProvince(validProvince);
              setSelectedLotteries(validLotteries);
              preventSearchHistoryOverwritingSelectionsRef.current = true;
              if (validLotteries.length > 0) {
                openResultFromSavedLocal = true;
              }
            }
          } catch {
            // 무시
          }
        }

        const clearConsumedAuthResume = async () => {
          await AsyncStorage.removeItem(AUTH_RESUME_KEY);
          if (Platform.OS === 'web' && typeof window !== 'undefined') {
            window.sessionStorage.removeItem(AUTH_RESUME_WEB_KEY);
          }
        };

        if (resume?.currentScreen === 'dream') {
          setDreamInput(resume.dreamInput || '');
          setLuckyResult(resume.luckyResult ?? null);
          setCurrentScreen('dream');
          await clearConsumedAuthResume();
          return;
        }

        if (resume?.currentScreen === 'result') {
          setDreamInput(resume.dreamInput || '');
          setLuckyResult(resume.luckyResult ?? null);
          setCurrentScreen('result');
          preventSearchHistoryOverwritingSelectionsRef.current = true;
          await clearConsumedAuthResume();
          return;
        }

        if (resume?.currentScreen === 'user') {
          setDreamInput(resume.dreamInput || '');
          setLuckyResult(resume.luckyResult ?? null);
          setCurrentScreen('user');
          await clearConsumedAuthResume();
          return;
        }

        if (openResultFromSavedLocal) {
          setCurrentScreen('result');
        }
        /** OAuth resume(dream/result/user)이 없고 로컬에 구독(지역+로또)이 있으면 위에서 결과 화면으로 진입 */
      } catch {
        // JSON 파싱 실패 등은 무시하고 기본 화면 유지
      } finally {
        setIsBootstrapping(false);
      }
    };

    restoreLastSelection();
  }, []);

  /** 환영 → 결과 진입 때만 표시 중인 미 연·성을 구독과 맞춤(로그인/꿈 화면에서 돌아올 때는 유지). */
  useEffect(() => {
    if (isBootstrapping) return;
    const prev = prevScreenForBrowseRef.current;
    prevScreenForBrowseRef.current = currentScreen;
    if (currentScreen === 'result' && prev === 'welcome') {
      setResultBrowseScope('province');
      setResultBrowseRegion(selectedRegion);
      setResultBrowseProvince(selectedProvince);
    }
  }, [currentScreen, isBootstrapping, selectedRegion, selectedProvince]);

  /** 구독 저장 후 `resultScrollToTopToken`이 바뀔 때마다 결과 메인 스크롤 최상단 (웹은 DOM scrollTop 보강) */
  useLayoutEffect(() => {
    if (currentScreen !== 'result' || resultScrollToTopToken === 0) return;

    const scrollResultMainToTop = () => {
      const sv = resultMainScrollRef.current;
      if (!sv) return;
      try {
        resultCollapsibleScrollY.setValue(0);
        sv.scrollTo({ x: 0, y: 0, animated: false });
      } catch {
        /* noop */
      }
      if (Platform.OS === 'web') {
        const node = (
          sv as unknown as { getScrollableNode?: () => HTMLElement | null }
        ).getScrollableNode?.();
        if (node) {
          node.scrollTop = 0;
          node.scrollLeft = 0;
        }
      }
    };

    scrollResultMainToTop();
    const raf = requestAnimationFrame(scrollResultMainToTop);
    const timeouts = [0, 48, 160, 320].map((ms) => setTimeout(scrollResultMainToTop, ms));
    return () => {
      cancelAnimationFrame(raf);
      timeouts.forEach(clearTimeout);
    };
  }, [currentScreen, resultScrollToTopToken]);

  /** 구독(웰컴) 화면: 진입 시 스크롤이 맨 아래로 잡히는 경우 방지 → 최상단 고정 */
  useLayoutEffect(() => {
    if (currentScreen !== 'welcome' || isBootstrapping) return;

    const scrollWelcomeToTop = () => {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        (document.activeElement as HTMLElement | null)?.blur?.();
      }
      const sv = welcomeMainScrollRef.current;
      if (!sv) return;
      try {
        welcomeCollapsibleScrollY.setValue(0);
        sv.scrollTo({ x: 0, y: 0, animated: false });
      } catch {
        /* noop */
      }
      if (Platform.OS === 'web') {
        const node = (
          sv as unknown as { getScrollableNode?: () => HTMLElement | null }
        ).getScrollableNode?.();
        if (node) {
          node.scrollTop = 0;
          node.scrollLeft = 0;
        }
      }
    };

    scrollWelcomeToTop();
    const raf = requestAnimationFrame(scrollWelcomeToTop);
    const timeouts = [0, 48, 160, 320].map((ms) => setTimeout(scrollWelcomeToTop, ms));
    return () => {
      cancelAnimationFrame(raf);
      timeouts.forEach(clearTimeout);
    };
  }, [currentScreen, isBootstrapping, welcomeCollapsibleScrollY]);

  useEffect(() => {
    if (!session) return;
    const restoreAfterAuth = async () => {
      const resumeRaw = await AsyncStorage.getItem(AUTH_RESUME_KEY);
      if (!resumeRaw) return;
      let resume: AuthResumeState;
      try {
        resume = JSON.parse(resumeRaw) as AuthResumeState;
      } catch {
        await AsyncStorage.removeItem(AUTH_RESUME_KEY);
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.sessionStorage.removeItem(AUTH_RESUME_WEB_KEY);
        }
        return;
      }
      setDreamInput(resume.dreamInput || '');
      setLuckyResult(resume.luckyResult ?? null);
      setLuckyError('');
      if (resume.currentScreen === 'dream') {
        setCurrentScreen('dream');
      } else if (resume.currentScreen === 'result') {
        setCurrentScreen('result');
      } else if (resume.currentScreen === 'user') {
        setCurrentScreen('user');
      }
      await AsyncStorage.removeItem(AUTH_RESUME_KEY);
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.sessionStorage.removeItem(AUTH_RESUME_WEB_KEY);
      }
    };

    restoreAfterAuth().catch(() => null);
  }, [session]);

  useEffect(() => {
    if (currentScreen !== 'result') return;
    const DEBOUNCE_MS = Platform.OS === 'ios' ? 320 : 200;
    const timer = setTimeout(() => {
      void (async () => {
        const today = vnTodayIso();
        const fromInput = normalizeUserOrApiDateToIso(selectedDateInput);
        const traditionalIso = fromInput || today;
        const drawLotteryIso = today;
        const dedupeKey = `${traditionalIso}|${drawLotteryIso}|${selectedRegion}|${selectedProvince}`;
        if (lastFetchedResultParamsRef.current === dedupeKey) return;
        const ok = await fetchResultsByDate({
          traditionalIso,
          drawLotteryIso,
          userMien: selectedRegion,
          userProvince: selectedProvince,
          applyMienFallback: true,
        });
        if (ok) lastFetchedResultParamsRef.current = dedupeKey;
        else lastFetchedResultParamsRef.current = '';
      })();
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
    /** 날짜·지역·성 변경 시 자동 조회. iOS 인라인 캘린더 스크롤 시 과다 호출을 줄이기 위해 짧게 디바운스 */
  }, [currentScreen, selectedDateInput, selectedRegion, selectedProvince]);

  useEffect(() => {
    if (currentScreen !== 'result') {
      setVietlottFallbackRows({});
    }
  }, [currentScreen]);

  useEffect(() => {
    if (currentScreen !== 'result') return;
    let cancelled = false;

    setVietlottFallbackRows((prev) => {
      const next = { ...prev };
      for (const rt of DRAW_LOTTERY_RESULT_TYPES) {
        if (drawRows.some((r) => r.result_type === rt)) {
          delete next[rt];
        }
      }
      return next;
    });

    for (const rt of selectedDrawResultTypes) {
      if (drawRows.some((r) => r.result_type === rt)) continue;

      void (async () => {
        try {
          const row = await fetchLatestDrawLotteryRow(rt);
          if (cancelled) return;
          setVietlottFallbackRows((prev) => ({ ...prev, [rt]: row }));
        } catch {
          if (cancelled) return;
          setVietlottFallbackRows((prev) => ({ ...prev, [rt]: null }));
        }
      })();
    }

    return () => {
      cancelled = true;
    };
  }, [currentScreen, drawRows, fetchLatestDrawLotteryRow, selectedDrawResultTypes]);

  // 결과 화면에 올 때마다 Supabase가 디스크에 둔 세션을 다시 읽어 React 상태와 맞춘다.
  // OAuth 직후/웹 리다이렉트 다음 첫 렌더에서 세션 핸들러와 어긋나 로그인으로 보내지는 현상 완화.
  useEffect(() => {
    if (currentScreen !== 'result') return;
    let alive = true;
    const syncSessionFromSupabase = async () => {
      try {
        await supabase.auth.initialize();
      } catch {
        /** ignore */
      }
      const s = await sanitizeStoredAuthSession(supabase);
      if (!alive) return;
      setSession(s);
    };
    syncSessionFromSupabase();

    let t1: ReturnType<typeof setTimeout> | undefined;
    let t2: ReturnType<typeof setTimeout> | undefined;
    if (Platform.OS === 'web') {
      t1 = setTimeout(() => {
        syncSessionFromSupabase();
      }, 150);
      t2 = setTimeout(() => {
        syncSessionFromSupabase();
      }, 500);
    }
    return () => {
      alive = false;
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [currentScreen]);

  useEffect(() => {
    if (session && loginSheetOpen) {
      setLoginSheetOpen(false);
    }
  }, [session, loginSheetOpen]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    GoogleSignin.configure({
      webClientId: googleWebClientId,
      scopes: ['profile', 'email'],
      ...(googleAndroidClientId ? { offlineAccess: true } : {}),
    });
  }, []);

  useEffect(() => {
    const bootstrapAuth = async () => {
      let initError: unknown = null;
      try {
        const initResult = await supabase.auth.initialize();
        initError = initResult?.error ?? null;
      } catch (e) {
        initError = e;
      }
      if (initError && __DEV__) {
        console.warn('[auth] initialize:', initError);
      }

      const bootSession = await sanitizeStoredAuthSession(supabase);
      setSession(bootSession);

      // 웹 OAuth 복귀(?code=): 코드 교환·localStorage 기록이 한 틱 늦는 경우가 있어 보강 폴링
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const href = window.location.href;
        const looksLikeOAuthReturn =
          href.includes('code=') || href.includes('error_description=');
        const pollAtMs = looksLikeOAuthReturn
          ? [0, 100, 300, 600, 1200, 2500]
          : [0, 120, 400];
        for (const ms of pollAtMs) {
          window.setTimeout(() => {
            void sanitizeStoredAuthSession(supabase).then((s) => setSession(s));
          }, ms);
        }
      }
      setIsAuthBootstrapping(false);
    };
    bootstrapAuth().catch(() => setIsAuthBootstrapping(false));

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event: AuthChangeEvent, nextSession) => {
        // INITIAL_SESSION이 null로 오면 기존 세션을 지우는 레이스가 있어 null은 무시한다.
        // OAuth 복귀 직후에는 INITIAL_SESSION에 유효 세션이 실리는 경우가 있어 그때만 반영한다.
        if (event === 'INITIAL_SESSION') {
          if (nextSession && !isLikelyJwtAccessToken(nextSession.access_token)) {
            void supabase.auth.signOut({ scope: 'local' });
            setSession(null);
            return;
          }
          if (nextSession) setSession(nextSession);
          return;
        }
        if (nextSession && !isLikelyJwtAccessToken(nextSession.access_token)) {
          void supabase.auth.signOut({ scope: 'local' });
          setSession(null);
          return;
        }
        setSession(nextSession);
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  /** DB 최신 선택으로 동기화: 로그인 시 먼저 device 행→user 귀속 후 조회(invalidate 레이스 방지). 비로그인은 device_id RPC로 최신 행. */
  useEffect(() => {
    if (isBootstrapping) return;
    /** 로컬 선택·LAST_SELECTION 우선 중이면 덮어쓰지 않음 (Đà Nẵng 등 결과 미표시 방지). */
    if (preventSearchHistoryOverwritingSelectionsRef.current) return;

    let alive = true;
    (async () => {
      try {
        const deviceId = await getOrCreateDeviceId();
        if (!alive) return;
        if (preventSearchHistoryOverwritingSelectionsRef.current) return;

        const s = await sanitizeStoredAuthSession(supabase);
        if (!alive) return;

        if (s?.user?.id) {
          const { error: linkErr } = await linkSearchHistoryFromDevice(deviceId);
          if (linkErr && __DEV__) {
            console.warn('[search_history] link_search_history_from_device:', linkErr.message);
          }
          if (!alive) return;
        }

        const row = await fetchLatestSearchHistory(s ?? null, deviceId).catch((err: unknown) => {
          if (__DEV__)
            console.warn('[search_history] fetchLatest:', err instanceof Error ? err.message : err);
          return null;
        });
        if (!alive || !row) return;
        if (preventSearchHistoryOverwritingSelectionsRef.current) return;

        const normalized = normalizeSearchHistorySelections(row, PROVINCES, LOTTERIES);
        if (!normalized) return;

        setSelectedRegion(normalized.region);
        setSelectedProvince(normalized.province);
        setSelectedLotteries(normalized.lotteries);

        await AsyncStorage.setItem(
          LAST_SELECTION_KEY,
          JSON.stringify({
            regionKey: normalized.region,
            province: normalized.province,
            lotteries: normalized.lotteries,
          } satisfies LastSelection),
        );
      } catch (e) {
        if (__DEV__) console.warn('[search_history] hydrate', e);
      }
    })();

    return () => {
      alive = false;
    };
  }, [isBootstrapping, session?.user?.id]);

  useEffect(() => {
    if (!luckyResult || isGeneratingLucky || !fortuneSheetVisible) return;
    setRevealedLuckyCount(0);
    luckyCardAnimation.setValue(0);
    luckyBallAnimations.forEach((value) => value.setValue(0));
    luckyGlowAnimation.setValue(0);

    const revealSlots = dreamRevealTotal(luckyResult);
    const animSlice = luckyBallAnimations.slice(0, Math.max(revealSlots, 1));

    Animated.timing(luckyCardAnimation, {
      toValue: 1,
      duration: 420,
      useNativeDriver: true,
    }).start();

    Animated.stagger(
      85,
      animSlice.map((value) =>
        Animated.spring(value, {
          toValue: 1,
          useNativeDriver: true,
          bounciness: 15,
          speed: 14,
        }),
      ),
    ).start();

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(luckyGlowAnimation, {
          toValue: 1,
          duration: 620,
          useNativeDriver: true,
        }),
        Animated.timing(luckyGlowAnimation, {
          toValue: 0,
          duration: 620,
          useNativeDriver: true,
        }),
      ]),
    );
    glowLoop.start();

    const revealInterval = setInterval(() => {
      setRevealedLuckyCount((prev) => {
        const next = prev + 1;
        return next > revealSlots ? revealSlots : next;
      });
    }, 240);

    return () => {
      glowLoop.stop();
      clearInterval(revealInterval);
    };
  }, [
    fortuneSheetVisible,
    isGeneratingLucky,
    luckyResult,
    luckyBallAnimations,
    luckyCardAnimation,
    luckyGlowAnimation,
  ]);

  const onPressViewResult = async () => {
    if (isSavingHistory) return;

    /** 이전 결과 화면에서 남은 조회일이 있으면, 환영에서 지역만 고른 뒤에도 과거 일자로 불러 빈 결과가 될 수 있음 → 오늘부터 다시 */
    setSelectedDateInput('');
    lastFetchedResultParamsRef.current = '';
    preventSearchHistoryOverwritingSelectionsRef.current = true;
    setIsSavingHistory(true);
    let deviceId: string;
    try {
      deviceId = await getOrCreateDeviceId();
    } catch {
      setIsSavingHistory(false);
      Alert.alert('저장 불가', '기기 식별자(device_id)를 만들 수 없어요.');
      return;
    }
    const { error } = await upsertSearchHistoryRow({
      deviceId,
      regionKey: selectedRegion,
      regionLabel: selectedRegionLabel,
      province: selectedProvince,
      hasDrawLottery: hasDrawLottery,
      selectedLotteries: selectedLotteries,
    });
    await AsyncStorage.setItem(
      LAST_SELECTION_KEY,
      JSON.stringify({
        regionKey: selectedRegion,
        province: selectedProvince,
        lotteries: selectedLotteries,
      } satisfies LastSelection),
    );
    setIsSavingHistory(false);

    if (error) {
      Alert.alert(
        '저장 실패',
        `search_history 저장(갱신) 중 오류가 발생했어요.\n${error.message}`,
        [
          { text: '취소', style: 'cancel' },
          {
            text: '결과 보기',
            onPress: () => {
              setResultScrollToTopToken((n) => n + 1);
              setCurrentScreen('result');
            },
          },
        ],
      );
      return;
    }

    setResultScrollToTopToken((n) => n + 1);
    setCurrentScreen('result');
  };

  const executeDreamGenerateLuckyNumbers = useCallback(async () => {
    const dream = dreamInput.trim();
    if (!dream) {
      Alert.alert('꿈 내용 입력', '꿈 내용을 먼저 입력해 주세요.');
      return;
    }
    const allowedKinds = dreamKindsForFortuneScreen(selectedLotteries);
    if (!allowedKinds.includes(dreamLotteryKind)) {
      Alert.alert('복권 종류', '선택 가능한 복권 종류를 확인해 주세요.');
      return;
    }
    const countBefore = goldenBellCount;
    const milestone = isMilestoneRewardRequest(countBefore);

    setFortuneSheetVisible(true);
    setFortuneSheetMilestone(milestone);
    setIsGeneratingLucky(true);
    setLuckyError('');
    setLuckyResult(null);
    setRevealedLuckyCount(0);
    luckyCardAnimation.setValue(0);

    try {
      let profileGender: string | undefined;
      let profileBirthDate: string | undefined;
      let uidForFortune = session?.user?.id;
      if (!uidForFortune) {
        const active = await sanitizeStoredAuthSession(supabase);
        uidForFortune = active?.user?.id;
      }
      if (uidForFortune) {
        const demo = await fetchUserProfileDemographics(supabase, uidForFortune);
        const g = demo?.gender?.toLowerCase();
        if (g === 'male' || g === 'female' || g === 'other') {
          profileGender = demo!.gender!;
        }
        if (demo?.birthDate) profileBirthDate = demo.birthDate;
      }

      const imageEnabledForRequest = milestone ? true : dreamImageEnabled;

      const [response] = await Promise.all([
        generateLuckyNumbersFromDream(dream, dreamLotteryKind, {
          userId: uidForFortune,
          dreamImageEnabled: imageEnabledForRequest,
          profileGender,
          profileBirthDate,
        }),
        delay(DREAM_FORTUNE_MIN_LOADING_MS),
      ]);
      setLuckyResult(response);

      const newBellCount = goldenBellCountAfterSuccess(countBefore, milestone);
      setGoldenBellCount(newBellCount);
      await saveGoldenBellCount(uidForFortune ?? null, newBellCount);

      const userId = uidForFortune;
      if (userId) {
        const saveResult = await insertDreamRecord(supabase, {
          userId,
          dreamContent: dream,
          result: response,
          lotteryKind: dreamLotteryKind,
        });
        if (saveResult.ok) {
          if (__DEV__) {
            console.log('[dream] saved to Supabase dreams');
          }
        } else {
          showCrossPlatformAlert('저장 실패', saveResult.message);
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '번호 생성 중 오류가 발생했어요.';
      setLuckyError(message);
      setLuckyResult(null);
    } finally {
      setIsGeneratingLucky(false);
    }
  }, [
    dreamInput,
    dreamImageEnabled,
    dreamLotteryKind,
    goldenBellCount,
    luckyCardAnimation,
    selectedLotteries,
    session?.user?.id,
  ]);

  const handleDreamDemographicsSave = useCallback(
    async (gender: DreamDemographicsGender, birthYmd: string) => {
      const uid = pendingDreamUserIdRef.current;
      if (!uid) {
        setDreamDemographicsModalOpen(false);
        return;
      }
      setDreamDemographicsSaveBusy(true);
      try {
        const r = await upsertDreamDemographics(supabase, uid, { gender, birthDate: birthYmd });
        if (!r.ok) {
          Alert.alert('저장 실패', r.message);
          return;
        }
        setDreamDemographicsModalOpen(false);
        await executeDreamGenerateLuckyNumbers();
      } finally {
        setDreamDemographicsSaveBusy(false);
      }
    },
    [executeDreamGenerateLuckyNumbers],
  );

  const handleDreamDemographicsSkip = useCallback(async () => {
    setDreamDemographicsModalOpen(false);
    await executeDreamGenerateLuckyNumbers();
  }, [executeDreamGenerateLuckyNumbers]);

  const onPressGenerateLuckyNumbers = async () => {
    const dream = dreamInput.trim();
    if (!dream) {
      Alert.alert('꿈 내용 입력', '꿈 내용을 먼저 입력해 주세요.');
      return;
    }

    let uidForFortune = session?.user?.id;
    if (!uidForFortune) {
      const active = await sanitizeStoredAuthSession(supabase);
      uidForFortune = active?.user?.id;
    }

    if (uidForFortune) {
      const demo = await fetchUserProfileDemographics(supabase, uidForFortune);
      if (!profileHasCompleteDreamDemographics(demo)) {
        pendingDreamUserIdRef.current = uidForFortune;
        setDreamDemographicsModalOpen(true);
        return;
      }
    }

    await executeDreamGenerateLuckyNumbers();
  };

  const resolveActiveAuthSession = async (): Promise<Session | null> => {
    try {
      await supabase.auth.initialize();
    } catch {
      /** ignore */
    }
    const readOnce = async (): Promise<Session | null> => {
      try {
        return await sanitizeStoredAuthSession(supabase);
      } catch (e) {
        if (__DEV__) console.warn('[auth] getSession:', e);
        return null;
      }
    };
    let active = await readOnce();
    // refreshSession()은 refresh_token이 무효하면 /auth/v1/token POST 401을 일으킬 수 있다.
    // 로그아웃/만료 상태에서 잘못 호출되지 않도록 여기서는 getSession 재시도만 사용한다.
    if (!active) {
      await new Promise((r) => setTimeout(r, Platform.OS === 'web' ? 120 : 80));
      active = await readOnce();
    }
    if (!active && Platform.OS === 'web') {
      await new Promise((r) => setTimeout(r, 200));
      active = await readOnce();
    }
    return active;
  };

  const onPressOpenDreamFromResult = async () => {
    if (session) {
      setCurrentScreen('dream');
      return;
    }
    const active = await resolveActiveAuthSession();
    if (active) {
      setSession(active);
      setCurrentScreen('dream');
      return;
    }
    setLoginReturnScreen(currentScreen === 'welcome' ? 'welcome' : 'result');
    loginOAuthResumeTargetRef.current = 'dream';
    setLoginSheetOpen(true);
  };

  const onResultTabHome = useCallback(() => {
    const fromHistory = currentScreen === 'vietlottHistory';
    const leavingTabScreen =
      currentScreen === 'dream' ||
      currentScreen === 'dreamJournal' ||
      currentScreen === 'user' ||
      currentScreen === 'welcome';
    if (fromHistory || leavingTabScreen) {
      setCurrentScreen('result');
    }
    const scrollResultToTop = () => {
      try {
        resultCollapsibleScrollY.setValue(0);
        resultMainScrollRef.current?.scrollTo({ y: 0, animated: true });
      } catch {
        /* noop */
      }
      if (Platform.OS === 'web') {
        const node = (
          resultMainScrollRef.current as unknown as { getScrollableNode?: () => HTMLElement | null }
        )?.getScrollableNode?.();
        if (node) node.scrollTop = 0;
      }
      showFloatingTabBar();
    };
    if (fromHistory || leavingTabScreen) {
      requestAnimationFrame(scrollResultToTop);
    } else {
      scrollResultToTop();
    }
  }, [currentScreen, resultCollapsibleScrollY, showFloatingTabBar]);

  const onResultTabDream = useCallback(() => {
    void onPressOpenDreamFromResult();
  }, [onPressOpenDreamFromResult]);

  const onResultTabUser = useCallback(() => {
    setCurrentScreen('user');
  }, []);

  const onPressAuthShortcutFromResult = async () => {
    if (!isLoggedIn) return;
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } finally {
      setSession(null);
    }
  };

  const onPressGoogleLogin = async () => {
    if (!googleWebClientId) {
      Alert.alert(
        'Google 로그인 설정 필요',
        'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID 값을 .env에 설정해 주세요.',
      );
      return;
    }

    if (Platform.OS === 'web') {
      setIsGoogleSigningIn(true);
      onConfirmWebGoogleLogin().catch(() => null);
      return;
    }

    setIsGoogleSigningIn(true);
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      await GoogleSignin.signIn();
      const { idToken } = await GoogleSignin.getTokens();

      if (!idToken) {
        throw new Error('Google ID 토큰을 가져오지 못했습니다.');
      }

      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: idToken,
      });
      if (error) throw error;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google 로그인에 실패했습니다.';
      Alert.alert('로그인 실패', message);
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const onConfirmWebGoogleLogin = async () => {
    setIsGoogleSigningIn(true);
    const resume: AuthResumeState = {
      currentScreen: loginOAuthResumeTargetRef.current,
      dreamInput,
      luckyResult,
    };
    try {
      await AsyncStorage.setItem(AUTH_RESUME_KEY, JSON.stringify(resume));
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.sessionStorage.setItem(AUTH_RESUME_WEB_KEY, JSON.stringify(resume));
      }

      if (Platform.OS !== 'web' || typeof window === 'undefined') {
        return;
      }

      const redirectTo = getOAuthRedirectTo();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: { prompt: 'select_account' },
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      const url = data.url;
      if (!url) {
        throw new Error('OAuth URL을 받지 못했습니다.');
      }

      const w = 520;
      const h = 640;
      const left = window.screenX + Math.max(0, (window.outerWidth - w) / 2);
      const top = window.screenY + Math.max(0, (window.outerHeight - h) / 2);
      const popup = window.open(
        url,
        'vnlotto_google_oauth',
        `width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`,
      );
      if (!popup) {
        throw new Error('팝업이 차단되었습니다. 브라우저에서 이 사이트의 팝업을 허용해 주세요.');
      }

      const deadlineMs = Date.now() + 180_000;
      while (Date.now() < deadlineMs) {
        const { data: sess } = await supabase.auth.getSession();
        if (sess.session) {
          try {
            popup.close();
          } catch {
            /* ignore */
          }
          const active = await sanitizeStoredAuthSession(supabase);
          setSession(active);
          return;
        }
        if (popup.closed) {
          break;
        }
        await new Promise<void>((r) => setTimeout(r, 450));
      }

      try {
        popup.close();
      } catch {
        /* ignore */
      }
      const { data: final } = await supabase.auth.getSession();
      if (!final.session) {
        throw new Error('로그인이 완료되지 않았습니다.');
      }
      const active = await sanitizeStoredAuthSession(supabase);
      setSession(active);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Google 로그인에 실패했습니다.';
      Alert.alert('로그인 실패', message);
    } finally {
      setIsGoogleSigningIn(false);
    }
  };

  const loginBottomSheet = (
    <LoginBottomSheet
      visible={loginSheetOpen}
      onClose={() => setLoginSheetOpen(false)}
      onPressGoogle={onPressGoogleLogin}
      onPressApple={loginComingSoonApple}
      onPressZalo={loginComingSoonZalo}
      isGoogleSigningIn={isGoogleSigningIn}
      isAuthBootstrapping={isAuthBootstrapping}
      isLoggedIn={isLoggedIn}
      loggedInEmail={loggedInEmail}
    />
  );

  if (isBootstrapping) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <View style={styles.resultContainer}>
          <Text style={styles.resultTitle}>불러오는 중... / Dang tai...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (currentScreen === 'result') {
    return (
      <>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <View style={styles.mainShell}>
          <View style={styles.appHeaderFixedWrap} pointerEvents="box-none">
            <AppHeaderBrand showBranding={false} resultTopShade />
          </View>
          <CollapsibleStickyBar
            scrollY={resultCollapsibleScrollY}
            title={RESULT_SCREEN_CHROME.screenTitle}
            centerTitle={RESULT_SCREEN_CHROME.centerTitle}
            onEditPress={goToSubscriptionSettings}
            editAccessibilityLabel="구독 설정 화면으로 이동"
            leftActionIcon="equalizer"
            stickyBgMaxOpacity={RESULT_SCREEN_CHROME.stickyBgMaxOpacity}
            fixedTopTitle={RESULT_SCREEN_CHROME.fixedTopTitle}
          />
          <Animated.ScrollView
            ref={resultMainScrollRef}
            style={[styles.mainScroll, styles.collapsibleScreenScrollHost]}
            keyboardShouldPersistTaps="handled"
            onScroll={onResultMainScrollAnimated}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.collapsibleScreenScrollContent,
              { paddingTop: resultScrollPaddingTop },
            ]}
          >
            <View style={[styles.collapsibleScrollBody, styles.resultScrollBody]}>
          <GlassPanel style={styles.resultSection}>
            <Text style={styles.resultSectionTitle}>빠른검색</Text>
            <View style={styles.traditionalHistoryCheckRow}>
              <TextInput
                value={historyCheckText}
                onChangeText={onHistoryCheckSixChange}
                style={styles.traditionalHistoryCheckTextInput}
                placeholder="숫자6자리 입력해주세요"
                placeholderTextColor="rgba(148,163,184,0.65)"
                keyboardType="number-pad"
                inputMode="numeric"
                maxLength={6}
                autoCorrect={false}
                autoCapitalize="none"
                accessibilityLabel="빠른검색용 번호 6자리, 숫자만"
              />
              <GlassButton
                label="조회"
                onPress={() => void onPressScanTraditionalHistory()}
                disabled={historyCheckLoading || !historyCheckSubmitReady}
                loading={historyCheckLoading}
                variant="primary"
                style={[
                  styles.traditionalHistoryCheckCta,
                  !historyCheckSubmitReady && !historyCheckLoading && styles.traditionalHistoryCheckCtaDisabled,
                ]}
              />
            </View>
          </GlassPanel>

          <GlassPanel style={styles.resultSection}>
            <Text style={styles.resultSectionTitle}>표시 성·추첨일 / Tinh • Ngay</Text>
            <View style={styles.dateRow}>
              <Pressable
                onPress={() => setProvincePickerOpen(true)}
                style={[
                  styles.dateInput,
                  styles.dateInputPressable,
                  styles.provinceComboFlex,
                  styles.provinceTriggerRow,
                ]}
                accessibilityRole="button"
                accessibilityLabel="전통복권 표시 지역 선택, 바텀시트에서 미 연과 성 선택"
              >
                <Text
                  style={[styles.dateInputDisplay, styles.provinceTriggerLabel]}
                  numberOfLines={2}
                >
                  {browseDisplayLabel}
                </Text>
                <Text style={styles.provinceFieldChevron}>▾</Text>
              </Pressable>
              <Pressable
                onPress={() => setResultDatePickerOpen(true)}
                style={[styles.dateInput, styles.dateInputPressable, styles.provinceComboFlex]}
                accessibilityRole="button"
                accessibilityLabel="전통 복권 추첨일 선택"
              >
                <Text style={styles.dateInputDisplay}>
                  {selectedDateInput.trim()
                    ? isoToDdMmYyyy(selectedDateInput)
                    : '달력에서 날짜 선택'}
                </Text>
              </Pressable>
            </View>
            <Modal
              transparent
              animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
              visible={resultDatePickerOpen}
              onRequestClose={() => setResultDatePickerOpen(false)}
            >
              <View style={styles.provinceSheetRoot}>
                <Pressable
                  style={[StyleSheet.absoluteFill, styles.provinceSheetBackdrop]}
                  onPress={() => setResultDatePickerOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                />
                <View
                  style={[styles.provinceSheetCard, styles.datePickerBottomCard]}
                  pointerEvents="box-none"
                >
                  <View style={styles.provinceSheetGrabberRail}>
                    <View style={styles.provinceSheetGrabber} />
                  </View>
                  <Text style={styles.datePickerSheetTitle}>날짜 선택</Text>
                  {Platform.OS === 'web' ? (
                    <View style={styles.datePickerWebInputWrap}>
                      {createElement('input', {
                        type: 'date',
                        'aria-label': '전통 복권 추첨일 선택',
                        value: selectedDateInput.trim() ? selectedDateInput.trim().slice(0, 10) : '',
                        onChange: (e: { target?: { value?: string } }) => {
                          const v = e.target?.value;
                          const iso = normalizeUserOrApiDateToIso(v ?? '');
                          if (iso) setSelectedDateInput(iso);
                        },
                        style: webDatePickerSheetInputStyle,
                      } as Record<string, unknown>)}
                    </View>
                  ) : (
                    <DateTimePicker
                      mode="date"
                      display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                      value={parseIsoToLocalDate(selectedDateInput)}
                      onChange={(_, picked) => {
                        if (picked) setSelectedDateInput(formatLocalIsoYmd(picked));
                      }}
                    />
                  )}
                  <GlassButton
                    label="완료"
                    onPress={() => setResultDatePickerOpen(false)}
                    variant="secondary"
                    fullWidth
                    style={styles.datePickerDoneInSheet}
                  />
                </View>
              </View>
            </Modal>
            <Modal
              transparent
              animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
              visible={provincePickerOpen}
              onRequestClose={() => setProvincePickerOpen(false)}
            >
              <View style={styles.provinceSheetRoot}>
                <Pressable
                  style={[StyleSheet.absoluteFill, styles.provinceSheetBackdrop]}
                  onPress={() => setProvincePickerOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel="닫기"
                />
                <View style={styles.provinceSheetCard}>
                  <View style={styles.provinceSheetGrabberRail}>
                    <View style={styles.provinceSheetGrabber} />
                  </View>
                  <Text style={styles.provinceSheetTitle}>표시 성 / Chọn tỉnh</Text>
                  <Text style={styles.provincePickerHint}>북부·중부·남부(miền)별 전통복권을 골라요</Text>
                  <ScrollView
                    style={styles.provincePickerScroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator
                  >
                    {REGIONS.map((region) => (
                      <View key={region.key} style={styles.provincePickerSection}>
                        <GoldGradientSurface
                          active={
                            resultBrowseScope === 'region' && resultBrowseRegion === region.key
                          }
                          onPress={() => {
                            setResultBrowseScope('region');
                            setResultBrowseRegion(region.key);
                            setResultBrowseProvince(PROVINCES[region.key][0]);
                            setProvincePickerOpen(false);
                          }}
                          borderRadius={16}
                          paddingVertical={14}
                          paddingHorizontal={16}
                          style={styles.provincePickerRegionRow}
                        >
                          <Text
                            style={[
                              styles.provincePickerSectionTitle,
                              resultBrowseScope === 'region' &&
                                resultBrowseRegion === region.key &&
                                goldGradientActiveTextStyle(),
                            ]}
                          >
                            {region.ko}
                          </Text>
                        </GoldGradientSurface>
                        {PROVINCES[region.key].map((province) => {
                          const active =
                            resultBrowseScope === 'province' &&
                            resultBrowseRegion === region.key &&
                            resultBrowseProvince === province;
                          return (
                            <GoldGradientSurface
                              key={`${region.key}-${province}`}
                              active={active}
                              onPress={() => {
                                setResultBrowseScope('province');
                                setResultBrowseRegion(region.key);
                                setResultBrowseProvince(province);
                                setProvincePickerOpen(false);
                              }}
                              borderRadius={14}
                              paddingVertical={14}
                              paddingHorizontal={16}
                              style={styles.provincePickerRow}
                            >
                              <Text
                                style={[
                                  styles.provincePickerRowText,
                                  active && goldGradientActiveTextStyle(),
                                ]}
                                numberOfLines={2}
                              >
                                {province}
                              </Text>
                            </GoldGradientSurface>
                          );
                        })}
                      </View>
                    ))}
                  </ScrollView>
                  <GlassButton
                    label="닫기"
                    onPress={() => setProvincePickerOpen(false)}
                    variant="secondary"
                    fullWidth
                    style={styles.provinceSheetCloseBtn}
                  />
                </View>
              </View>
            </Modal>
          </GlassPanel>

          <View style={styles.resultTraditionalShell}>
            <GlassPanel style={[styles.resultSection, styles.resultTraditionalCard]}>
              <Text style={styles.resultSectionTitle}>전통 복권 / Xo so kien thiet</Text>
              {!isLoadingResults && traditionalRows.length > 0 ? (
                <NavyGradientSegmentTabs
                  tabs={PRIZE_DISPLAY_SEGMENTS.map((seg) => ({
                    key: seg.key,
                    label: seg.label,
                    accessibilityLabel: seg.label,
                  }))}
                  value={prizeDisplayMode}
                  onChange={setPrizeDisplayMode}
                />
              ) : null}
              {isLoadingResults ? (
                <ActivityIndicator size="large" color="#d1d5db" style={styles.loader} />
              ) : traditionalColumns.length === 0 ? (
                <Text style={styles.emptyLotteryText}>결과를 준비 중입니다.</Text>
              ) : null}
            {!isLoadingResults && traditionalColumns.length > 0 ? (
              <View style={styles.traditionalTableBleed}>
                {resultBrowseScope === 'province' ? (
                  <View style={styles.tableWrap}>
                    <View style={[styles.tableRow, styles.tableHeaderRow]}>
                      <Text style={[styles.tableHeaderCell, styles.tableRankCol, styles.tableCellCenter]}>G</Text>
                      <Text style={[styles.tableHeaderCell, styles.tableNumberCol, styles.tableCellCenter]}>
                        {traditionalColumns[0]?.province || resultBrowseProvince}
                      </Text>
                    </View>
                    {PRIZE_FIELDS.map((item, idx) => (
                      <View
                        key={`single-${item.key}`}
                        style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                      >
                        <Text style={[styles.tableCell, styles.tableRankCol, styles.tableCellCenter]}>
                          {PRIZE_SHORT_LABEL[item.key] || item.label}
                        </Text>
                        <View
                          style={[styles.tableCell, styles.tableNumberCol, styles.prizeCellContainer]}
                        >
                          {renderTraditionalPrizeCell(traditionalColumns[0]?.prizes?.[item.key], item.key)}
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.regionTableOuter}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator
                      style={styles.regionTableScroll}
                      contentContainerStyle={regionTableScrollContentStyle}
                    >
                      <View>
                        <View style={[styles.tableRow, styles.tableHeaderRow]}>
                          <View style={[styles.regionTableRankHead, { width: regionRankWidth }]}>
                            <Text style={[styles.tableHeaderCell, styles.tableCellCenter]}>G</Text>
                          </View>
                          {traditionalColumns.map((row, idx) => {
                            const province = String(row.province || '').trim() || resultBrowseRegionLabel;
                            return (
                              <Text
                                key={`head-${row.id}-${idx}`}
                                style={[
                                  styles.tableHeaderCell,
                                  styles.tableCellCenter,
                                  styles.regionTableDataCol,
                                  { width: regionDataWidth },
                                ]}
                                numberOfLines={2}
                              >
                                {province}
                              </Text>
                            );
                          })}
                        </View>
                        {PRIZE_FIELDS.map((item, idx) => (
                          <View
                            key={`line-${item.key}`}
                            style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                          >
                            <View
                              style={[styles.regionTableRankBody, styles.prizeCellContainer, { width: regionRankWidth }]}
                            >
                              <Text style={[styles.tableCell, styles.tableCellCenter]}>
                                {PRIZE_SHORT_LABEL[item.key] || item.label}
                              </Text>
                            </View>
                            {traditionalColumns.map((row, cidx) => (
                              <View
                                key={`cell-${row.id}-${item.key}-${cidx}`}
                                style={[
                                  styles.tableCell,
                                  styles.regionTableDataCol,
                                  { width: regionDataWidth },
                                  styles.prizeCellContainer,
                                ]}
                              >
                                {renderTraditionalPrizeCell(row.prizes?.[item.key], item.key)}
                              </View>
                            ))}
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                )}
              </View>
            ) : null}
            </GlassPanel>
            <ResultAdBannerSlot />
          </View>

          <GlassPanel style={[styles.resultSection, styles.vietlottSectionPanel]}>
            <View style={styles.vietlottSectionHeader}>
              <View style={styles.vietlottSectionHeaderText}>
                <Text style={styles.resultSectionTitle}>추첨식 복권 / Vietlott</Text>
                <Text style={styles.vietlottSectionCaption}>
                  최신 추첨 결과 · 역대 당첨번호는 카드별 모두보기
                </Text>
              </View>
              <Pressable
                onPress={() => setVietlottSearchSheetVisible(true)}
                style={({ pressed }) => [
                  styles.vietlottMatchChip,
                  pressed && styles.vietlottMatchChipPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="내 번호 직접 맞추기, 추첨식 복권 검색 바텀 시트 열기"
              >
                <Text style={styles.vietlottMatchChipText}>🔍 내 번호 직접 맞추기</Text>
              </Pressable>
            </View>
            {isLoadingResults ? (
              <ActivityIndicator size="large" color="#d1d5db" style={styles.loader} />
            ) : selectedLotteries.length === 0 ? (
              <Text style={styles.emptyLotteryText}>선택된 추첨식 복권이 없습니다.</Text>
            ) : (
              selectedLotteries.map((lottery) => {
                const rt = LOTTERY_TYPE_MAP[lottery];
                const fromToday = rt ? drawRows.find((row) => row.result_type === rt) : undefined;
                const waitingFallback = !!(rt && !fromToday && !(rt in vietlottFallbackRows));
                const fallbackResolved = rt && !fromToday ? vietlottFallbackRows[rt] : undefined;
                const displayRow: LotteryResultRow | undefined =
                  fromToday ?? (fallbackResolved === null ? undefined : fallbackResolved) ?? undefined;
                const showMeta = !!(displayRow && rt);
                return (
                  <View key={lottery} style={styles.lotteryResultCard}>
                    <View style={styles.lotteryTitleRow}>
                      <View style={styles.lotteryTitleLeft}>
                        {!!LOTTERY_ICON_MAP[lottery] && (
                          <Image
                            source={{ uri: LOTTERY_ICON_MAP[lottery] }}
                            style={styles.lotteryLogo}
                            resizeMode="contain"
                          />
                        )}
                        <View style={styles.lotteryNameMetaCol}>
                          <Text style={styles.lotteryResultTitle} numberOfLines={2}>
                            {lottery}
                          </Text>
                          {showMeta && displayRow ? (
                            <>
                              <Text style={styles.vietlottMetaLine}>
                                추첨일{' '}
                                {isoToDdMmYyyy(displayRow.draw_date) || displayRow.draw_date || '-'}
                              </Text>
                              <Text style={styles.vietlottMetaLine}>
                                회차 {formatDrawResultKy(displayRow.metadata)}
                              </Text>
                            </>
                          ) : null}
                          {waitingFallback ? (
                            <View style={styles.vietlottMetaLoadingRow}>
                              <ActivityIndicator size="small" color="#93c5fd" />
                              <Text style={styles.vietlottMetaLine}>최근 회차 조회 중…</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                      <Pressable
                        onPress={() => {
                          setVietlottHistoryInitialLottery(lottery);
                          setCurrentScreen('vietlottHistory');
                        }}
                        style={styles.lotteryHistoryLink}
                        hitSlop={6}
                      >
                        <Text style={styles.lotteryHistoryLinkText}>모두보기</Text>
                      </Pressable>
                    </View>
                    {showMeta && displayRow ? (
                      displayRow.result_type === 'keno' ? (
                        <View style={styles.kenoCardWrap}>
                          <View style={styles.kenoTagRow}>
                            {(() => {
                              const k = getKenoMeta(displayRow);
                              return (
                                <>
                                  <View style={[styles.kenoTag, styles.kenoTagBig]}>
                                    <Text style={styles.kenoTagText}>Big {k.big || '-'}</Text>
                                  </View>
                                  <View style={[styles.kenoTag, styles.kenoTagSmall]}>
                                    <Text style={styles.kenoTagText}>Small {k.small || '-'}</Text>
                                  </View>
                                </>
                              );
                            })()}
                          </View>
                          <View style={styles.kenoBallGrid}>
                            {getKenoMeta(displayRow).nums.map((num, idx) => {
                              const display = formatBallWithMode(num, prizeDisplayMode);
                              return (
                                <LuckRedGradientBall key={`${lottery}-keno-${num}-${idx}`} size="mini">
                                  {display}
                                </LuckRedGradientBall>
                              );
                            })}
                          </View>
                        </View>
                      ) : displayRow.result_type === 'max3d' || displayRow.result_type === 'max3dpro' ? (
                        <View style={styles.max3dHighlightWrap}>
                          <Text style={styles.max3dHighlightLabel}>Giải Đặc Biệt</Text>
                          {(() => {
                            const cells = getMax3DSixDigitCells(displayRow);
                            return (
                              <View style={styles.max3dLuckRow}>
                                <View style={styles.max3dLuckGroup}>
                                  {cells.slice(0, 3).map((d, idx) => (
                                    <LuckRedGradientBall key={`${lottery}-m3d-l-${idx}`} size="digit">
                                      {d}
                                    </LuckRedGradientBall>
                                  ))}
                                </View>
                                <View style={styles.max3dLuckGap} />
                                <View style={styles.max3dLuckGroup}>
                                  {cells.slice(3, 6).map((d, idx) => (
                                    <LuckRedGradientBall key={`${lottery}-m3d-r-${idx}`} size="digit">
                                      {d}
                                    </LuckRedGradientBall>
                                  ))}
                                </View>
                              </View>
                            );
                          })()}
                        </View>
                      ) : (
                        <View style={styles.ballRow}>
                          {(() => {
                            const parts = getDrawDisplayParts(displayRow);
                            const pad =
                              parts.main.length >= 6
                                ? parts.main
                                : [...parts.main, ...Array.from({ length: 6 - parts.main.length }, () => '--')];
                            return { main: pad.slice(0, 6), bonus: parts.bonus || '--' };
                          })().main.map((num, index) => {
                            const display = formatBallWithMode(num, prizeDisplayMode);
                            return (
                              <View
                                key={`${lottery}-${num}-${index}`}
                                style={styles.vietlottMainBallHost}
                              >
                                <LuckRedGradientBall size="digit">{display}</LuckRedGradientBall>
                              </View>
                            );
                          })}
                          {displayRow.result_type === 'power655' ? (
                            <>
                              <Text style={styles.powerPlusMark}>+</Text>
                              {(() => {
                                const parts = getDrawDisplayParts(displayRow);
                                const bonusDisplay = formatBallWithMode(parts.bonus || '--', prizeDisplayMode);
                                return (
                                  <View style={styles.vietlottBonusBallHost}>
                                    <LuckRedGradientBall size="digit">{bonusDisplay}</LuckRedGradientBall>
                                  </View>
                                );
                              })()}
                            </>
                          ) : null}
                        </View>
                      )
                    ) : null}
                  </View>
                );
              })
            )}
          </GlassPanel>

          <LotteryResultBannerAd />

          {!isLoadingResults && !!resultError && (
            <FadeSlideIn delay={120}>
              <GlassCard style={{ marginBottom: MODERN_SPACE.sectionGap }}>
              <Text style={styles.resultNoticeText}>데이터 조회 오류: {resultError}</Text>
              </GlassCard>
            </FadeSlideIn>
          )}

            </View>
        </Animated.ScrollView>
        <AppFloatingTabDock
          activeTab="home"
          onPressHome={onResultTabHome}
          onPressDream={onResultTabDream}
          onPressUser={onResultTabUser}
          opacity={floatingTabBarOpacity}
          translateY={floatingTabBarTranslateY}
        />
        <AdmobTestBanner />
        </View>
      </SafeAreaView>
      <TraditionalHistoryCheckBottomSheet
        visible={historyCheckSheetVisible}
        isLoading={historyCheckLoading}
        hasRun={historyCheckHasRun}
        error={historyCheckError}
        queryDigits={historyCheckText}
        listItems={quickSearchListItems}
        drawById={quickSearchDrawById}
        onClose={() => setHistoryCheckSheetVisible(false)}
      />
      <VietlottSearchBottomSheet
        visible={vietlottSearchSheetVisible}
        searching={vietlottSearchLoading}
        resultMessage={vietlottSearchMessage}
        resultOk={vietlottSearchOk}
        initialGame={vietlottSheetInitialGame}
        onClose={closeVietlottSearchSheet}
        onSearch={(payload) => {
          void handleVietlottSheetSearch(payload);
        }}
      />
      {loginBottomSheet}
    </>
    );
  }

  if (currentScreen === 'user') {
    return (
      <>
        <View style={styles.mainShell}>
          <UserAccountScreen
            onBack={() => setCurrentScreen('result')}
            onMainScroll={handleFloatingTabBarScroll}
            isLoggedIn={isLoggedIn}
            displayName={loggedInProfile.displayName}
            emailLine={loggedInEmail || 'Google 로그인됨'}
            avatarUrl={loggedInProfile.avatarUrl}
            onPressLogout={onPressAuthShortcutFromResult}
            onPressGoogle={() => {
              loginOAuthResumeTargetRef.current = 'user';
              void onPressGoogleLogin();
            }}
            isGoogleSigningIn={isGoogleSigningIn}
            isAuthBootstrapping={isAuthBootstrapping}
          />
          <AppFloatingTabDock
            activeTab="user"
            onPressHome={onResultTabHome}
            onPressDream={onResultTabDream}
            onPressUser={onResultTabUser}
            opacity={floatingTabBarOpacity}
            translateY={floatingTabBarTranslateY}
          />
        </View>
        {loginBottomSheet}
        <AdmobTestBanner />
      </>
    );
  }

  if (currentScreen === 'vietlottHistory') {
    return (
      <>
        <DrawLotteryHistoryScreen
          key={vietlottHistoryInitialLottery}
          initialLotteryLabel={vietlottHistoryInitialLottery}
          prizeDisplayMode={prizeDisplayMode}
          luckyResult={luckyResult}
          onBack={() => setCurrentScreen('result')}
          onTabHome={onResultTabHome}
          onTabDream={onResultTabDream}
          onTabUser={onResultTabUser}
        />
        <AdmobTestBanner />
        {loginBottomSheet}
      </>
    );
  }

  if (currentScreen === 'dreamJournal') {
    return (
      <>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="light" />
          <View style={styles.mainShell}>
            <MyDreamJournalScreen
              session={session}
              onBack={() => setCurrentScreen(journalReturnScreen)}
              onMainScroll={handleFloatingTabBarScroll}
            />
            <AppFloatingTabDock
              activeTab="dream"
              onPressHome={onResultTabHome}
              onPressDream={onResultTabDream}
              onPressUser={onResultTabUser}
              opacity={floatingTabBarOpacity}
              translateY={floatingTabBarTranslateY}
            />
          </View>
          {loginBottomSheet}
        </SafeAreaView>
      </>
    );
  }

  if (currentScreen === 'dream') {
    return (
      <>
        <View style={styles.mainShell}>
        <DreamAnalysisScreen
          onMainScroll={handleFloatingTabBarScroll}
          dreamInput={dreamInput}
          onDreamInputChange={setDreamInput}
          dreamLotteryKind={dreamLotteryKind}
          onDreamLotteryKindChange={setDreamLotteryKind}
          dreamLotteryPickerOptions={dreamLotteryPickerOptions}
          dreamImageEnabled={dreamImageEnabled}
          onDreamImageEnabledChange={setDreamImageEnabled}
          onPressGenerate={onPressGenerateLuckyNumbers}
          isGeneratingLucky={isGeneratingLucky}
          luckyError={luckyError}
          luckyResult={luckyResult}
          revealedLuckyCount={revealedLuckyCount}
          luckyBallAnimations={luckyBallAnimations}
          luckyCardAnimation={luckyCardAnimation}
          luckyGlowAnimation={luckyGlowAnimation}
          goldenBellCount={goldenBellCount}
          fortuneSheetVisible={fortuneSheetVisible}
          fortuneSheetMilestone={fortuneSheetMilestone}
          onCloseFortuneSheet={closeFortuneSheet}
          onBackToResult={() => setCurrentScreen('result')}
          onPressOpenDreamJournal={() => {
            if (!session?.user) {
              Alert.alert('로그인 필요', 'AI 행운번호 기록은 로그인한 뒤 이용할 수 있어요.');
              return;
            }
            setJournalReturnScreen('dream');
            setCurrentScreen('dreamJournal');
          }}
        />
        <AppFloatingTabDock
          activeTab="dream"
          onPressHome={onResultTabHome}
          onPressDream={onResultTabDream}
          onPressUser={onResultTabUser}
          opacity={floatingTabBarOpacity}
          translateY={floatingTabBarTranslateY}
        />
        </View>
        <DreamDemographicsModal
          visible={dreamDemographicsModalOpen}
          onSave={handleDreamDemographicsSave}
          onSkip={handleDreamDemographicsSkip}
          saving={dreamDemographicsSaveBusy}
        />
        <AdmobTestBanner />
      </>
    );
  }

  return (
    <>
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.mainShell}>
          <View style={styles.appHeaderFixedWrap} pointerEvents="box-none">
            <AppHeaderBrand showBranding={false} resultTopShade />
          </View>
          <CollapsibleStickyBar
            scrollY={welcomeCollapsibleScrollY}
            title={WELCOME_SCREEN_CHROME.screenTitle}
            centerTitle={WELCOME_SCREEN_CHROME.centerTitle}
            stickyBgMaxOpacity={WELCOME_SCREEN_CHROME.stickyBgMaxOpacity}
            fixedTopTitle={WELCOME_SCREEN_CHROME.fixedTopTitle}
          />
      <Animated.ScrollView
        ref={welcomeMainScrollRef}
        style={[styles.mainScroll, styles.collapsibleScreenScrollHost]}
        keyboardShouldPersistTaps="handled"
        onScroll={onWelcomeScrollAnimated}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.collapsibleScreenScrollContent,
          { paddingTop: welcomeScrollPaddingTop },
        ]}
      >
        <View style={[styles.collapsibleScrollBody, styles.welcomeScrollBody]}>
        <FadeSlideIn delay={0}>
          <GlassCard style={{ marginBottom: 0 }}>
          <Text style={styles.sectionTitle}>지역 선택 / Chon khu vuc</Text>
          <View style={styles.regionGrid}>
            {REGIONS.map((region) => {
              const active = selectedRegion === region.key;
              return (
                <GoldGradientSurface
                  key={region.key}
                  active={active}
                  onPress={() => onSelectRegion(region.key)}
                  borderRadius={18}
                  paddingVertical={14}
                  paddingHorizontal={14}
                  contentAlign="center"
                  style={styles.regionChipSurface}
                >
                  <Text
                    style={[styles.regionChipLabel, active && goldGradientActiveTextStyle()]}
                    numberOfLines={1}
                  >
                    {regionChipVietnameseLabel(region.ko)}
                  </Text>
                </GoldGradientSurface>
              );
            })}
          </View>
          </GlassCard>
        </FadeSlideIn>

        <FadeSlideIn delay={130}>
          <GlassCard style={{ marginBottom: 0 }}>
          <Text style={styles.sectionTitle}>세부 지역 / Tinh thanh</Text>
          <View style={[styles.chipWrap, { gap: welcomeProvinceGrid.gap }]}>
            {welcomeProvinceRows.map((row, rowIndex) => (
              <View
                key={`province-row-${rowIndex}`}
                style={[styles.provinceChipRow, { gap: welcomeProvinceGrid.gap }]}
              >
                {row.map((province) => {
                  const active = selectedProvince === province;
                  return (
                    <GoldGradientSurface
                      key={province}
                      active={active}
                      onPress={() => onSelectProvinceChip(province)}
                      borderRadius={999}
                      paddingVertical={14}
                      paddingHorizontal={10}
                      contentAlign="center"
                      style={styles.provinceChipCellFlex}
                    >
                      <Text
                        style={[styles.chipText, active && goldGradientActiveTextStyle()]}
                        numberOfLines={2}
                      >
                        {province}
                      </Text>
                    </GoldGradientSurface>
                  );
                })}
              </View>
            ))}
          </View>
          </GlassCard>
        </FadeSlideIn>

        <FadeSlideIn delay={170}>
          <GlassCard style={{ marginBottom: 0 }}>
          <Text style={styles.resultSectionTitle}>복권 종류 / Loai ve so</Text>
          <Text style={styles.helperText}>조회할 추첨식 복권을 선택하세요.</Text>
          <View style={styles.lotteryWrap}>
            {LOTTERIES.map((lottery) => {
              const active = selectedLotteries.includes(lottery);
              return (
                <NavyGradientSelectChip
                  key={lottery}
                  active={active}
                  onPress={() => onToggleLottery(lottery)}
                  style={styles.lotteryOptionChip}
                >
                  <View style={styles.lotteryChipContent}>
                    {active ? (
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={GLASS_BUTTON.accent}
                        style={styles.lotteryCheck}
                      />
                    ) : (
                      <View style={styles.lotteryCheckPlaceholder} />
                    )}
                    {!!LOTTERY_ICON_MAP[lottery] && (
                      <Image
                        source={{ uri: LOTTERY_ICON_MAP[lottery] }}
                        style={styles.lotteryOptionLogo}
                        resizeMode="contain"
                        accessibilityIgnoresInvertColors
                      />
                    )}
                    <Text
                      style={[
                        styles.lotteryText,
                        active ? glassChipActiveTextStyle() : glassChipIdleTextStyle(),
                      ]}
                      numberOfLines={1}
                    >
                      {lottery}
                    </Text>
                  </View>
                </NavyGradientSelectChip>
              );
            })}
          </View>
          </GlassCard>
        </FadeSlideIn>

        <FadeSlideIn delay={210}>
          <View style={styles.welcomeGoldCtaWrap}>
            <GoldGradientCtaButton
              label={isSavingHistory ? '저장 중... / Dang luu...' : '구독 복권 저장 (Luu ve dang ky)'}
              onPress={onPressViewResult}
              disabled={isSavingHistory}
            />
          </View>
        </FadeSlideIn>
        </View>
      </Animated.ScrollView>
      <AppFloatingTabDock
        activeTab="home"
        onPressHome={onResultTabHome}
        onPressDream={onResultTabDream}
        onPressUser={onResultTabUser}
        opacity={floatingTabBarOpacity}
        translateY={floatingTabBarTranslateY}
      />
      <AdmobTestBanner />
      </View>
    </SafeAreaView>
    {loginBottomSheet}
    </>
  );
}