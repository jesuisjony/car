import { and, desc, eq, inArray, sql } from 'drizzle-orm';

import {
  emailLogs,
  payments,
  payouts,
  trips,
  userRoles,
  users,
  userVerifications,
  waitlistContacts,
} from '../../db/schema';
import { db } from '../../lib/db';

const ADMIN_CURRENCY_LOCALE = 'es-AR';

function countExpression() {
  return sql<number>`count(*)::int`;
}

export async function buildAdminDashboardData() {
  const [totalUsersRow, adminUsersRow, waitlistRow, pendingKycRow, tripsRow, failedEmailsRow] =
    await Promise.all([
      db.select({ count: countExpression() }).from(users),
      db
        .select({ count: sql<number>`count(distinct ${userRoles.userId})::int` })
        .from(userRoles)
        .where(inArray(userRoles.role, ['superadmin', 'admin', 'moderator'])),
      db.select({ count: countExpression() }).from(waitlistContacts),
      db
        .select({ count: countExpression() })
        .from(userVerifications)
        .where(inArray(userVerifications.status, ['pending', 'requires_review'])),
      db.select({ count: countExpression() }).from(trips),
      db
        .select({ count: countExpression() })
        .from(emailLogs)
        .where(eq(emailLogs.deliveryStatus, 'failed')),
    ]);

  const [revenueRow] = await db
    .select({
      grossRevenueArsCents: sql<number>`coalesce(sum(${payments.grossAmountCents}), 0)::int`,
    })
    .from(payments)
    .where(and(eq(payments.currency, 'ARS'), inArray(payments.status, ['authorized', 'paid'])));

  const [heldPayoutsRow, recentUsers, recentWaitlistContacts, pendingKycQueue, recentPayments] =
    await Promise.all([
      db.select({ count: countExpression() }).from(payouts).where(eq(payouts.status, 'on_hold')),
      db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
          verificationStatus: users.verificationStatus,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt))
        .limit(5),
      db
        .select({
          id: waitlistContacts.id,
          name: waitlistContacts.name,
          email: waitlistContacts.email,
          city: waitlistContacts.city,
          status: waitlistContacts.status,
          createdAt: waitlistContacts.createdAt,
        })
        .from(waitlistContacts)
        .orderBy(desc(waitlistContacts.createdAt))
        .limit(5),
      db
        .select({
          id: userVerifications.id,
          userId: userVerifications.userId,
          purpose: userVerifications.purpose,
          status: userVerifications.status,
          createdAt: userVerifications.createdAt,
        })
        .from(userVerifications)
        .where(inArray(userVerifications.status, ['pending', 'requires_review']))
        .orderBy(desc(userVerifications.createdAt))
        .limit(5),
      db
        .select({
          id: payments.id,
          status: payments.status,
          grossAmountArs: payments.grossAmountCents,
          escrowStatus: payments.escrowStatus,
          createdAt: payments.createdAt,
        })
        .from(payments)
        .orderBy(desc(payments.createdAt))
        .limit(5),
    ]);

  return {
    generatedAt: new Date().toISOString(),
    stats: {
      totalUsers: totalUsersRow[0]?.count ?? 0,
      adminUsers: adminUsersRow[0]?.count ?? 0,
      waitlistLeads: waitlistRow[0]?.count ?? 0,
      pendingKyc: pendingKycRow[0]?.count ?? 0,
      totalTrips: tripsRow[0]?.count ?? 0,
      heldPayouts: heldPayoutsRow[0]?.count ?? 0,
      failedEmails: failedEmailsRow[0]?.count ?? 0,
      grossRevenueArsCents: revenueRow?.grossRevenueArsCents ?? 0,
    },
    recentPayments: recentPayments.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      grossAmountArs: new Intl.NumberFormat(ADMIN_CURRENCY_LOCALE, {
        style: 'currency',
        currency: 'ARS',
        maximumFractionDigits: 0,
      }).format(row.grossAmountArs / 100),
    })),
    recentUsers: recentUsers.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
    recentWaitlistContacts: recentWaitlistContacts.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
    pendingKycQueue: pendingKycQueue.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}
