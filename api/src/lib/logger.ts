import { env } from '../config/env';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

type LogProperties = Record<string, string | number | boolean | null | undefined>;

function writeLog(level: LogLevel, message: string, properties?: LogProperties): void {
  const payload: Record<string, string | number | boolean | null> = {
    level,
    message,
    service: 'api',
    environment: env.POSTHOG_ENVIRONMENT,
    timestamp: new Date().toISOString(),
  };

  if (properties) {
    for (const [key, value] of Object.entries(properties)) {
      if (value !== undefined) {
        payload[key] = value;
      }
    }
  }

  const line = JSON.stringify(payload);

  if (level === 'error') {
    console.error(line);
    return;
  }

  if (level === 'warn') {
    console.warn(line);
    return;
  }

  console.log(line);
}

export const logger = {
  debug: (message: string, properties?: LogProperties) => writeLog('debug', message, properties),
  info: (message: string, properties?: LogProperties) => writeLog('info', message, properties),
  warn: (message: string, properties?: LogProperties) => writeLog('warn', message, properties),
  error: (message: string, properties?: LogProperties) => writeLog('error', message, properties),
};
