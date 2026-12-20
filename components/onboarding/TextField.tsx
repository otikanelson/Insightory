import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, type TextInputInstance, type TextInputProps } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { FONT_FAMILY } from '../../utils/fonts';

/** A single large text answer, focused as soon as its question appears. */
export function TextField(props: TextInputProps) {
  const { theme } = useTheme();
  const ref = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => ref.current?.focus(), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <TextInput
      ref={ref}
      placeholderTextColor={theme.subtext + '99'}
      selectionColor={theme.primary}
      returnKeyType="next"
      autoCorrect={false}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        styles.input,
        { color: theme.text, backgroundColor: theme.surface, borderColor: focused ? theme.primary : theme.border },
        props.style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: { height: 58, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16, fontSize: 18, fontFamily: FONT_FAMILY.medium },
});