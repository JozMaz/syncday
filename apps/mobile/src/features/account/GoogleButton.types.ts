export interface GoogleButtonProps {
  onToken: (idToken: string) => void;
  onError?: (message: string) => void;
}
