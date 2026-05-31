import type { DatabaseMetadata } from '@adminjs/sql';
import type { CurrentAdmin } from 'adminjs';

import {
  createAdminNoteAction,
  markUserInReviewAction,
  revokeUserSessionsAction,
  verifyDriverAction,
  verifyIdentityAction,
} from '../actions';
import { createAdminAuditAfterHook } from '../audit';
import {
  allAdminRoles,
  hasAnyRole,
  userRoleValues,
  verificationLevelValues,
  verificationStatusValues,
} from './access';
import { managedCrud, readAccess, readOnlyResource, recordAction } from './helpers';
import type { ResourceWithOptions } from './types';

export function buildUserResources(database: DatabaseMetadata): ResourceWithOptions[] {
  return [
    {
      resource: database.table('users'),
      options: {
        navigation: { name: 'Users', icon: 'User' },
        titleProperty: 'email',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: [
          'id',
          'full_name',
          'email',
          'verification_status',
          'verification_level',
          'trust_score',
          'created_at',
        ],
        showProperties: [
          'id',
          'full_name',
          'email',
          'email_verified',
          'phone_number_verified',
          'country_code',
          'verification_status',
          'verification_level',
          'trust_score',
          'driver_license_issuer_country',
          'driver_license_category',
          'driver_license_expires_at',
          'driver_license_verified_at',
          'bio',
          'created_at',
          'updated_at',
        ],
        editProperties: [
          'full_name',
          'email',
          'country_code',
          'verification_status',
          'verification_level',
          'trust_score',
          'bio',
        ],
        filterProperties: [
          'id',
          'full_name',
          'email',
          'country_code',
          'verification_status',
          'verification_level',
          'created_at',
          'updated_at',
        ],
        properties: {
          verification_status: { availableValues: verificationStatusValues },
          verification_level: { availableValues: verificationLevelValues },
          phone_number: { isVisible: false },
          phone_number_encrypted: { isVisible: false },
          phone_number_hash: { isVisible: false },
          dni: { isVisible: false },
          dni_encrypted: { isVisible: false },
          dni_hash: { isVisible: false },
          driver_license_number: { isVisible: false },
          driver_license_number_encrypted: { isVisible: false },
          driver_license_number_hash: { isVisible: false },
        },
        actions: {
          ...managedCrud(),
          ...readAccess(),
          new: { isAccessible: false, isVisible: false },
          delete: { isAccessible: false, isVisible: false },
          bulkDelete: { isAccessible: false, isVisible: false },
          revokeSessions: recordAction(revokeUserSessionsAction, 'revokeSessions'),
          verifyIdentity: recordAction(verifyIdentityAction, 'verifyIdentity'),
          verifyDriver: recordAction(verifyDriverAction, 'verifyDriver'),
          markInReview: recordAction(markUserInReviewAction, 'markInReview'),
          createInternalNote: recordAction(
            createAdminNoteAction,
            'createInternalNote',
            allAdminRoles,
          ),
        },
      },
    },
    {
      resource: database.table('user_roles'),
      options: {
        id: 'userRoles',
        navigation: { name: 'Users', icon: 'Shield' },
        titleProperty: 'role',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'user_id', 'role', 'granted_by_user_id', 'created_at'],
        showProperties: ['id', 'user_id', 'role', 'granted_by_user_id', 'created_at'],
        editProperties: ['role'],
        filterProperties: ['user_id', 'role', 'granted_by_user_id', 'created_at'],
        properties: {
          role: { availableValues: userRoleValues },
        },
        actions: {
          ...managedCrud(),
          ...readAccess(),
          edit: { isAccessible: false, isVisible: false },
        },
      },
    },
    {
      resource: database.table('session'),
      options: readOnlyResource({
        id: 'sessions',
        navigation: { name: 'Users', icon: 'Activity' },
        titleProperty: 'user_id',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'user_id', 'ip_address', 'expires_at', 'created_at'],
        showProperties: ['id', 'user_id', 'ip_address', 'user_agent', 'expires_at', 'created_at'],
        filterProperties: ['user_id', 'ip_address', 'expires_at', 'created_at'],
        properties: {
          token: { isVisible: false },
          updated_at: { isVisible: false },
        },
      }),
    },
    {
      resource: database.table('account'),
      options: readOnlyResource({
        id: 'accounts',
        navigation: { name: 'Users', icon: 'Key' },
        titleProperty: 'provider_id',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'user_id', 'provider_id', 'account_id', 'created_at'],
        showProperties: [
          'id',
          'user_id',
          'provider_id',
          'account_id',
          'scope',
          'access_token_expires_at',
          'refresh_token_expires_at',
          'created_at',
          'updated_at',
        ],
        filterProperties: ['user_id', 'provider_id', 'account_id', 'created_at'],
        properties: {
          access_token: { isVisible: false },
          refresh_token: { isVisible: false },
          id_token: { isVisible: false },
          password: { isVisible: false },
        },
      }),
    },
    {
      resource: database.table('verification'),
      options: readOnlyResource({
        id: 'authVerifications',
        navigation: { name: 'Users', icon: 'ShieldCheck' },
        titleProperty: 'identifier',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'identifier', 'expires_at', 'created_at'],
        showProperties: ['id', 'identifier', 'expires_at', 'created_at', 'updated_at'],
        filterProperties: ['identifier', 'expires_at', 'created_at'],
        properties: {
          value: { isVisible: false },
        },
      }),
    },
    {
      resource: database.table('driver_preferences'),
      options: {
        id: 'driverPreferences',
        navigation: { name: 'Users', icon: 'Settings' },
        titleProperty: 'user_id',
        sort: { sortBy: 'updated_at', direction: 'desc' },
        listProperties: [
          'id',
          'user_id',
          'default_luggage_small_count',
          'default_luggage_medium_count',
          'default_luggage_large_count',
          'updated_at',
        ],
        showProperties: [
          'id',
          'user_id',
          'default_luggage_small_count',
          'default_luggage_medium_count',
          'default_luggage_large_count',
          'default_smoking_allowed',
          'default_children_allowed',
          'default_pets_allowed',
          'created_at',
          'updated_at',
        ],
        editProperties: [
          'default_luggage_small_count',
          'default_luggage_medium_count',
          'default_luggage_large_count',
          'default_smoking_allowed',
          'default_children_allowed',
          'default_pets_allowed',
        ],
        filterProperties: ['user_id', 'updated_at'],
        actions: {
          ...managedCrud(),
          ...readAccess(),
          new: { isAccessible: false, isVisible: false },
          delete: { isAccessible: false, isVisible: false },
          bulkDelete: { isAccessible: false, isVisible: false },
        },
      },
    },
    {
      resource: database.table('admin_notes'),
      options: {
        id: 'adminNotes',
        navigation: { name: 'Users', icon: 'FileText' },
        titleProperty: 'note',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'user_id', 'author_user_id', 'resource_type', 'created_at'],
        showProperties: [
          'id',
          'user_id',
          'author_user_id',
          'resource_type',
          'resource_id',
          'note',
          'created_at',
          'updated_at',
        ],
        editProperties: ['note'],
        filterProperties: [
          'user_id',
          'author_user_id',
          'resource_type',
          'resource_id',
          'created_at',
        ],
        actions: {
          ...managedCrud(),
          ...readAccess(),
          new: {
            isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
              hasAnyRole(currentAdmin, allAdminRoles),
            before: [
              async (request, context) => {
                if (request.method === 'post' && context.currentAdmin?.id) {
                  request.payload = {
                    ...(request.payload ?? {}),
                    author_user_id: context.currentAdmin.id,
                    updated_at: new Date().toISOString(),
                  };
                }

                return request;
              },
            ],
            after: [createAdminAuditAfterHook('new')],
          },
          edit: {
            isAccessible: ({ currentAdmin }: { currentAdmin?: CurrentAdmin }) =>
              hasAnyRole(currentAdmin, allAdminRoles),
            before: [
              async (request) => {
                if (request.method === 'post') {
                  request.payload = {
                    ...(request.payload ?? {}),
                    updated_at: new Date().toISOString(),
                  };
                }

                return request;
              },
            ],
            after: [createAdminAuditAfterHook('edit')],
          },
        },
      },
    },
  ];
}
