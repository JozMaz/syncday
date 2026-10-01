export interface HeaderAction {
  label: string;
  sf: string;
  onPress: () => void;
  variant?: 'plain' | 'prominent';
  tintColor?: string;
  disabled?: boolean;
  /** `false` groups neighbouring buttons into one shared glass pill on iOS. */
  standalone?: boolean;
}

export interface HeaderActionSets {
  left?: HeaderAction[];
  right?: HeaderAction[];
}
