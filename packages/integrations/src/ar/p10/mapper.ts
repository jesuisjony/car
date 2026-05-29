import type { BusSeatType, BusTripSummary } from '@car/shared';

import type { P10BusService, P10Stop } from './schemas';

const DEFAULT_TERMS = [
  'Provider inventory is sourced from P10 and can change before checkout.',
  'Seat holding, passenger data submission, and payment require an official booking agreement.',
  'Final fare, taxes, and service fees must be confirmed before issuing a ticket.',
];

function normalizeLogoText(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.at(0)?.toUpperCase() ?? '')
    .join('');

  return letters || 'P10';
}

function mapSeatType(quality: string | undefined): BusSeatType {
  const normalizedQuality = quality?.toLowerCase() ?? '';

  if (normalizedQuality.includes('suite')) {
    return 'suite';
  }

  if (normalizedQuality.includes('cama')) {
    return 'cama';
  }

  return 'semi-cama';
}

function formatDuration(departureAt: string, arrivalAt: string): string {
  const departureTime = new Date(departureAt).getTime();
  const arrivalTime = new Date(arrivalAt).getTime();

  if (Number.isNaN(departureTime) || Number.isNaN(arrivalTime) || arrivalTime <= departureTime) {
    return 'Duración a confirmar';
  }

  const totalMinutes = Math.round((arrivalTime - departureTime) / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

function toIsoDateTime(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toISOString();
}

function toArsCents(value: number): number {
  return Math.max(1, Math.round(value * 100));
}

export function getP10StopDisplayName(stop: P10Stop): string {
  return (
    stop.nombre ?? stop.descripcion ?? stop.text ?? stop.label ?? stop.value ?? String(stop.id)
  );
}

export function mapP10ServiceToTripSummary(service: P10BusService): BusTripSummary {
  const providerName = service.nombreProveedorTransportista ?? service.nombreProveedor ?? 'P10';
  const departureAt = toIsoDateTime(service.fechaSalida);
  const arrivalAt = toIsoDateTime(service.fechaLlegada);
  const seatType = mapSeatType(service.calidad);
  const seatTypeLabel = service.calidad ?? (seatType === 'semi-cama' ? 'Semi cama' : 'Cama');
  const availableSeats = service.butacas ?? 0;

  return {
    id: `p10:${service.claveSolicitud}:${service.indiceServicio}`,
    provider: 'p10',
    company: {
      id: `p10-${providerName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: providerName,
      legalName: providerName,
      fiscalAddress: 'Provided by P10',
      logoText: normalizeLogoText(providerName),
    },
    originCity: service.padOrigen ?? service.nombreOrigen ?? 'Origen',
    destinationCity: service.padDestino ?? service.nombreDestino ?? 'Destino',
    departureTerminal:
      service.terminalOrigen ?? service.padOrigen ?? service.nombreOrigen ?? 'Terminal origen',
    destinationTerminal:
      service.terminalDestino ?? service.padDestino ?? service.nombreDestino ?? 'Terminal destino',
    departureAt,
    arrivalAt,
    duration: service.duracion ?? formatDuration(departureAt, arrivalAt),
    amenities: ['ticket', 'recline'],
    seatPrices: [
      {
        id: `p10:${service.claveSolicitud}:${service.indiceServicio}:seat`,
        type: seatType,
        label: seatTypeLabel,
        description: service.precioMoneda ?? 'ARS',
        priceArsCents: toArsCents(service.precio),
        availableSeats,
      },
    ],
    deckCount: service.piso === 2 ? 2 : 1,
    terms: DEFAULT_TERMS,
    hasPromotion: false,
    lowSeats: availableSeats > 0 && availableSeats <= 5,
  };
}
