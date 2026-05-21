export function getPressedFeedbackStyle(pressed: boolean, disabled?: boolean) {
  if (!pressed || disabled) {
    return null;
  }

  return {
    opacity: 0.9,
    transform: [{ scale: 0.995 }],
  };
}
