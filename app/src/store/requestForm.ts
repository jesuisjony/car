import { create } from 'zustand';

export type BaggageOption = 'backpack' | 'carry-on' | 'large-suitcase';
export type PaymentMethod = 'mercado-pago' | 'card' | 'cash';

type RequestFormState = {
  date: string;
  origin: string;
  destination: string;
  baggage: BaggageOption;
  paymentMethod: PaymentMethod;
  selectedTripId: string | null;
  setDate: (date: string) => void;
  setOrigin: (origin: string) => void;
  setDestination: (destination: string) => void;
  setBaggage: (baggage: BaggageOption) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setSelectedTripId: (tripId: string | null) => void;
  reset: () => void;
};

const initialState = {
  date: '',
  origin: '',
  destination: '',
  baggage: 'carry-on' as BaggageOption,
  paymentMethod: 'mercado-pago' as PaymentMethod,
  selectedTripId: null as string | null,
};

export const useRequestFormStore = create<RequestFormState>((set) => ({
  ...initialState,
  setDate: (date) => set({ date }),
  setOrigin: (origin) => set({ origin }),
  setDestination: (destination) => set({ destination }),
  setBaggage: (baggage) => set({ baggage }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setSelectedTripId: (selectedTripId) => set({ selectedTripId }),
  reset: () => set(initialState),
}));
