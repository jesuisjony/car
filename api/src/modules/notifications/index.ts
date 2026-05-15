export { notificationsRoutes } from './routes';
export { getNotificationService, NotificationService, NotificationServiceError } from './service';
export { loadNotificationCatalog } from './catalog';
export type {
  NotificationChannel,
  NotificationCatalog,
  NotificationDispatchResult,
  NotificationEventDefinition,
  NotificationPreferenceInput,
  NotificationPreferenceView,
  TriggerNotificationInput,
} from './types';
