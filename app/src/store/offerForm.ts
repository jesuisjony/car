import { create } from 'zustand';

import type { LuggageCapacity, TripPreferences } from '@car/shared';

type OfferFormState = {
  origin: string;
  destination: string;
  stops: string[];
  date: string;
  time: string;
  seats: number;
  baggage: LuggageCapacity;
  tripPreferences: TripPreferences;
  price: string;
  meetingPoint: string;
  setOrigin: (origin: string) => void;
  setDestination: (destination: string) => void;
  addStop: (stop: string) => void;
  removeStop: (index: number) => void;
  setDate: (date: string) => void;
  setTime: (time: string) => void;
  setSeats: (seats: number) => void;
  setBaggage: (baggage: LuggageCapacity) => void;
  setTripPreferences: (tripPreferences: TripPreferences) => void;
  setPrice: (price: string) => void;
  setMeetingPoint: (meetingPoint: string) => void;
  reset: () => void;
};

const initialState = {
  origin: '',
  destination: '',
  stops: [] as string[],
  date: '',
  time: '',
  seats: 2,
  baggage: {
    small: 0,
    medium: 1,
    large: 0,
  } satisfies LuggageCapacity,
  tripPreferences: {
    smoking: true,
    children: true,
    pets: true,
  } satisfies TripPreferences,
  price: '',
  meetingPoint: '',
};

export const useOfferFormStore = create<OfferFormState>((set) => ({
  ...initialState,
  setOrigin: (origin) => set({ origin }),
  setDestination: (destination) => set({ destination }),
  addStop: (stop) => set((state) => ({ stops: [...state.stops, stop] })),
  removeStop: (index) => set((state) => ({ stops: state.stops.filter((_, i) => i !== index) })),
  setDate: (date) => set({ date }),
  setTime: (time) => set({ time }),
  setSeats: (seats) => set({ seats }),
  setBaggage: (baggage) => set({ baggage }),
  setTripPreferences: (tripPreferences) => set({ tripPreferences }),
  setPrice: (price) => set({ price }),
  setMeetingPoint: (meetingPoint) => set({ meetingPoint }),
  reset: () => set(initialState),
}));
