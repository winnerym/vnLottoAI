import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  buildVietlottSearchPayload,
  createEmptyVietlottDraft,
  getVietlottGameConfig,
  isVietlottSearchReady,
  padSelectionHint,
  type VietlottGameKey,
  type VietlottSearchMode,
  type VietlottSearchPayload,
  VIETLOTT_GAME_CONFIGS,
} from '../../lib/vietlottSearchConfig';
import {
  computePreviewHighlights,
  fetchVietlottDrawPreview,
  type VietlottDrawPreview,
} from '../../lib/vietlottDrawPreview';
import {
  formatLocalIsoYmd,
  isoToDdMmYyyy,
  normalizeUserOrApiDateToIso,
  parseIsoToLocalDate,
  vnTodayIso,
} from '../../lib/lotteryDateFormat';
import { MODERN_SPACE } from '../../theme/modernLayout';
import { VIETLOTT_SEARCH } from '../../theme/vietlottSearchTheme';
import { GoldGradientCtaButton } from '../GoldGradientCtaButton';
import { VietlottDrawPreviewPanel } from './VietlottDrawPreviewPanel';
import { VietlottLottoGridPad } from './VietlottLottoGridPad';
import { VietlottMax3DKeypad } from './VietlottMax3DKeypad';

export type { VietlottSearchPayload };

type PreviewUi =
  | { phase: 'idle' }
  | { phase: 'loading' }
  | { phase: 'found'; preview: VietlottDrawPreview }
  | { phase: 'not_found' }
  | { phase: 'error'; message: string };

function criteriaReadyForPreview(
  searchMode: VietlottSearchMode,
  drawKy: string,
  drawDateIso: string,
): boolean {
  if (searchMode === 'draw') return drawKy.trim().length > 0;
  return !!normalizeUserOrApiDateToIso(drawDateIso);
}

const EMPTY_HIGHLIGHTS = {
  mainKeys: new Set<string>(),
  bonusHit: false,
  max3dCellIndices: new Set<number>(),
};

type Props = {
  initialGame?: VietlottGameKey;
  onGameChange?: (game: VietlottGameKey) => void;
  onSearch: (payload: VietlottSearchPayload) => void;
  submitDisabled?: boolean;
};

export function VietlottUnifiedSearch({
  initialGame = 'mega645',
  onGameChange,
  onSearch,
  submitDisabled = false,
}: Props) {
  const [draft, setDraft] = useState(() => createEmptyVietlottDraft(initialGame));
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [previewUi, setPreviewUi] = useState<PreviewUi>({ phase: 'idle' });
  const lastPreviewIdRef = useRef<number | null>(null);
  const fetchGenRef = useRef(0);

  const cfg = getVietlottGameConfig(draft.game);
  const canSubmit = isVietlottSearchReady(draft) && previewUi.phase === 'found';
  const hint = padSelectionHint(draft.game, draft.selected, draft.digits);
  const showPad = previewUi.phase === 'found';
  const showPreviewSlot = criteriaReadyForPreview(draft.searchMode, draft.drawKy, draft.drawDateIso);

  const highlights = useMemo(() => {
    if (previewUi.phase !== 'found') return EMPTY_HIGHLIGHTS;
    return computePreviewHighlights(previewUi.preview, draft.selected, draft.digits);
  }, [previewUi, draft.selected, draft.digits]);

  const setGame = useCallback(
    (game: VietlottGameKey) => {
      setDraft(createEmptyVietlottDraft(game));
      setPreviewUi({ phase: 'idle' });
      lastPreviewIdRef.current = null;
      onGameChange?.(game);
    },
    [onGameChange],
  );

  const setSearchMode = useCallback((searchMode: VietlottSearchMode) => {
    setDraft((d) => ({ ...d, searchMode, drawKy: '', drawDateIso: '', selected: new Set(), digits: '' }));
    setPreviewUi({ phase: 'idle' });
    lastPreviewIdRef.current = null;
  }, []);

  const toggleNumber = useCallback((n: number) => {
    setDraft((d) => {
      const next = new Set(d.selected);
      if (next.has(n)) {
        next.delete(n);
      } else {
        const gameCfg = getVietlottGameConfig(d.game);
        const cap = gameCfg.exactCount ?? gameCfg.maxPick ?? 10;
        if (next.size >= cap) return d;
        next.add(n);
      }
      return { ...d, selected: next };
    });
  }, []);

  const maxSelectable = useMemo(() => {
    if (cfg.exactCount != null) return cfg.exactCount;
    return cfg.maxPick;
  }, [cfg]);

  useEffect(() => {
    if (!criteriaReadyForPreview(draft.searchMode, draft.drawKy, draft.drawDateIso)) {
      setPreviewUi({ phase: 'idle' });
      return;
    }

    const gen = ++fetchGenRef.current;
    const debounceMs = draft.searchMode === 'draw' ? 480 : 0;

    const timer = setTimeout(() => {
      setPreviewUi({ phase: 'loading' });
      void fetchVietlottDrawPreview(
        draft.game,
        draft.searchMode,
        draft.drawKy,
        draft.drawDateIso,
      ).then((result) => {
        if (gen !== fetchGenRef.current) return;

        if (result.status === 'found') {
          setPreviewUi({ phase: 'found', preview: result.preview });
          if (lastPreviewIdRef.current !== result.preview.id) {
            lastPreviewIdRef.current = result.preview.id;
            setDraft((d) => ({ ...d, selected: new Set(), digits: '' }));
          }
          return;
        }
        if (result.status === 'not_found') {
          setPreviewUi({ phase: 'not_found' });
          lastPreviewIdRef.current = null;
          return;
        }
        if (result.status === 'error') {
          setPreviewUi({ phase: 'error', message: result.message });
          lastPreviewIdRef.current = null;
          return;
        }
        setPreviewUi({ phase: 'idle' });
      });
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [draft.game, draft.searchMode, draft.drawKy, draft.drawDateIso]);

  const dateLabel = draft.drawDateIso
    ? isoToDdMmYyyy(draft.drawDateIso) || draft.drawDateIso
    : '날짜 선택';

  return (
    <View style={styles.root}>
      <View style={styles.topPanel}>
        <Text style={styles.sectionLabel}>복권 종류</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.lotteryTabs}
          keyboardShouldPersistTaps="handled"
        >
          {VIETLOTT_GAME_CONFIGS.map((g) => {
            const active = draft.game === g.key;
            return (
              <Pressable
                key={g.key}
                onPress={() => setGame(g.key)}
                style={({ pressed }) => [
                  styles.lotteryChip,
                  active && styles.lotteryChipActive,
                  pressed && styles.chipPressed,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.lotteryChipText, active && styles.lotteryChipTextActive]} numberOfLines={1}>
                  {g.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[styles.sectionLabel, styles.sectionLabelSpaced]}>검색 기준</Text>
        <View style={styles.modeRow}>
          <Pressable
            onPress={() => setSearchMode('draw')}
            style={[styles.modeBtn, draft.searchMode === 'draw' && styles.modeBtnActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: draft.searchMode === 'draw' }}
          >
            <Text style={[styles.modeBtnText, draft.searchMode === 'draw' && styles.modeBtnTextActive]}>
              회차 번호
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSearchMode('date')}
            style={[styles.modeBtn, draft.searchMode === 'date' && styles.modeBtnActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: draft.searchMode === 'date' }}
          >
            <Text style={[styles.modeBtnText, draft.searchMode === 'date' && styles.modeBtnTextActive]}>
              추첨 날짜
            </Text>
          </Pressable>
        </View>

        {draft.searchMode === 'draw' ? (
          <TextInput
            value={draft.drawKy}
            onChangeText={(drawKy) => setDraft((d) => ({ ...d, drawKy }))}
            placeholder="회차 번호 입력 (예: 1234)"
            placeholderTextColor="#64748b"
            keyboardType="number-pad"
            style={styles.criteriaInput}
            accessibilityLabel="회차 번호"
          />
        ) : (
          <>
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              style={({ pressed }) => [styles.dateBtn, pressed && styles.chipPressed]}
              accessibilityRole="button"
              accessibilityLabel="추첨 날짜 선택"
            >
              <Text style={styles.dateBtnText}>추첨일자 : {dateLabel}</Text>
            </Pressable>
            <Modal
              visible={datePickerOpen}
              transparent
              animationType="fade"
              onRequestClose={() => setDatePickerOpen(false)}
            >
              <Pressable style={styles.dateModalBackdrop} onPress={() => setDatePickerOpen(false)}>
                <Pressable style={styles.dateModalSheet} onPress={(e) => e.stopPropagation()}>
                  <Text style={styles.dateModalTitle}>추첨 날짜</Text>
                  <DateTimePicker
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    value={parseIsoToLocalDate(draft.drawDateIso || vnTodayIso())}
                    onChange={(_, picked) => {
                      if (picked) {
                        setDraft((d) => ({ ...d, drawDateIso: formatLocalIsoYmd(picked) }));
                      }
                      if (Platform.OS === 'android') setDatePickerOpen(false);
                    }}
                  />
                  {Platform.OS === 'ios' ? (
                    <Pressable onPress={() => setDatePickerOpen(false)} style={styles.dateModalDone}>
                      <Text style={styles.dateModalDoneText}>완료</Text>
                    </Pressable>
                  ) : null}
                </Pressable>
              </Pressable>
            </Modal>
          </>
        )}
      </View>

      {showPreviewSlot ? (
        <VietlottDrawPreviewPanel
          loading={previewUi.phase === 'loading'}
          notFound={previewUi.phase === 'not_found'}
          preview={previewUi.phase === 'found' ? previewUi.preview : null}
          highlights={highlights}
        />
      ) : null}

      {previewUi.phase === 'error' ? (
        <Text style={styles.previewError}>{previewUi.message}</Text>
      ) : null}

      {showPad ? (
        <View style={styles.padPanel}>
          <Text style={styles.padHint}>{hint}</Text>
          {cfg.pad === 'digits' ? (
            <VietlottMax3DKeypad
              digits={draft.digits}
              slotCount={cfg.digitSlots ?? 3}
              onChangeDigits={(digits) => setDraft((d) => ({ ...d, digits }))}
            />
          ) : (
            <VietlottLottoGridPad
              min={cfg.min ?? 1}
              max={cfg.max ?? 45}
              selected={draft.selected}
              onToggle={toggleNumber}
              maxSelectable={maxSelectable}
              exactCount={cfg.exactCount}
            />
          )}
        </View>
      ) : showPreviewSlot && previewUi.phase === 'idle' ? (
        <Text style={styles.padPlaceholder}>회차 또는 날짜를 입력하면 번호 선택 패드가 열립니다.</Text>
      ) : null}

      <GoldGradientCtaButton
        label="당첨 결과 조회"
        disabled={!canSubmit || submitDisabled}
        onPress={() => onSearch(buildVietlottSearchPayload(draft))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 12,
  },
  topPanel: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.border,
    backgroundColor: VIETLOTT_SEARCH.panelBg,
    padding: MODERN_SPACE.screenX - 4,
  },
  sectionLabel: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  sectionLabelSpaced: {
    marginTop: 14,
  },
  lotteryTabs: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  lotteryChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.borderMuted,
    backgroundColor: VIETLOTT_SEARCH.cell,
  },
  lotteryChipActive: {
    borderColor: VIETLOTT_SEARCH.accent,
    backgroundColor: 'rgba(94, 234, 212, 0.12)',
  },
  lotteryChipText: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  lotteryChipTextActive: {
    color: VIETLOTT_SEARCH.accent,
    fontWeight: '800',
  },
  chipPressed: {
    opacity: 0.85,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.borderMuted,
    backgroundColor: VIETLOTT_SEARCH.cell,
    alignItems: 'center',
  },
  modeBtnActive: {
    borderColor: VIETLOTT_SEARCH.gold,
    backgroundColor: VIETLOTT_SEARCH.goldMuted,
  },
  modeBtnText: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  modeBtnTextActive: {
    color: VIETLOTT_SEARCH.gold,
    fontWeight: '800',
  },
  criteriaInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.borderMuted,
    backgroundColor: VIETLOTT_SEARCH.inputBg,
    color: VIETLOTT_SEARCH.text,
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontVariant: ['tabular-nums'],
  },
  dateBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.borderMuted,
    backgroundColor: VIETLOTT_SEARCH.inputBg,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  dateBtnText: {
    color: VIETLOTT_SEARCH.text,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  dateModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 8, 24, 0.65)',
    justifyContent: 'center',
    padding: 24,
  },
  dateModalSheet: {
    borderRadius: 16,
    backgroundColor: VIETLOTT_SEARCH.panelBg,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.border,
    padding: 16,
  },
  dateModalTitle: {
    color: VIETLOTT_SEARCH.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  dateModalDone: {
    marginTop: 12,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  dateModalDoneText: {
    color: VIETLOTT_SEARCH.accent,
    fontSize: 16,
    fontWeight: '800',
  },
  previewError: {
    color: '#fca5a5',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  padPlaceholder: {
    color: VIETLOTT_SEARCH.textMuted,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 8,
  },
  padPanel: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: VIETLOTT_SEARCH.border,
    backgroundColor: VIETLOTT_SEARCH.padBg,
    padding: 12,
    minHeight: 200,
  },
  padHint: {
    color: VIETLOTT_SEARCH.accent,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 10,
  },
});
