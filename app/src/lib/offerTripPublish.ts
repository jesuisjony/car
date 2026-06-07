import type { TripPublishInput } from '@car/shared';

import { tDynamic } from '../i18n';
import type { useOfferFormStore } from '../store/offerForm';
import { createTrip } from './trips';

type OfferFormSnapshot = ReturnType<typeof useOfferFormStore.getState>;

function parseShortDate(value: string): Date | null {
  const [dayValue, monthValue, yearValue] = value.split('/');
  const day = Number(dayValue);
  const month = Number(monthValue);
  const year = Number(yearValue);

  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) {
    return null;
  }

  const fullYear = year < 100 ? 2000 + year : year;
  const date = new Date(fullYear, month - 1, day);

  if (date.getFullYear() !== fullYear || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

function buildDepartureAt(date: string, time: string): string | null {
  const departure = parseShortDate(date);
  const [hoursValue, minutesValue] = time.split(':');
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);

  if (
    !departure ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  departure.setHours(hours, minutes, 0, 0);

  return departure.toISOString();
}

function priceToCents(value: string): number | null {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return Math.round(amount * 100);
}

export function buildOfferTripPublishInput(state: OfferFormSnapshot): TripPublishInput {
  const departureAt = buildDepartureAt(state.date, state.time);
  const seatPriceArsCents = priceToCents(state.price);
  const originCity = state.origin.trim();
  const destinationCity = state.destination.trim();

  if (!originCity || !destinationCity || !departureAt || !seatPriceArsCents) {
    throw new Error(tDynamic('offer.publishErrorDataBody'));
  }

  return {
    originCity,
    destinationCity,
    departureAt,
    availableSeats: state.seats,
    luggageCapacity: state.baggage,
    tripPreferences: state.tripPreferences,
    seatPriceArsCents,
  };
}

export async function publishOfferTripFromState(state: OfferFormSnapshot): Promise<void> {
  await createTrip(buildOfferTripPublishInput(state));
}
