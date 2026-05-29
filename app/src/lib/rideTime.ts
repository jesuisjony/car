import { getCurrentNumberLocale } from './i18n/format';

export function parseRideDurationMinutes(duration: string | undefined): number | null {
  if (!duration) {
    return null;
  }

  const hoursMatch = duration.match(/(\d+)\s*h/i);
  const minutesMatch = duration.match(/(\d+)\s*m/i);
  const hours = hoursMatch?.[1] ? Number.parseInt(hoursMatch[1], 10) : 0;
  const minutes = minutesMatch?.[1] ? Number.parseInt(minutesMatch[1], 10) : 0;
  const totalMinutes = hours * 60 + minutes;

  if (totalMinutes > 0) {
    return totalMinutes;
  }

  const parsed = Number.parseInt(duration, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function formatRideDurationLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0 && remainingMinutes > 0) {
    return `${hours} h ${remainingMinutes} min`;
  }

  if (hours > 0) {
    return `${hours} h`;
  }

  return `${minutes} min`;
}

export function getRideArrivalDate(departureAt: string, durationMinutes: number): Date | null {
  const departure = new Date(departureAt);

  if (Number.isNaN(departure.getTime())) {
    return null;
  }

  return new Date(departure.getTime() + durationMinutes * 60_000);
}

export function formatRideClockTime(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return '--:--';
  }

  return date.toLocaleTimeString(getCurrentNumberLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
