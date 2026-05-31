export { notificationsRoutes } from './routes';
export { getNotificationService, NotificationService } from './service';
export { NotificationServiceError } from '../../lib/http-error';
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
