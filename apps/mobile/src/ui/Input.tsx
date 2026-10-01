import { forwardRef } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

export const Input = forwardRef<TextInput, TextInputProps>(function Input({ style, ...rest }, ref) {
  return <TextInput ref={ref} style={style} {...rest} />;
});
