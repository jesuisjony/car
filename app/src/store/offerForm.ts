import { create } from 'zustand';

export type OfferBaggageOption = 'backpack' | 'carry-on' | 'large-suitcase' | 'none';

type OfferFormState = {
  origin: string;
  destination: string;
  stops: string[];
  date: string;
  time: string;
  seats: number;
  baggage: OfferBaggageOption;
  price: string;
  meetingPoint: string;
  setOrigin: (origin: string) => void;
  setDestination: (destination: string) => void;
  addStop: (stop: string) => void;
  removeStop: (index: number) => void;
  setDate: (date: string) => void;
  setTime: (time: string) => void;
  setSeats: (seats: number) => void;
  setBaggage: (baggage: OfferBaggageOption) => void;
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
  baggage: 'carry-on' as OfferBaggageOption,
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
  setPrice: (price) => set({ price }),
  setMeetingPoint: (meetingPoint) => set({ meetingPoint }),
  reset: () => set(initialState),
}));
