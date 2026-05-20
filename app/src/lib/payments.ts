import { useQuery } from '@tanstack/react-query';

import { apiRequest } from './api';

export type PaymentMethodItem = {
  id: string;
  type: 'card' | 'dlocal' | 'cash';
  label: string;
  last4?: string;
  default: boolean;
};

export type TransactionItem = {
  id: string;
  description: string;
  amount: number;
  currency: string;
  date: string;
  type: 'debit' | 'credit';
};

export type Wallet = {
  balance: number;
  currency: string;
  transactions: TransactionItem[];
};

export function useWallet(options?: { enabled?: boolean }) {
  return useQuery<{ wallet: Wallet }>({
    queryKey: ['payments', 'wallet'],
    queryFn: () => apiRequest('/payments/wallet'),
    enabled: options?.enabled,
  });
}

export function usePaymentMethods() {
  return useQuery<{ items: PaymentMethodItem[]; total: number }>({
    queryKey: ['payments', 'methods'],
    queryFn: () => apiRequest('/payments/methods'),
  });
}
