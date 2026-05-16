import DateTimePicker from '@react-native-community/datetimepicker';
import { createElement, useEffect, useState, type CSSProperties } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatLocalIsoYmd, parseIsoToLocalDate } from '../lib/lotteryDateFormat';
import type { DreamDemographicsGender } from '../lib/userProfileRepository';
import { MYSTIC } from '../theme/mysticTheme';

export type DreamDemographicsModalProps = {
  visible: boolean;
  onSave: (gender: DreamDemographicsGender, birthDateYmd: string) => void | Promise<void>;
  onSkip: () => void | Promise<void>;
  saving?: boolean;
};

const GENDER_OPTIONS: { key: DreamDemographicsGender; ko: string }[] = [
  { key: 'male', ko: '남성' },
  { key: 'female', ko: '여성' },
  { key: 'other', ko: '기타 / 비공개' },
];

export function DreamDemographicsModal({ visible, onSave, onSkip, saving }: DreamDemographicsModalProps) {
  const [gender, setGender] = useState<DreamDemographicsGender | null>(null);
  const [birthYmd, setBirthYmd] = useState('1995-06-15');
  const [birthPickerSheetOpen, setBirthPickerSheetOpen] = useState(false);

  useEffect(() => {
    if (visible) {
      setGender(null);
      setBirthYmd('1995-06-15');
      setBirthPickerSheetOpen(false);
    }
  }, [visible]);

  const birthOk = /^\d{4}-\d{2}-\d{2}$/.test(birthYmd);
  const canSave = gender !== null && birthOk;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onSkip}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onSkip} accessibilityLabel="닫기" />
        <View style={styles.sheet} pointerEvents="box-none">
          <Text style={styles.title}>맞춤 꿈해몽 정보</Text>
          <Text style={styles.sub}>
            성별·생년월일을 넣으면 해몽·번호 추천에 반영돼요. 원하지 않으면「그냥 진행」을 눌러 주세요. 다음 꿈해몽
            번호 생성 시 이 창이 다시 열려요.
          </Text>

          <Text style={styles.label}>성별</Text>
          <View style={styles.genderRow}>
            {GENDER_OPTIONS.map((opt) => (
              <Pressable
                key={opt.key}
                onPress={() => setGender(opt.key)}
                style={[styles.genderChip, gender === opt.key && styles.genderChipActive]}
              >
                <Text style={[styles.genderChipText, gender === opt.key && styles.genderChipTextActive]}>
                  {opt.ko}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>생년월일 (YYYY-MM-DD)</Text>
          <Pressable onPress={() => setBirthPickerSheetOpen(true)} style={styles.birthDateTrigger}>
            <Text style={styles.birthDateTriggerText}>{birthYmd}</Text>
            <Text style={styles.birthDateTriggerHint}>달력에서 날짜 선택</Text>
          </Pressable>

          <Modal
            transparent
            animationType={Platform.OS === 'web' ? 'fade' : 'slide'}
            visible={birthPickerSheetOpen}
            onRequestClose={() => setBirthPickerSheetOpen(false)}
          >
            <View style={styles.birthPickerOverlayRoot}>
              <Pressable
                style={[StyleSheet.absoluteFill, styles.birthPickerBackdrop]}
                onPress={() => setBirthPickerSheetOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="닫기"
              />
              <View style={styles.birthPickerBottomCard} pointerEvents="box-none">
                <View style={styles.birthPickerGrabberRail}>
                  <View style={styles.birthPickerGrabber} />
                </View>
                <Text style={styles.birthPickerTitle}>생년월일 선택</Text>
                {Platform.OS === 'web' ? (
                  <View style={styles.birthPickerWebInputWrap}>
                    {createElement('input', {
                      type: 'date',
                      'aria-label': '생년월일 선택',
                      value: birthYmd,
                      max: formatLocalIsoYmd(new Date()),
                      onChange: (e: { target?: { value?: string } }) => {
                        const v = e.target?.value;
                        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) setBirthYmd(v);
                      },
                      style: webBirthDateSheetInputStyle,
                    } as Record<string, unknown>)}
                  </View>
                ) : (
                  <DateTimePicker
                    mode="date"
                    display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                    value={parseIsoToLocalDate(birthYmd)}
                    maximumDate={new Date()}
                    onChange={(_, picked) => {
                      if (picked) setBirthYmd(formatLocalIsoYmd(picked));
                    }}
                  />
                )}
                <Pressable
                  onPress={() => setBirthPickerSheetOpen(false)}
                  style={styles.birthPickerDoneBtn}
                >
                  <Text style={styles.birthPickerDoneText}>완료</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          <Pressable
            disabled={!canSave || saving}
            onPress={() => {
              if (gender && canSave) void onSave(gender, birthYmd);
            }}
            style={[styles.btnPrimary, (!canSave || saving) && styles.btnDisabled]}
          >
            <Text style={styles.btnPrimaryText}>{saving ? '저장 중…' : '저장하고 번호 생성'}</Text>
          </Pressable>
          <Pressable disabled={saving} onPress={() => void onSkip()} style={styles.btnSecondary}>
            <Text style={styles.btnSecondaryText}>그냥 진행 (다음에 다시 물어봐요)</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const webBirthDateSheetInputStyle: CSSProperties = {
  width: '100%',
  minHeight: 48,
  fontSize: 18,
  fontWeight: 700,
  padding: '12px 14px',
  boxSizing: 'border-box',
  borderRadius: 10,
  border: '1px solid rgba(212, 175, 55, 0.65)',
  backgroundColor: 'rgba(15, 23, 42, 0.72)',
  color: MYSTIC.text,
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sheet: {
    backgroundColor: MYSTIC.surface,
    borderRadius: 16,
    padding: 20,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: MYSTIC.goldBright,
    marginBottom: 8,
  },
  sub: {
    fontSize: 13,
    color: MYSTIC.textMuted,
    lineHeight: 19,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: MYSTIC.text,
    marginBottom: 8,
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  genderChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
    backgroundColor: MYSTIC.surfaceSoft,
  },
  genderChipActive: {
    borderColor: MYSTIC.borderGoldStrong,
    backgroundColor: 'rgba(212, 175, 55, 0.18)',
  },
  genderChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: MYSTIC.textMuted,
  },
  genderChipTextActive: {
    color: MYSTIC.goldBright,
    fontWeight: '800',
  },
  birthDateTrigger: {
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
    backgroundColor: MYSTIC.surfaceSoft,
  },
  birthDateTriggerText: {
    fontSize: 16,
    fontWeight: '700',
    color: MYSTIC.text,
  },
  birthDateTriggerHint: {
    marginTop: 4,
    fontSize: 12,
    color: MYSTIC.textMuted,
    fontWeight: '600',
  },
  birthPickerOverlayRoot: {
    flex: 1,
  },
  birthPickerBackdrop: {
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  birthPickerBottomCard: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: MYSTIC.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: MYSTIC.borderGold,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: Platform.select({ ios: 28, android: 20, default: 24 }),
    width: '100%',
    maxHeight: Platform.select({ ios: 460, android: 440, web: 480, default: 460 }),
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 24,
  },
  birthPickerGrabberRail: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 2,
  },
  birthPickerGrabber: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#b8995c',
  },
  birthPickerTitle: {
    color: MYSTIC.goldBright,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  birthPickerWebInputWrap: {
    width: '100%',
    paddingVertical: 4,
  },
  birthPickerDoneBtn: {
    marginTop: 4,
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(212, 175, 55, 0.18)',
    borderWidth: 1,
    borderColor: MYSTIC.borderGold,
  },
  birthPickerDoneText: {
    color: MYSTIC.cyan,
    fontSize: 15,
    fontWeight: '800',
  },
  btnPrimary: {
    backgroundColor: MYSTIC.gold,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  btnPrimaryText: {
    color: MYSTIC.bg,
    fontSize: 15,
    fontWeight: '800',
  },
  btnDisabled: {
    opacity: 0.45,
  },
  btnSecondary: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: MYSTIC.textMuted,
    textDecorationLine: 'underline',
  },
});
