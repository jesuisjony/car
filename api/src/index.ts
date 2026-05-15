import { env } from './config/env';
import { createApiApp } from './app';
import { shutdownAnalytics } from './lib/analytics';

const app = await createApiApp({
  bootstrapDatabase: true,
});

app.listen({
  hostname: env.API_HOST,
  port: env.API_PORT,
});

console.log(`car-api listening on http://${env.API_HOST}:${env.API_PORT}`);

async function gracefulShutdown(signal: string): Promise<void> {
  console.log(`received ${signal}, shutting down analytics`);
  await shutdownAnalytics();
  process.exit(0);
}

process.on('SIGINT', () => {
  void gracefulShutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void gracefulShutdown('SIGTERM');
});
