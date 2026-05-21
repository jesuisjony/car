import { create } from 'zustand';

import type { BusPassengerDetails, BusPaymentMethod } from '@car/shared';

export type BaggageOption = 'backpack' | 'carry-on' | 'large-suitcase';
export type PaymentMethod = 'dlocal' | 'card' | 'cash';
export type RequestResultsMode = 'all' | 'car' | 'bus';

type RequestFormState = {
  date: string;
  origin: string;
  destination: string;
  resultsMode: RequestResultsMode;
  baggage: BaggageOption[];
  paymentMethod: PaymentMethod;
  busPaymentMethod: BusPaymentMethod;
  selectedTripId: string | null;
  selectedBusTripId: string | null;
  selectedBusSeatTypeId: string | null;
  selectedBusSeatNumber: string | null;
  passengerDetails: BusPassengerDetails;
  setDate: (date: string) => void;
  setOrigin: (origin: string) => void;
  setDestination: (destination: string) => void;
  setResultsMode: (resultsMode: RequestResultsMode) => void;
  setBaggage: (baggage: BaggageOption[]) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setBusPaymentMethod: (method: BusPaymentMethod) => void;
  setSelectedTripId: (tripId: string | null) => void;
  setSelectedBusTripId: (tripId: string | null) => void;
  setSelectedBusSeatTypeId: (seatTypeId: string | null) => void;
  setSelectedBusSeatNumber: (seatNumber: string | null) => void;
  setPassengerDetails: (passengerDetails: BusPassengerDetails) => void;
  reset: () => void;
};

const initialState = {
  date: '',
  origin: '',
  destination: '',
  resultsMode: 'all' as RequestResultsMode,
  baggage: [] as BaggageOption[],
  paymentMethod: 'dlocal' as PaymentMethod,
  busPaymentMethod: 'card' as BusPaymentMethod,
  selectedTripId: null as string | null,
  selectedBusTripId: null as string | null,
  selectedBusSeatTypeId: null as string | null,
  selectedBusSeatNumber: null as string | null,
  passengerDetails: {
    passengerType: 'adult',
    name: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    nationality: 'AR',
    gender: 'prefer_not_to_say',
    document: {
      issuanceCountry: 'AR',
      type: 'dni',
      number: '',
    },
  } satisfies BusPassengerDetails,
};

export const useRequestFormStore = create<RequestFormState>((set) => ({
  ...initialState,
  setDate: (date) => set({ date }),
  setOrigin: (origin) => set({ origin }),
  setDestination: (destination) => set({ destination }),
  setResultsMode: (resultsMode) => set({ resultsMode }),
  setBaggage: (baggage) => set({ baggage }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setBusPaymentMethod: (busPaymentMethod) => set({ busPaymentMethod }),
  setSelectedTripId: (selectedTripId) => set({ selectedTripId }),
  setSelectedBusTripId: (selectedBusTripId) => set({ selectedBusTripId }),
  setSelectedBusSeatTypeId: (selectedBusSeatTypeId) => set({ selectedBusSeatTypeId }),
  setSelectedBusSeatNumber: (selectedBusSeatNumber) => set({ selectedBusSeatNumber }),
  setPassengerDetails: (passengerDetails) => set({ passengerDetails }),
  reset: () => set(initialState),
}));
