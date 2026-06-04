export type DemoMode = 'off' | 'static';

export function getDemoMode(): DemoMode {
  return process.env.EXPO_PUBLIC_DEMO_MODE === 'static' ? 'static' : 'off';
}

export function isStaticDemoMode(): boolean {
  return getDemoMode() === 'static';
}
