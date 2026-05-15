import { usePathname } from 'expo-router';

import { useCaptureScreen } from '../lib/analytics';

export function PostHogScreenTracker(): null {
  const pathname = usePathname();

  useCaptureScreen(pathname);

  return null;
}
