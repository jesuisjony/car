import {
  boolean,
  check,
  customType,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

const geographyPoint = customType<{
  data: { longitude: number; latitude: number };
  driverData: string;
}>({
  dataType() {
    return 'geography(Point,4326)';
  },
  toDriver(value) {
    return `SRID=4326;POINT(${value.longitude} ${value.latitude})`;
  },
});

const geometryLineString = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'geometry(LineString,4326)';
  },
  toDriver(value) {
    return value.startsWith('SRID=4326;') ? value : `SRID=4326;${value}`;
  },
});

export const verificationStatusEnum = pgEnum('verification_status', [
  'unverified',
  'email_verified',
  'phone_verified',
  'dni_pending',
  'dni_verified',
  'rejected',
  'in_review',
  'expired',
  'abandoned',
  'resubmitted',
]);

export const verificationLevelEnum = pgEnum('verification_level', [
  'unverified',
  'identity_verified',
  'driver_license_verified',
]);

export const verificationPurposeEnum = pgEnum('verification_purpose', [
  'onboarding_identity',
  'onboarding_driver_license',
  'driver_background_check',
  'driver_upgrade',
]);

export const verificationOutcomeStatusEnum = pgEnum('verification_outcome_status', [
  'pending',
  'approved',
  'rejected',
  'requires_review',
  'expired',
]);

export const driverDocumentTypeEnum = pgEnum('driver_document_type', ['argentina_driver_license']);

export const driverDocumentStatusEnum = pgEnum('driver_document_status', [
  'pending',
  'approved',
  'rejected',
  'requires_review',
  'expired',
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'dlocal',
  'mercado_pago',
  'stripe',
  'manual_transfer',
]);

export const paymentProviderEnum = pgEnum('payment_provider', [
  'dlocal',
  'mercado_pago',
  'stripe',
  'manual_transfer',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'created',
  'pending',
  'authorized',
  'paid',
  'failed',
  'cancelled',
  'refunded',
  'partially_refunded',
  'chargeback',
]);

export const paymentEscrowStatusEnum = pgEnum('payment_escrow_status', [
  'none',
  'held',
  'release_pending',
  'released',
  'refunded',
  'disputed',
]);

export const payoutStatusEnum = pgEnum('payout_status', [
  'created',
  'pending',
  'on_hold',
  'compliance_hold',
  'delivered',
  'paid',
  'failed',
  'cancelled',
]);

export const payoutMethodEnum = pgEnum('payout_method', [
  'bank_transfer',
  'instant_payment',
  'card',
  'cash_pick_up',
]);

export const paymentEventTypeEnum = pgEnum('payment_event_type', [
  'payin_created',
  'payin_updated',
  'refund_created',
  'refund_updated',
  'payout_created',
  'payout_updated',
  'payout_released',
  'webhook_received',
  'webhook_rejected',
]);

export const paymentEventSourceEnum = pgEnum('payment_event_source', [
  'api',
  'webhook',
  'internal',
  'sandbox',
]);

export const bookingStatusEnum = pgEnum('booking_status', [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
]);

export const tripStatusEnum = pgEnum('trip_status', [
  'draft',
  'published',
  'full',
  'cancelled',
  'completed',
]);

export const tripParticipantRoleEnum = pgEnum('trip_participant_role', ['driver', 'passenger']);

export const tripParticipantStatusEnum = pgEnum('trip_participant_status', [
  'requested',
  'confirmed',
  'completed',
  'cancelled',
  'no_show',
]);

export const tripReviewVisibilityStatusEnum = pgEnum('trip_review_visibility_status', [
  'public',
  'hidden',
]);

export const tripReviewModerationStatusEnum = pgEnum('trip_review_moderation_status', [
  'clean',
  'reported',
  'under_review',
  'removed',
]);

export const externalReputationProviderEnum = pgEnum('external_reputation_provider', [
  'carpoolear',
  'blablacar',
]);

export const externalReputationImportStatusEnum = pgEnum('external_reputation_import_status', [
  'not_started',
  'imported',
  'name_mismatch',
  'provider_error',
  'disabled',
]);

// Keep additive provider changes aligned with Postgres enum migration constraints.
export const verificationProviderEnum = pgEnum('verification_provider', [
  'didit',
  'manual',
  'mercado_pago',
]);

export const carCatalogSourceEnum = pgEnum('car_catalog_source', ['api_ninjas']);

export const chatMessageTypeEnum = pgEnum('chat_message_type', ['text', 'image']);

export const userRoleEnum = pgEnum('user_role', ['superadmin', 'admin', 'moderator']);

export const chatAuditEventTypeEnum = pgEnum('chat_audit_event_type', [
  'message_sent',
  'message_read',
  'admin_decrypt',
  'legal_export',
  'retention_purge',
  'upload_ticket_issued',
]);

export const notificationChannelEnum = pgEnum('notification_channel', ['in_app', 'push', 'email']);

export const notificationDeliveryStatusEnum = pgEnum('notification_delivery_status', [
  'pending',
  'delivered',
  'failed',
  'skipped',
]);

export const emailProviderEnum = pgEnum('email_provider', ['resend', 'brevo']);

export const emailDeliveryStatusEnum = pgEnum('email_delivery_status', [
  'pending',
  'sent',
  'failed',
  'skipped',
]);

export const emailOtpPurposeEnum = pgEnum('email_otp_purpose', ['signup_verification']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  email: varchar('email', { length: 120 }).notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  phoneNumber: varchar('phone_number', { length: 32 }).unique(),
  phoneNumberEncrypted: text('phone_number_encrypted'),
  phoneNumberHash: varchar('phone_number_hash', { length: 64 }),
  phoneNumberVerified: boolean('phone_number_verified').notNull().default(false),
  dni: varchar('dni', { length: 32 }),
  dniEncrypted: text('dni_encrypted'),
  dniHash: varchar('dni_hash', { length: 64 }),
  trustScore: integer('trust_score').notNull().default(0),
  verificationStatus: verificationStatusEnum('verification_status').notNull().default('unverified'),
  verificationLevel: verificationLevelEnum('verification_level').notNull().default('unverified'),
  countryCode: varchar('country_code', { length: 2 }),
  declaredHasArgentineLicense: boolean('declared_has_argentine_license').notNull().default(false),
  driverLicenseIssuerCountry: varchar('driver_license_issuer_country', { length: 2 }),
  driverLicenseNumber: varchar('driver_license_number', { length: 64 }),
  driverLicenseNumberEncrypted: text('driver_license_number_encrypted'),
  driverLicenseNumberHash: varchar('driver_license_number_hash', { length: 64 }),
  driverLicenseCategory: varchar('driver_license_category', { length: 32 }),
  driverLicenseExpiresAt: timestamp('driver_license_expires_at', { withTimezone: true }),
  driverLicenseVerifiedAt: timestamp('driver_license_verified_at', { withTimezone: true }),
  bio: text('bio'),
  preferredLanguage: varchar('preferred_language', { length: 10 }).notNull().default('es-AR'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable('session', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  token: text('token').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ipAddress: varchar('ip_address', { length: 120 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const accounts = pgTable(
  'account',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: varchar('account_id', { length: 255 }).notNull(),
    providerId: varchar('provider_id', { length: 128 }).notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    idToken: text('id_token'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountProviderUnique: uniqueIndex('account_provider_account_id_unique').on(
      table.providerId,
      table.accountId,
    ),
  }),
);

export const verifications = pgTable(
  'verification',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    identifierValueUnique: uniqueIndex('verification_identifier_value_unique').on(
      table.identifier,
      table.value,
    ),
  }),
);

export const cities = pgTable(
  'cities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    countryCode: varchar('country_code', { length: 2 }).notNull(),
    admin1Code: varchar('admin1_code', { length: 32 }),
    admin1Name: varchar('admin1_name', { length: 120 }),
    name: varchar('name', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull(),
    searchName: varchar('search_name', { length: 160 }).notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    center: geographyPoint('center').notNull(),
    population: integer('population'),
    featureCode: varchar('feature_code', { length: 10 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    countryAdminSlugUnique: uniqueIndex('cities_country_admin_slug_unique').on(
      table.countryCode,
      table.admin1Code,
      table.slug,
    ),
    searchNameTrgmIdx: index('cities_search_name_trgm_idx').using(
      'gin',
      sql`${table.searchName} gin_trgm_ops`,
    ),
    centerIdx: index('cities_center_idx').using('gist', table.center),
    countryPopulationIdx: index('cities_country_population_idx').on(
      table.countryCode,
      table.population,
    ),
    featureCodeIdx: index('cities_feature_code_idx').on(table.featureCode),
  }),
);

export const trips = pgTable(
  'trips',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    driverUserId: uuid('driver_user_id')
      .notNull()
      .references(() => users.id),
    status: tripStatusEnum('status').notNull().default('published'),
    pickupCityId: uuid('pickup_city_id').references(() => cities.id),
    destinationCityId: uuid('destination_city_id').references(() => cities.id),
    pickupPointName: varchar('pickup_point_name', { length: 160 }).notNull(),
    pickupPointLatitude: doublePrecision('pickup_point_latitude').notNull(),
    pickupPointLongitude: doublePrecision('pickup_point_longitude').notNull(),
    pickupPointGeom: geographyPoint('pickup_point_geom').notNull(),
    dropoffPointName: varchar('dropoff_point_name', { length: 160 }).notNull(),
    dropoffPointLatitude: doublePrecision('dropoff_point_latitude').notNull(),
    dropoffPointLongitude: doublePrecision('dropoff_point_longitude').notNull(),
    dropoffPointGeom: geographyPoint('dropoff_point_geom').notNull(),
    routeGeom: geometryLineString('route_geom').notNull(),
    routePolyline: text('route_polyline').notNull(),
    routeDistanceMeters: integer('route_distance_meters').notNull(),
    routeDurationSeconds: integer('route_duration_seconds').notNull(),
    departureAt: timestamp('departure_at', { withTimezone: true }).notNull(),
    availableSeats: integer('available_seats').notNull().default(1),
    smokingAllowed: boolean('smoking_allowed').notNull().default(true),
    childrenAllowed: boolean('children_allowed').notNull().default(true),
    petsAllowed: boolean('pets_allowed').notNull().default(true),
    seatPriceArsCents: integer('seat_price_ars_cents').notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    statusDepartureIdx: index('trips_status_departure_idx').on(table.status, table.departureAt),
    exactCityDepartureIdx: index('trips_exact_city_departure_idx').on(
      table.pickupCityId,
      table.destinationCityId,
      table.departureAt,
    ),
    pickupPointIdx: index('trips_pickup_point_idx').using('gist', table.pickupPointGeom),
    dropoffPointIdx: index('trips_dropoff_point_idx').using('gist', table.dropoffPointGeom),
    routeIdx: index('trips_route_idx').using('gist', table.routeGeom),
    routeDistanceNonNegative: check(
      'trips_route_distance_meters_non_negative',
      sql`${table.routeDistanceMeters} >= 0`,
    ),
    routeDurationNonNegative: check(
      'trips_route_duration_seconds_non_negative',
      sql`${table.routeDurationSeconds} >= 0`,
    ),
    availableSeatsPositive: check(
      'trips_available_seats_positive',
      sql`${table.availableSeats} > 0`,
    ),
    seatPricePositive: check(
      'trips_seat_price_ars_cents_positive',
      sql`${table.seatPriceArsCents} > 0`,
    ),
  }),
);

export const tripParticipants = pgTable(
  'trip_participants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tripId: uuid('trip_id')
      .notNull()
      .references(() => trips.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: tripParticipantRoleEnum('role').notNull(),
    status: tripParticipantStatusEnum('status').notNull().default('requested'),
    seatsReserved: integer('seats_reserved').notNull().default(1),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    tripUserUnique: uniqueIndex('trip_participants_trip_user_unique').on(
      table.tripId,
      table.userId,
    ),
    tripRoleIdx: index('trip_participants_trip_role_idx').on(table.tripId, table.role),
    userStatusIdx: index('trip_participants_user_status_idx').on(table.userId, table.status),
    seatsReservedPositive: check(
      'trip_participants_seats_reserved_positive',
      sql`${table.seatsReserved} > 0`,
    ),
  }),
);

export const tripReviews = pgTable(
  'trip_reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tripId: uuid('trip_id')
      .notNull()
      .references(() => trips.id, { onDelete: 'cascade' }),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectUserId: uuid('subject_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    authorRole: tripParticipantRoleEnum('author_role').notNull(),
    subjectRole: tripParticipantRoleEnum('subject_role').notNull(),
    score: integer('score').notNull(),
    comment: text('comment'),
    isEdited: boolean('is_edited').notNull().default(false),
    editableUntil: timestamp('editable_until', { withTimezone: true }).notNull(),
    visibilityStatus: tripReviewVisibilityStatusEnum('visibility_status')
      .notNull()
      .default('public'),
    moderationStatus: tripReviewModerationStatusEnum('moderation_status')
      .notNull()
      .default('clean'),
    excludedFromAggregates: boolean('excluded_from_aggregates').notNull().default(false),
    reportedAt: timestamp('reported_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uniqueReviewPerPair: uniqueIndex('trip_reviews_trip_author_subject_unique').on(
      table.tripId,
      table.authorUserId,
      table.subjectUserId,
    ),
    subjectCreatedAtIdx: index('trip_reviews_subject_created_at_idx').on(
      table.subjectUserId,
      table.createdAt,
    ),
    tripCreatedAtIdx: index('trip_reviews_trip_created_at_idx').on(table.tripId, table.createdAt),
    scoreRange: check('trip_reviews_score_range', sql`${table.score} BETWEEN 1 AND 5`),
    noSelfReview: check(
      'trip_reviews_no_self_review',
      sql`${table.authorUserId} <> ${table.subjectUserId}`,
    ),
  }),
);

export const userRatingStats = pgTable(
  'user_rating_stats',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    receivedRole: tripParticipantRoleEnum('received_role').notNull(),
    averageScore: doublePrecision('average_score').notNull().default(0),
    ratingsCount: integer('ratings_count').notNull().default(0),
    commentsCount: integer('comments_count').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userRoleUnique: uniqueIndex('user_rating_stats_user_role_unique').on(
      table.userId,
      table.receivedRole,
    ),
    userIdx: index('user_rating_stats_user_idx').on(table.userId),
    averageScoreRange: check(
      'user_rating_stats_average_score_range',
      sql`${table.averageScore} >= 0 AND ${table.averageScore} <= 5`,
    ),
    ratingsCountNonNegative: check(
      'user_rating_stats_ratings_count_non_negative',
      sql`${table.ratingsCount} >= 0`,
    ),
    commentsCountNonNegative: check(
      'user_rating_stats_comments_count_non_negative',
      sql`${table.commentsCount} >= 0`,
    ),
  }),
);

export const externalReputationImports = pgTable(
  'external_reputation_imports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: externalReputationProviderEnum('provider').notNull(),
    externalUserId: varchar('external_user_id', { length: 120 }).notNull(),
    externalDisplayName: varchar('external_display_name', { length: 160 }),
    status: externalReputationImportStatusEnum('status').notNull().default('not_started'),
    nameMatchScore: doublePrecision('name_match_score'),
    tripsCount: integer('trips_count').notNull().default(0),
    ratingsCount: integer('ratings_count').notNull().default(0),
    commentsCount: integer('comments_count').notNull().default(0),
    errorCode: varchar('error_code', { length: 80 }),
    errorMessage: text('error_message'),
    metadata: jsonb('metadata').notNull().default({}),
    importedAt: timestamp('imported_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userProviderUnique: uniqueIndex('external_reputation_imports_user_provider_unique').on(
      table.userId,
      table.provider,
    ),
    providerExternalUserUnique: uniqueIndex(
      'external_reputation_imports_provider_external_user_unique',
    ).on(table.provider, table.externalUserId),
    userStatusIdx: index('external_reputation_imports_user_status_idx').on(
      table.userId,
      table.status,
    ),
  }),
);

export const externalUserReviews = pgTable(
  'external_user_reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: externalReputationProviderEnum('provider').notNull(),
    externalReviewId: varchar('external_review_id', { length: 160 }).notNull(),
    externalAuthorId: varchar('external_author_id', { length: 160 }),
    externalAuthorName: varchar('external_author_name', { length: 160 }).notNull(),
    subjectRole: tripParticipantRoleEnum('subject_role').notNull().default('driver'),
    score: integer('score').notNull(),
    comment: text('comment'),
    externalTripId: varchar('external_trip_id', { length: 160 }),
    externalCreatedAt: timestamp('external_created_at', { withTimezone: true }),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    providerReviewUnique: uniqueIndex('external_user_reviews_provider_review_unique').on(
      table.provider,
      table.externalReviewId,
    ),
    userProviderCreatedAtIdx: index('external_user_reviews_user_provider_created_at_idx').on(
      table.userId,
      table.provider,
      table.createdAt,
    ),
    scoreRange: check('external_user_reviews_score_range', sql`${table.score} BETWEEN 1 AND 5`),
  }),
);

export const driverPreferences = pgTable(
  'driver_preferences',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    defaultLuggageSmallCount: integer('default_luggage_small_count').notNull().default(0),
    defaultLuggageMediumCount: integer('default_luggage_medium_count').notNull().default(0),
    defaultLuggageLargeCount: integer('default_luggage_large_count').notNull().default(0),
    defaultSmokingAllowed: boolean('default_smoking_allowed').notNull().default(true),
    defaultChildrenAllowed: boolean('default_children_allowed').notNull().default(true),
    defaultPetsAllowed: boolean('default_pets_allowed').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userUnique: uniqueIndex('driver_preferences_user_unique').on(table.userId),
  }),
);

export const bookings = pgTable('bookings', {
  id: uuid('id').defaultRandom().primaryKey(),
  tripId: uuid('trip_id')
    .notNull()
    .references(() => trips.id),
  passengerUserId: uuid('passenger_user_id')
    .notNull()
    .references(() => users.id),
  status: bookingStatusEnum('status').notNull().default('pending'),
  seatsReserved: integer('seats_reserved').notNull().default(1),
  totalPriceArsCents: integer('total_price_ars_cents').notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const chatThreads = pgTable(
  'chat_threads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    bookingUnique: uniqueIndex('chat_threads_booking_id_unique').on(table.bookingId),
  }),
);

export const chatKeyVersions = pgTable(
  'chat_key_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    version: integer('version').notNull(),
    wrappedDek: text('wrapped_dek').notNull(),
    wrapIv: varchar('wrap_iv', { length: 64 }).notNull(),
    wrapAuthTag: varchar('wrap_auth_tag', { length: 64 }).notNull(),
    isActive: boolean('is_active').notNull().default(false),
    createdByUserId: uuid('created_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    rotatedFromVersion: integer('rotated_from_version'),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    retiredAt: timestamp('retired_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    versionUnique: uniqueIndex('chat_key_versions_version_unique').on(table.version),
  }),
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    threadId: uuid('thread_id')
      .notNull()
      .references(() => chatThreads.id, { onDelete: 'cascade' }),
    senderUserId: uuid('sender_user_id')
      .notNull()
      .references(() => users.id),
    clientMessageId: uuid('client_message_id').notNull(),
    messageType: chatMessageTypeEnum('message_type').notNull(),
    encryptedContent: text('encrypted_content').notNull(),
    iv: varchar('iv', { length: 64 }).notNull(),
    authTag: varchar('auth_tag', { length: 64 }).notNull(),
    keyVersion: integer('key_version').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    threadCreatedAtIdx: index('chat_messages_thread_created_at_idx').on(
      table.threadId,
      table.createdAt,
    ),
    threadClientUnique: uniqueIndex('chat_messages_thread_client_message_id_unique').on(
      table.threadId,
      table.clientMessageId,
    ),
  }),
);

export const chatMessageAttachments = pgTable(
  'chat_message_attachments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => chatMessages.id, { onDelete: 'cascade' }),
    objectKey: text('object_key').notNull(),
    mimeType: varchar('mime_type', { length: 64 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    messageUnique: uniqueIndex('chat_message_attachments_message_id_unique').on(table.messageId),
  }),
);

export const userRoles = pgTable(
  'user_roles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: userRoleEnum('role').notNull(),
    grantedByUserId: uuid('granted_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userRoleUnique: uniqueIndex('user_roles_user_id_role_unique').on(table.userId, table.role),
  }),
);

export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    actorRole: userRoleEnum('actor_role'),
    targetUserId: uuid('target_user_id').references(() => users.id, { onDelete: 'set null' }),
    resourceType: varchar('resource_type', { length: 64 }).notNull(),
    resourceId: varchar('resource_id', { length: 120 }),
    action: varchar('action', { length: 64 }).notNull(),
    reason: text('reason'),
    requestId: varchar('request_id', { length: 120 }),
    ipAddress: varchar('ip_address', { length: 120 }),
    userAgent: text('user_agent'),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    actorCreatedAtIdx: index('admin_audit_logs_actor_created_at_idx').on(
      table.actorUserId,
      table.createdAt,
    ),
    targetUserCreatedAtIdx: index('admin_audit_logs_target_user_created_at_idx').on(
      table.targetUserId,
      table.createdAt,
    ),
    resourceCreatedAtIdx: index('admin_audit_logs_resource_created_at_idx').on(
      table.resourceType,
      table.resourceId,
      table.createdAt,
    ),
    actionCreatedAtIdx: index('admin_audit_logs_action_created_at_idx').on(
      table.action,
      table.createdAt,
    ),
  }),
);

export const adminNotes = pgTable(
  'admin_notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    authorUserId: uuid('author_user_id').references(() => users.id, { onDelete: 'set null' }),
    resourceType: varchar('resource_type', { length: 64 }),
    resourceId: varchar('resource_id', { length: 120 }),
    note: text('note').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userCreatedAtIdx: index('admin_notes_user_created_at_idx').on(table.userId, table.createdAt),
    authorCreatedAtIdx: index('admin_notes_author_created_at_idx').on(
      table.authorUserId,
      table.createdAt,
    ),
    resourceCreatedAtIdx: index('admin_notes_resource_created_at_idx').on(
      table.resourceType,
      table.resourceId,
      table.createdAt,
    ),
  }),
);

export const chatAuditEvents = pgTable(
  'chat_audit_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    eventType: chatAuditEventTypeEnum('event_type').notNull(),
    bookingId: uuid('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
    threadId: uuid('thread_id').references(() => chatThreads.id, { onDelete: 'set null' }),
    messageId: uuid('message_id').references(() => chatMessages.id, { onDelete: 'set null' }),
    reason: text('reason'),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    bookingCreatedAtIdx: index('chat_audit_events_booking_created_at_idx').on(
      table.bookingId,
      table.createdAt,
    ),
  }),
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id),
    passengerUserId: uuid('passenger_user_id')
      .notNull()
      .references(() => users.id),
    driverUserId: uuid('driver_user_id')
      .notNull()
      .references(() => users.id),
    provider: paymentProviderEnum('provider').notNull().default('dlocal'),
    method: paymentMethodEnum('method').notNull().default('dlocal'),
    providerPaymentId: varchar('provider_payment_id', { length: 120 }),
    providerOrderId: varchar('provider_order_id', { length: 125 }).notNull(),
    status: paymentStatusEnum('status').notNull().default('created'),
    providerStatus: varchar('provider_status', { length: 40 }),
    providerStatusCode: varchar('provider_status_code', { length: 20 }),
    providerStatusDetail: text('provider_status_detail'),
    escrowStatus: paymentEscrowStatusEnum('escrow_status').notNull().default('none'),
    currency: varchar('currency', { length: 3 }).notNull().default('ARS'),
    grossAmountCents: integer('gross_amount_cents').notNull(),
    platformFeeCents: integer('platform_fee_cents').notNull().default(0),
    driverAmountCents: integer('driver_amount_cents').notNull(),
    amountArsCents: integer('amount_ars_cents').notNull(),
    idempotencyKey: varchar('idempotency_key', { length: 42 }).notNull(),
    checkoutUrl: text('checkout_url'),
    notificationUrl: text('notification_url'),
    metadata: jsonb('metadata').notNull().default({}),
    settled: boolean('settled').notNull().default(false),
    authorizedAt: timestamp('authorized_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    failedAt: timestamp('failed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    refundedAt: timestamp('refunded_at', { withTimezone: true }),
    releasedAt: timestamp('released_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    bookingCreatedAtIdx: index('payments_booking_created_at_idx').on(
      table.bookingId,
      table.createdAt,
    ),
    passengerCreatedAtIdx: index('payments_passenger_created_at_idx').on(
      table.passengerUserId,
      table.createdAt,
    ),
    driverCreatedAtIdx: index('payments_driver_created_at_idx').on(
      table.driverUserId,
      table.createdAt,
    ),
    providerPaymentUnique: uniqueIndex('payments_provider_payment_id_unique').on(
      table.provider,
      table.providerPaymentId,
    ),
    providerOrderUnique: uniqueIndex('payments_provider_order_id_unique').on(
      table.provider,
      table.providerOrderId,
    ),
    idempotencyUnique: uniqueIndex('payments_idempotency_key_unique').on(table.idempotencyKey),
  }),
);

export const payouts = pgTable(
  'payouts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    paymentId: uuid('payment_id')
      .notNull()
      .references(() => payments.id),
    bookingId: uuid('booking_id')
      .notNull()
      .references(() => bookings.id),
    driverUserId: uuid('driver_user_id')
      .notNull()
      .references(() => users.id),
    provider: paymentProviderEnum('provider').notNull().default('dlocal'),
    providerPayoutId: varchar('provider_payout_id', { length: 120 }),
    externalId: varchar('external_id', { length: 125 }).notNull(),
    status: payoutStatusEnum('status').notNull().default('created'),
    providerStatus: varchar('provider_status', { length: 40 }),
    providerStatusCode: varchar('provider_status_code', { length: 20 }),
    providerStatusDetail: text('provider_status_detail'),
    amountCents: integer('amount_cents').notNull(),
    currency: varchar('currency', { length: 3 }).notNull().default('ARS'),
    country: varchar('country', { length: 2 }).notNull().default('AR'),
    method: payoutMethodEnum('method').notNull(),
    flowType: varchar('flow_type', { length: 10 }).notNull().default('B2C'),
    onHold: boolean('on_hold').notNull().default(true),
    idempotencyKey: varchar('idempotency_key', { length: 42 }).notNull(),
    metadata: jsonb('metadata').notNull().default({}),
    releasedAt: timestamp('released_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    failedAt: timestamp('failed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    paymentCreatedAtIdx: index('payouts_payment_created_at_idx').on(
      table.paymentId,
      table.createdAt,
    ),
    driverCreatedAtIdx: index('payouts_driver_created_at_idx').on(
      table.driverUserId,
      table.createdAt,
    ),
    providerPayoutUnique: uniqueIndex('payouts_provider_payout_id_unique').on(
      table.provider,
      table.providerPayoutId,
    ),
    externalIdUnique: uniqueIndex('payouts_external_id_unique').on(
      table.provider,
      table.externalId,
    ),
    idempotencyUnique: uniqueIndex('payouts_idempotency_key_unique').on(table.idempotencyKey),
  }),
);

export const paymentEvents = pgTable(
  'payment_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    paymentId: uuid('payment_id').references(() => payments.id, { onDelete: 'set null' }),
    payoutId: uuid('payout_id').references(() => payouts.id, { onDelete: 'set null' }),
    provider: paymentProviderEnum('provider').notNull().default('dlocal'),
    eventType: paymentEventTypeEnum('event_type').notNull(),
    source: paymentEventSourceEnum('source').notNull(),
    providerEventId: varchar('provider_event_id', { length: 160 }),
    eventDedupeKey: varchar('event_dedupe_key', { length: 220 }).notNull(),
    signatureVerified: boolean('signature_verified').notNull().default(false),
    rawPayload: jsonb('raw_payload').notNull().default({}),
    normalizedPayload: jsonb('normalized_payload').notNull().default({}),
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    processingError: text('processing_error'),
  },
  (table) => ({
    paymentReceivedAtIdx: index('payment_events_payment_received_at_idx').on(
      table.paymentId,
      table.receivedAt,
    ),
    payoutReceivedAtIdx: index('payment_events_payout_received_at_idx').on(
      table.payoutId,
      table.receivedAt,
    ),
    dedupeUnique: uniqueIndex('payment_events_dedupe_key_unique').on(
      table.provider,
      table.eventDedupeKey,
    ),
  }),
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventKey: varchar('event_key', { length: 160 }).notNull(),
    eventVersion: integer('event_version').notNull().default(1),
    channel: notificationChannelEnum('channel').notNull(),
    title: varchar('title', { length: 180 }).notNull(),
    body: text('body').notNull(),
    payload: jsonb('payload').notNull().default({}),
    dedupeKey: varchar('dedupe_key', { length: 120 }),
    deliveryStatus: notificationDeliveryStatusEnum('delivery_status').notNull().default('pending'),
    providerMessageId: varchar('provider_message_id', { length: 255 }),
    providerError: text('provider_error'),
    readAt: timestamp('read_at', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userCreatedAtIdx: index('notifications_user_id_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
    userReadAtIdx: index('notifications_user_id_read_at_idx').on(table.userId, table.readAt),
    eventCreatedAtIdx: index('notifications_event_key_created_at_idx').on(
      table.eventKey,
      table.createdAt,
    ),
    userEventChannelDedupeUnique: uniqueIndex(
      'notifications_user_event_channel_dedupe_key_unique',
    ).on(table.userId, table.eventKey, table.channel, table.dedupeKey),
  }),
);

export const notificationPreferences = pgTable(
  'notification_preferences',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventKey: varchar('event_key', { length: 160 }).notNull().default('*'),
    channel: notificationChannelEnum('channel').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userEventChannelUnique: uniqueIndex('notification_preferences_user_event_channel_unique').on(
      table.userId,
      table.eventKey,
      table.channel,
    ),
    userChannelIdx: index('notification_preferences_user_id_channel_idx').on(
      table.userId,
      table.channel,
    ),
  }),
);

export const emailLogs = pgTable(
  'email_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    notificationId: uuid('notification_id').references(() => notifications.id, {
      onDelete: 'set null',
    }),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    eventKey: varchar('event_key', { length: 160 }).notNull(),
    provider: emailProviderEnum('provider').notNull().default('resend'),
    fromEmail: varchar('from_email', { length: 320 }).notNull(),
    toEmail: varchar('to_email', { length: 320 }).notNull(),
    templateId: varchar('template_id', { length: 120 }),
    subject: varchar('subject', { length: 180 }).notNull(),
    htmlBody: text('html_body'),
    textBody: text('text_body'),
    metadata: jsonb('metadata').notNull().default({}),
    deliveryStatus: emailDeliveryStatusEnum('delivery_status').notNull().default('pending'),
    providerMessageId: varchar('provider_message_id', { length: 255 }),
    providerError: text('provider_error'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    eventCreatedAtIdx: index('email_logs_event_key_created_at_idx').on(
      table.eventKey,
      table.createdAt,
    ),
    userCreatedAtIdx: index('email_logs_user_id_created_at_idx').on(table.userId, table.createdAt),
    providerMessageIdIdx: index('email_logs_provider_message_id_idx').on(table.providerMessageId),
  }),
);

export const emailOtpVerifications = pgTable(
  'email_otp_verifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 320 }).notNull(),
    purpose: emailOtpPurposeEnum('purpose').notNull().default('signup_verification'),
    otpHash: varchar('otp_hash', { length: 128 }).notNull(),
    attemptCount: integer('attempt_count').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(5),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    provider: emailProviderEnum('provider').notNull().default('resend'),
    deliveryStatus: emailDeliveryStatusEnum('delivery_status').notNull().default('pending'),
    providerMessageId: varchar('provider_message_id', { length: 255 }),
    providerError: text('provider_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userPurposeCreatedAtIdx: index('email_otp_verifications_user_purpose_created_at_idx').on(
      table.userId,
      table.purpose,
      table.createdAt,
    ),
    emailPurposeCreatedAtIdx: index('email_otp_verifications_email_purpose_created_at_idx').on(
      table.email,
      table.purpose,
      table.createdAt,
    ),
    providerMessageIdIdx: index('email_otp_verifications_provider_message_id_idx').on(
      table.providerMessageId,
    ),
  }),
);

export const waitlistContacts = pgTable(
  'waitlist_contacts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 320 }).notNull(),
    phone: varchar('phone', { length: 32 }),
    city: varchar('city', { length: 80 }),
    source: varchar('source', { length: 32 }).notNull().default('waitlist'),
    status: varchar('status', { length: 32 }).notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    firstMessageSent: boolean('first_message_sent').notNull().default(false),
  },
  (table) => ({
    emailUnique: uniqueIndex('waitlist_contacts_email_unique').on(table.email),
    phoneIdx: index('waitlist_contacts_phone_idx').on(table.phone),
    statusCreatedAtIdx: index('waitlist_contacts_status_created_at_idx').on(
      table.status,
      table.createdAt,
    ),
    createdAtIdx: index('waitlist_contacts_created_at_idx').on(table.createdAt),
  }),
);

export const manualVerifications = pgTable('manual_verifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  kind: varchar('kind', { length: 40 }).notNull(),
  status: varchar('status', { length: 40 }).notNull().default('pending'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const verificationSessions = pgTable('verification_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  provider: verificationProviderEnum('provider').notNull().default('didit'),
  providerSessionId: uuid('provider_session_id').notNull().unique(),
  providerSessionNumber: integer('provider_session_number'),
  providerStatus: varchar('provider_status', { length: 40 }).notNull(),
  localStatus: verificationStatusEnum('local_status').notNull().default('dni_pending'),
  workflowId: varchar('workflow_id', { length: 120 }).notNull(),
  callbackUrl: text('callback_url'),
  verificationUrl: text('verification_url').notNull(),
  sessionToken: text('session_token').notNull(),
  vendorData: varchar('vendor_data', { length: 120 }),
  metadata: jsonb('metadata').notNull().default({}),
  decision: jsonb('decision').notNull().default({}),
  consentVersion: varchar('consent_version', { length: 40 }),
  consentAcceptedAt: timestamp('consent_accepted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
});

export const verificationEvents = pgTable('verification_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  verificationSessionId: uuid('verification_session_id')
    .notNull()
    .references(() => verificationSessions.id),
  providerStatus: varchar('provider_status', { length: 40 }).notNull(),
  webhookType: varchar('webhook_type', { length: 60 }).notNull(),
  payload: jsonb('payload').notNull().default({}),
  receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  signatureVerified: boolean('signature_verified').notNull().default(false),
});

export const mercadoPagoIdentityAttempts = pgTable(
  'mercado_pago_identity_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    state: varchar('state', { length: 120 }).notNull().unique(),
    dniHash: varchar('dni_hash', { length: 64 }).notNull(),
    providerEnvironment: varchar('provider_environment', { length: 20 }).notNull(),
    status: varchar('status', { length: 20 }).notNull().default('pending'),
    result: varchar('result', { length: 40 }),
    matchScoreBucket: varchar('match_score_bucket', { length: 20 }),
    providerUserId: varchar('provider_user_id', { length: 120 }),
    codeVerifier: varchar('code_verifier', { length: 128 }),
    failureCode: varchar('failure_code', { length: 60 }),
    failureReason: varchar('failure_reason', { length: 120 }),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => ({
    userCreatedAtIdx: index('mercado_pago_identity_attempts_user_id_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
    stateIdx: index('mercado_pago_identity_attempts_state_idx').on(table.state),
  }),
);

export const userVerifications = pgTable(
  'user_verifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: verificationProviderEnum('provider').notNull().default('didit'),
    purpose: verificationPurposeEnum('purpose').notNull(),
    targetLevel: verificationLevelEnum('target_level').notNull(),
    achievedLevel: verificationLevelEnum('achieved_level').notNull().default('unverified'),
    status: verificationOutcomeStatusEnum('status').notNull().default('pending'),
    verificationSessionId: uuid('verification_session_id').references(
      () => verificationSessions.id,
      {
        onDelete: 'set null',
      },
    ),
    manualVerificationId: uuid('manual_verification_id').references(() => manualVerifications.id, {
      onDelete: 'set null',
    }),
    countryCode: varchar('country_code', { length: 2 }),
    notes: text('notes'),
    metadata: jsonb('metadata').notNull().default({}),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userCreatedAtIdx: index('user_verifications_user_id_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
    userStatusIdx: index('user_verifications_user_id_status_idx').on(table.userId, table.status),
    verificationSessionIdx: index('user_verifications_session_id_idx').on(
      table.verificationSessionId,
    ),
    mercadoPagoApprovedIdentityUnique: uniqueIndex('user_verifications_mp_approved_identity_unique')
      .on(table.userId, table.provider, table.purpose)
      .where(
        sql`${table.provider} = 'mercado_pago' AND ${table.purpose} = 'onboarding_identity' AND ${table.status} = 'approved'`,
      ),
  }),
);

export const kycWaitlistEntries = pgTable(
  'kyc_waitlist_entries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 120 }).notNull(),
    source: varchar('source', { length: 40 }).notNull(),
    reason: varchar('reason', { length: 60 }).notNull(),
    status: varchar('status', { length: 30 }).notNull().default('joined'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userReasonUnique: uniqueIndex('kyc_waitlist_entries_user_reason_unique').on(
      table.userId,
      table.reason,
    ),
    statusCreatedAtIdx: index('kyc_waitlist_entries_status_created_at_idx').on(
      table.status,
      table.createdAt,
    ),
  }),
);

export const driverDocuments = pgTable(
  'driver_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userVerificationId: uuid('user_verification_id').references(() => userVerifications.id, {
      onDelete: 'set null',
    }),
    documentType: driverDocumentTypeEnum('document_type')
      .notNull()
      .default('argentina_driver_license'),
    status: driverDocumentStatusEnum('status').notNull().default('pending'),
    issuingCountry: varchar('issuing_country', { length: 2 }).notNull(),
    licenseNumber: varchar('license_number', { length: 64 }),
    licenseNumberEncrypted: text('license_number_encrypted'),
    licenseNumberHash: varchar('license_number_hash', { length: 64 }),
    licenseCategory: varchar('license_category', { length: 32 }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    frontEvidenceUrl: text('front_evidence_url'),
    backEvidenceUrl: text('back_evidence_url'),
    selfieEvidenceUrl: text('selfie_evidence_url'),
    providerDocumentId: varchar('provider_document_id', { length: 120 }),
    providerPayload: jsonb('provider_payload').notNull().default({}),
    rejectionReason: text('rejection_reason'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userTypeCreatedAtIdx: index('driver_documents_user_id_type_created_at_idx').on(
      table.userId,
      table.documentType,
      table.createdAt,
    ),
    userStatusIdx: index('driver_documents_user_id_status_idx').on(table.userId, table.status),
    licenseNumberHashIdx: index('driver_documents_license_number_hash_idx')
      .on(table.licenseNumberHash)
      .where(sql`${table.licenseNumberHash} IS NOT NULL`),
  }),
);

export const carMakes = pgTable(
  'car_makes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    normalizedName: varchar('normalized_name', { length: 120 }).notNull(),
    source: carCatalogSourceEnum('source').notNull().default('api_ninjas'),
    sourceYear: integer('source_year'),
    importedAt: timestamp('imported_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    normalizedNameUnique: uniqueIndex('car_makes_normalized_name_unique').on(table.normalizedName),
  }),
);

export const carModels = pgTable(
  'car_models',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    makeId: uuid('make_id')
      .notNull()
      .references(() => carMakes.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    normalizedName: varchar('normalized_name', { length: 120 }).notNull(),
    source: carCatalogSourceEnum('source').notNull().default('api_ninjas'),
    sourceYear: integer('source_year'),
    importedAt: timestamp('imported_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    makeIdNormalizedNameUnique: uniqueIndex('car_models_make_id_normalized_name_unique').on(
      table.makeId,
      table.normalizedName,
    ),
  }),
);

export const carModelYears = pgTable(
  'car_model_years',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    modelId: uuid('model_id')
      .notNull()
      .references(() => carModels.id, { onDelete: 'cascade' }),
    year: integer('year').notNull(),
    source: carCatalogSourceEnum('source').notNull().default('api_ninjas'),
    importedAt: timestamp('imported_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    yearIdx: index('car_model_years_year_idx').on(table.year),
    modelYearUnique: uniqueIndex('car_model_years_model_id_year_unique').on(
      table.modelId,
      table.year,
    ),
  }),
);
