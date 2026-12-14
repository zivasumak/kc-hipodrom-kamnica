import { Pressable, Text, View } from 'react-native';
import { color, ui } from '../theme';

export function Logo({ compact = false }) {
  const size = compact ? 33 : 38;
  return (
    <View style={ui.row}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: 20,
          borderWidth: 1.5,
          borderColor: color.ink,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontFamily: 'Mark', fontSize: 19, letterSpacing: -2 }}>
          <Text style={{ fontSize: 12 }}>e</Text>K
        </Text>
      </View>
      <View>
        <Text style={{ fontFamily: 'Mark', fontSize: 16, letterSpacing: -0.5 }}>eKCKamnica</Text>
        {!compact && (
          <Text style={[ui.note, { fontSize: 8, letterSpacing: 1.4 }]}>KONJENIŠKI CENTER</Text>
        )}
      </View>
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [ui.button, (pressed || disabled) && ui.pressed]}
    >
      <Text style={[ui.bold, { color: 'white', fontSize: 15 }]}>{label}</Text>
    </Pressable>
  );
}
