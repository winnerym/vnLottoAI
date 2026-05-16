import DateTimePicker from '@react-native-community/datetimepicker';
import { createElement, useEffect, useState, type CSSProperties } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassButton } from './GlassButton';
import { GlassPanel } from './ui/GlassPanel';
import { formatLocalIsoYmd, parseIsoToLocalDate } from '../lib/lotteryDateFormat';
import type { DreamDemographicsGender } from '../lib/userProfileRepository';
import { glassFieldStyles } from '../theme/glassField';
import { GLASS_BUTTON } from '../theme/glassButton';
import { GLASS_PANEL, glassWebBackdropStyle } from '../theme/glassPanel';
import { SEMI } from '../theme/semiDarkTheme';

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
        <GlassPanel style={styles.sheet} pointerEvents="box-none">
          <Text style={styles.title}>맞춤 꿈해몽 정보</Text>
          <Text style={styles.sub}>
            성별·생년월일을 넣으면 해몽·번호 추천에 반영돼요. 원하지 않으면「그냥 진행」을 눌러 주세요. 다음 꿈해몽
            번호 생성 시 이 창이 다시 열려요.
          </Text>

          <Text style={styles.label}>성별</Text>
          <View style={styles.genderRow}>
            {GENDER_OPTIONS.map((opt) => {
              const active = gender === opt.key;
              return (
                <GlassButton
                  key={opt.key}
                  label={opt.ko}
                  onPress={() => setGender(opt.key)}
                  variant={active ? 'primary' : 'ghost'}
                  size="md"
                  style={styles.genderChipBtn}
                />
              );
            })}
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
              <GlassPanel style={styles.birthPickerBottomCard} pointerEvents="box-none">
                <View style={styles.birthPickerGrabberRail}>
                  <View style={styles.birthPickerGrabber} />
                </View>
                <Text style={styles.birthPickerTitle}>생년월일 선택</Text>
                {Platform.OS === 'web' ? (
                  createElement('input', {
                    type: 'date',
                    value: birthYmd,
                    onChange: (e: { target: { value: string } }) => setBirthYmd(e.target.value),
                    style: webBirthDateSheetInputStyle,
                  })
                ) : (
                  <DateTimePicker
                    value={parseIsoToLocalDate(birthYmd)}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, date) => {
                      if (date) setBirthYmd(formatLocalIsoYmd(date));
                    }}
                    maximumDate={new Date()}
                  />
                )}
                <GlassButton
                  label="확인"
                  onPress={() => setBirthPickerSheetOpen(false)}
                  variant="primary"
                  fullWidth
                  style={styles.birthPickerDone}
                />
              </GlassPanel>
            </View>
          </Modal>

          <GlassButton
            label={saving ? '저장 중…' : '저장하고 해몽하기'}
            onPress={() => gender && canSave && void onSave(gender, birthYmd)}
            disabled={!canSave || saving}
            loading={saving}
            variant="primary"
            size="lg"
            fullWidth
            style={styles.btnBlock}
          />
          <GlassButton
            label="그냥 진행"
            onPress={() => void onSkip()}
            disabled={saving}
            variant="ghost"
            fullWidth
          />
        </GlassPanel>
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
  borderRadius: 12,
  border: `1px solid ${GLASS_PANEL.borderHairline}`,
  backgroundColor: GLASS_BUTTON.inputBg,
  color: SEMI.bodyText,
  ...glassWebBackdropStyle,
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sheet: {
    padding: 20,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: SEMI.goldTextOnWhite,
    marginBottom: 8,
  },
  sub: {
    fontSize: 13,
    color: SEMI.bodyMuted,
    lineHeight: 19,
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: SEMI.bodyText,
    marginBottom: 8,
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  genderChipBtn: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 0,
    alignSelf: 'stretch',
  },
  btnBlock: {
    marginTop: 4,
    marginBottom: 10,
  },
  birthDateTrigger: {
    ...glassFieldStyles.input,
    marginBottom: 16,
  },
  birthDateTriggerText: {
    fontSize: 16,
    fontWeight: '700',
    color: SEMI.bodyText,
  },
  birthDateTriggerHint: {
    marginTop: 4,
    fontSize: 12,
    color: SEMI.bodyMuted,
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  birthPickerGrabberRail: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  birthPickerGrabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: SEMI.cardBorder,
  },
  birthPickerTitle: {
    color: SEMI.bodyText,
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
  },
  birthPickerDone: {
    marginTop: 12,
  },
});
