type CaptureProperties = Record<string, unknown>;

export default class PostHog {
  constructor(apiKey: string, options?: Record<string, unknown>) {
    void apiKey;
    void options;
  }

  capture(event: string, properties?: CaptureProperties): void {
    void event;
    void properties;
  }

  captureException(error: Error, properties?: CaptureProperties): void {
    void error;
    void properties;
  }

  debug(): void {}

  getDistinctId(): string | undefined {
    return undefined;
  }

  getSessionId(): string | undefined {
    return undefined;
  }

  identify(distinctId: string, properties?: CaptureProperties): void {
    void distinctId;
    void properties;
  }

  register(properties: CaptureProperties): void {
    void properties;
  }

  reset(): void {}
}

export function PostHogProvider({ children }: { children: unknown }): unknown {
  return children;
}

export function PostHogErrorBoundary({ children }: { children: unknown }): unknown {
  return children;
}

export function useFeatureFlag(): unknown {
  return undefined;
}

export function usePostHog(): { screen: () => Promise<void> } {
  return {
    async screen() {},
  };
}
