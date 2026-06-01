export function Text(): null {
  return null;
}

export function View(): null {
  return null;
}

export const Platform = {
  OS: 'web',
  select<T>(values: Partial<Record<string, T>> & { default?: T }): T | undefined {
    return values.web ?? values.default;
  },
};
