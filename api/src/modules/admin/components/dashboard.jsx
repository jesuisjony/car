import React, { useEffect, useState } from 'react';
import { ApiClient } from 'adminjs';
import {
  Box,
  H2,
  H4,
  Label,
  Loader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Text,
} from '@adminjs/design-system';

const api = new ApiClient();

const cardStyle = {
  background: '#ffffff',
  border: '1px solid #E5E7EB',
  borderRadius: '16px',
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
  padding: '20px',
};

const ADMIN_CURRENCY_LOCALE = 'es-AR';

const formatCurrency = (value) =>
  new Intl.NumberFormat(ADMIN_CURRENCY_LOCALE, {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format((value || 0) / 100);

const StatCard = ({ label, value, hint }) => (
  <Box style={cardStyle} flexGrow={1} minWidth="220px">
    <Label>{label}</Label>
    <H2 marginTop="default">{value}</H2>
    {hint ? <Text color="grey60">{hint}</Text> : null}
  </Box>
);

const SimpleTable = ({ title, rows, columns }) => (
  <Box style={cardStyle} width={1}>
    <H4 marginBottom="lg">{title}</H4>
    <Table>
      <TableHead>
        <TableRow>
          {columns.map((column) => (
            <TableCell key={column.key}>{column.label}</TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={columns.length}>No items yet.</TableCell>
          </TableRow>
        ) : (
          rows.map((row, index) => (
            <TableRow key={row.id || index}>
              {columns.map((column) => (
                <TableCell key={column.key}>{row[column.key] ?? '—'}</TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  </Box>
);

export default function AdminDashboard() {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    api
      .getDashboard()
      .then((response) => {
        setState({ loading: false, data: response.data, error: null });
      })
      .catch((error) => {
        setState({
          loading: false,
          data: null,
          error: error.message || 'Could not load dashboard',
        });
      });
  }, []);

  if (state.loading) {
    return (
      <Box flex alignItems="center" justifyContent="center" height="100%">
        <Loader />
      </Box>
    );
  }

  if (state.error) {
    return (
      <Box style={cardStyle}>
        <H4>Dashboard unavailable</H4>
        <Text>{state.error}</Text>
      </Box>
    );
  }

  const {
    stats,
    recentUsers = [],
    recentWaitlistContacts = [],
    pendingKycQueue = [],
    recentPayments = [],
  } = state.data || {};

  return (
    <Box flex flexDirection="column" gap="xl">
      <Box>
        <H2>Operations Dashboard</H2>
        <Text color="grey60">Generated at {state.data?.generatedAt || 'unknown'}.</Text>
      </Box>

      <Box flex flexWrap="wrap" gap="lg">
        <StatCard label="Total Users" value={stats?.totalUsers ?? 0} hint="Registered accounts" />
        <StatCard label="Admin Users" value={stats?.adminUsers ?? 0} hint="Backoffice access" />
        <StatCard
          label="Pending KYC"
          value={stats?.pendingKyc ?? 0}
          hint="Pending and requires review"
        />
        <StatCard label="Trips" value={stats?.totalTrips ?? 0} hint="Current trip inventory" />
        <StatCard
          label="Waitlist Leads"
          value={stats?.waitlistLeads ?? 0}
          hint="Captured prospects"
        />
        <StatCard
          label="Gross Revenue"
          value={formatCurrency(stats?.grossRevenueArsCents)}
          hint="Authorized and paid ARS"
        />
        <StatCard label="Payouts On Hold" value={stats?.heldPayouts ?? 0} hint="Pending release" />
        <StatCard label="Failed Emails" value={stats?.failedEmails ?? 0} hint="Delivery failures" />
      </Box>

      <SimpleTable
        title="Recent Users"
        rows={recentUsers}
        columns={[
          { key: 'fullName', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'verificationStatus', label: 'Verification' },
          { key: 'createdAt', label: 'Created' },
        ]}
      />

      <SimpleTable
        title="Pending KYC Queue"
        rows={pendingKycQueue}
        columns={[
          { key: 'userId', label: 'User' },
          { key: 'purpose', label: 'Purpose' },
          { key: 'status', label: 'Status' },
          { key: 'createdAt', label: 'Created' },
        ]}
      />

      <SimpleTable
        title="Recent Payments"
        rows={recentPayments}
        columns={[
          { key: 'id', label: 'Payment' },
          { key: 'status', label: 'Status' },
          { key: 'grossAmountArs', label: 'Amount' },
          { key: 'escrowStatus', label: 'Escrow' },
          { key: 'createdAt', label: 'Created' },
        ]}
      />

      <SimpleTable
        title="Recent Waitlist Contacts"
        rows={recentWaitlistContacts}
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'email', label: 'Email' },
          { key: 'city', label: 'City' },
          { key: 'status', label: 'Status' },
          { key: 'createdAt', label: 'Created' },
        ]}
      />
    </Box>
  );
}
