import { GlassButton } from './GlassButton';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function GoldGradientCtaButton({ label, onPress, disabled }: Props) {
  return (
    <GlassButton
      label={label}
      onPress={onPress}
      disabled={disabled}
      variant="primary"
      size="lg"
      fullWidth
    />
  );
}
