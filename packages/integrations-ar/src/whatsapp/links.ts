type RideWhatsAppContext = {
  rideId: string;
  originCity: string;
  destinationCity: string;
};

export function buildWhatsAppRideLink(phone: string, context: RideWhatsAppContext): string {
  const message = encodeURIComponent(
    `Hi! I am contacting you about ride ${context.rideId} from ${context.originCity} to ${context.destinationCity}.`,
  );
  return `https://wa.me/${phone}?text=${message}`;
}
