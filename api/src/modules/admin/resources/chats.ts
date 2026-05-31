import type { DatabaseMetadata } from '@adminjs/sql';

import { decryptChatMessageAction, exportChatThreadAction } from '../actions';
import { superadminRoles } from './access';
import { readOnlyResource, recordAction } from './helpers';
import type { ResourceWithOptions } from './types';

export function buildChatResources(database: DatabaseMetadata): ResourceWithOptions[] {
  return [
    {
      resource: database.table('chat_threads'),
      options: {
        id: 'chatThreads',
        navigation: { name: 'Chats', icon: 'MessageCircle' },
        titleProperty: 'booking_id',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'booking_id', 'created_at'],
        showProperties: ['id', 'booking_id', 'created_at'],
        filterProperties: ['booking_id', 'created_at'],
        actions: {
          ...readOnlyResource({}).actions,
          exportLegal: recordAction(exportChatThreadAction, 'exportLegal', superadminRoles),
        },
      },
    },
    {
      resource: database.table('chat_messages'),
      options: {
        id: 'chatMessages',
        navigation: { name: 'Chats', icon: 'MessageSquare' },
        titleProperty: 'thread_id',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: [
          'id',
          'thread_id',
          'sender_user_id',
          'message_type',
          'created_at',
          'deleted_at',
        ],
        showProperties: [
          'id',
          'thread_id',
          'sender_user_id',
          'client_message_id',
          'message_type',
          'key_version',
          'created_at',
          'deleted_at',
        ],
        filterProperties: [
          'thread_id',
          'sender_user_id',
          'message_type',
          'created_at',
          'deleted_at',
        ],
        properties: {
          encrypted_content: { isVisible: false, type: 'textarea' },
          iv: { isVisible: false },
          auth_tag: { isVisible: false },
        },
        actions: {
          ...readOnlyResource({}).actions,
          decryptMessage: recordAction(decryptChatMessageAction, 'decryptMessage', superadminRoles),
        },
      },
    },
    {
      resource: database.table('chat_message_attachments'),
      options: readOnlyResource({
        id: 'chatMessageAttachments',
        navigation: { name: 'Chats', icon: 'Paperclip' },
        titleProperty: 'object_key',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'message_id', 'mime_type', 'size_bytes', 'created_at'],
        showProperties: [
          'id',
          'message_id',
          'object_key',
          'mime_type',
          'size_bytes',
          'sha256',
          'created_at',
        ],
        filterProperties: ['message_id', 'mime_type', 'created_at'],
      }),
    },
    {
      resource: database.table('chat_key_versions'),
      options: readOnlyResource({
        id: 'chatKeyVersions',
        navigation: { name: 'Chats', icon: 'KeyRound' },
        titleProperty: 'version',
        sort: { sortBy: 'version', direction: 'desc' },
        listProperties: ['id', 'version', 'is_active', 'activated_at', 'retired_at', 'created_at'],
        showProperties: [
          'id',
          'version',
          'is_active',
          'created_by_user_id',
          'rotated_from_version',
          'activated_at',
          'retired_at',
          'created_at',
        ],
        filterProperties: ['version', 'is_active', 'created_by_user_id', 'created_at'],
        properties: {
          wrapped_dek: { isVisible: false },
          wrap_iv: { isVisible: false },
          wrap_auth_tag: { isVisible: false },
        },
      }),
    },
    {
      resource: database.table('chat_audit_events'),
      options: readOnlyResource({
        id: 'chatAuditEvents',
        navigation: { name: 'Chats', icon: 'Shield' },
        titleProperty: 'event_type',
        sort: { sortBy: 'created_at', direction: 'desc' },
        listProperties: ['id', 'actor_user_id', 'event_type', 'booking_id', 'created_at'],
        showProperties: [
          'id',
          'actor_user_id',
          'event_type',
          'booking_id',
          'thread_id',
          'message_id',
          'reason',
          'metadata',
          'created_at',
        ],
        filterProperties: ['actor_user_id', 'event_type', 'booking_id', 'created_at'],
      }),
    },
  ];
}
