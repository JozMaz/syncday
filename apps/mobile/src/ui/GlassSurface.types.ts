import type { ViewProps } from 'react-native';

export interface GlassSurfaceProps extends ViewProps {
  intensity?: 'regular' | 'clear';
  radius?: 'md' | 'lg' | 'xl' | 'pill';
  tint?: string;
  interactive?: boolean;
  padded?: boolean;
}
