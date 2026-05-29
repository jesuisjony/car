type TripWhatsAppContext = {
  tripId: string;
  originCity: string;
  destinationCity: string;
};

export function buildWhatsAppTripLink(phone: string, context: TripWhatsAppContext): string {
  const message = encodeURIComponent(
    `Hi! I am contacting you about trip ${context.tripId} from ${context.originCity} to ${context.destinationCity}.`,
  );
  return `https://wa.me/${phone}?text=${message}`;
}
