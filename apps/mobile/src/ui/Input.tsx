import { forwardRef } from 'react';
import { Platform, TextInput, type TextInputProps } from 'react-native';

/** Android pads a text input on every side, which pushes its text off the row's alignment. */
const RESET = Platform.OS === 'android' ? { paddingVertical: 0, paddingHorizontal: 0 } : null;

export const Input = forwardRef<TextInput, TextInputProps>(function Input({ style, ...rest }, ref) {
  return <TextInput ref={ref} style={[RESET, style]} {...rest} />;
});
