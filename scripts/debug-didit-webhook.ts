#!/usr/bin/env bun
/**
 * Diagnostic script for Didit webhook signature verification.
 *
 * Run this after receiving a failing webhook to check:
 * 1. Whether your DIDIT_WEBHOOK_SECRET matches what Didit has on file
 * 2. Which signature algorithm (V2, Simple blog, Simple demo, Original) matches
 *
 * Usage:
 *   bun run scripts/debug-didit-webhook.ts
 *
 * It will read the last webhook payload from a temp file, or you can paste one in.
 */

import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

function loadEnv(filePath: string): Record<string, string> {
  const env: Record<string, string> = {};
  if (!existsSync(filePath)) return env;
  const content = readFileSync(filePath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    env[key] = value;
  }
  return env;
}

const rootEnv = loadEnv('.env');
const localEnv = loadEnv('.env.local');
const env = { ...localEnv, ...rootEnv };

const secret = env.DIDIT_WEBHOOK_SECRET;
const apiKey = env.DIDIT_API_KEY;

if (!secret) {
  console.error('❌ DIDIT_WEBHOOK_SECRET not found in .env');
  process.exit(1);
}

console.log('Current DIDIT_WEBHOOK_SECRET from .env:', secret.slice(0, 8) + '...');
console.log('');

if (apiKey) {
  console.log('Fetching current webhook config from Didit API...');
  fetch(`${env.DIDIT_API_BASE_URL ?? 'https://verification.didit.me/v3'}/webhook/`, {
    headers: { 'x-api-key': apiKey },
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.secret_shared_key) {
        const matches = data.secret_shared_key === secret;
        console.log('Didit API secret_shared_key:', data.secret_shared_key.slice(0, 8) + '...');
        console.log('Match with .env?', matches ? '✅ YES' : '❌ NO - secrets differ!');
        if (!matches) {
          console.log('');
          console.log('👉 Fix: update DIDIT_WEBHOOK_SECRET in .env to match Didit dashboard');
        }
      } else {
        console.log('Could not retrieve secret_shared_key from Didit API.');
        console.log('Response:', JSON.stringify(data, null, 2));
      }
    })
    .catch((err) => {
      console.error('Failed to fetch webhook config:', err.message);
    });
} else {
  console.log('No DIDIT_API_KEY found, skipping API secret comparison.');
}

// Default test payload (the one from the user's failing webhook)
const testPayload = {
  session_id: 'de4fa970-dcd5-404c-baa9-efa0266f36b6',
  status: 'Approved',
  vendor_data: 'test-vendor-data-123',
  webhook_type: 'status.updated',
  timestamp: 1778864536,
  created_at: 1778864536,
  workflow_id: '7898f93b-1f92-4abf-9631-5cfa7f32beb1',
  metadata: { test_webhook: true },
  decision: {
    session_id: 'de4fa970-dcd5-404c-baa9-efa0266f36b6',
    session_number: 12345,
    session_url: 'https://verify.didit.me/session/-E8ZuOuBRuis',
    status: 'Approved',
    workflow_id: '7898f93b-1f92-4abf-9631-5cfa7f32beb1',
    features: ['ID_VERIFICATION', 'LIVENESS', 'FACE_MATCH', 'AML'],
    vendor_data: 'test-vendor-data-123',
    metadata: { test_webhook: true },
    callback: 'https://example.com/callback',
    id_verifications: [
      {
        status: 'Approved',
        full_name: 'John Michael Smith',
        first_name: 'John Michael',
        last_name: 'Smith',
        date_of_birth: '1988-03-15',
        document_type: "Driver's License",
        document_number: 'D1234567890',
        issuing_state: 'USA',
        issuing_state_name: 'United States',
        nationality: 'USA',
        expiration_date: '2028-03-15',
        date_of_issue: '2020-03-15',
        age: 36,
        gender: 'M',
        address: '123 Main Street, Apt 4B, New York, NY 10001',
        formatted_address: null,
        place_of_birth: 'Los Angeles',
        personal_number: null,
        marital_status: 'UNKNOWN',
        parsed_address: {
          street_1: '123 Main Street',
          street_2: 'Apt 4B',
          city: 'New York',
          region: 'NY',
          postal_code: '10001',
          country: 'USA',
        },
        front_image: 'https://cdn.didit.me/test/630ba9af-7ca4-4572-8c4a-6b2d0f389cdc/front.jpg',
        back_image: 'https://cdn.didit.me/test/630ba9af-7ca4-4572-8c4a-6b2d0f389cdc/back.jpg',
        portrait_image:
          'https://cdn.didit.me/test/630ba9af-7ca4-4572-8c4a-6b2d0f389cdc/portrait.jpg',
        full_front_image:
          'https://cdn.didit.me/test/630ba9af-7ca4-4572-8c4a-6b2d0f389cdc/full_front.jpg',
        full_back_image:
          'https://cdn.didit.me/test/630ba9af-7ca4-4572-8c4a-6b2d0f389cdc/full_back.jpg',
        front_video: null,
        back_video: null,
        front_image_camera_front: null,
        back_image_camera_front: null,
        front_image_camera_front_face_match_score: null,
        back_image_camera_front_face_match_score: null,
        front_image_quality_score: {
          focus_score: 85.3,
          brightness_score: 92.1,
          brightness_issue: 'ok',
          is_document_fully_visible: true,
          resolution_score: 72.4,
          overall_score: 88.7,
        },
        back_image_quality_score: {
          focus_score: 85.3,
          brightness_score: 92.1,
          brightness_issue: 'ok',
          is_document_fully_visible: true,
          resolution_score: 72.4,
          overall_score: 88.7,
        },
        extra_fields: {
          dl_categories: ['C', 'D'],
          reference_number: '842309925',
        },
        extra_files: [],
        warnings: [],
        node_id: 'node-id-verification-1',
      },
    ],
    nfc_verifications: null,
    liveness_checks: [
      {
        status: 'Approved',
        liveness_score: 0.98,
        face_image: 'https://cdn.didit.me/test/b5b1c399-6c6a-4af7-9354-8d0878e9d1f7/liveness.jpg',
        node_id: 'node-liveness-1',
      },
    ],
    face_matches: [
      {
        status: 'Approved',
        face_match_score: 0.94,
        similarity_percentage: 94,
        node_id: 'node-face-match-1',
      },
    ],
    poa_verifications: null,
    phone_verifications: null,
    email_verifications: null,
    aml_screenings: [
      {
        status: 'Approved',
        total_hits: 0,
        screened_data: {
          full_name: 'John Michael Smith',
          date_of_birth: '1988-03-15',
        },
        hits: [],
        is_ongoing_monitoring_enabled: false,
        ongoing_monitoring_last_check: null,
        node_id: 'node-aml-1',
      },
    ],
    ip_analyses: [
      {
        ip_address: '85.123.45.67',
        country: 'ESP',
        country_name: 'Spain',
        city: 'Madrid',
        region: 'Community of Madrid',
        latitude: 40.4168,
        longitude: -3.7038,
        is_vpn: false,
        is_proxy: false,
        is_tor: false,
        is_datacenter: false,
        risk_score: 5,
        node_id: 'node-ip-analysis-1',
      },
    ],
    database_validations: null,
    questionnaire_responses: null,
    reviews: [
      {
        user: 'admin@company.com',
        new_status: 'Approved',
        comment: null,
        created_at: '2024-01-15T10:35:00.000000Z',
      },
    ],
    contact_details: null,
    expected_details: null,
    created_at: '2024-01-15T10:30:00.000000Z',
  },
};

const rawBody = JSON.stringify(testPayload);
const actualV2 = 'af23f4540bad32684392d628bdcfe437369c9a55d9660b8c6f31cc09491ffee6';
const actualSimple = '2d6d97f6d19e1a1184467649d3b58dce86407c2f33d4ee635b88e16184b64443';

console.log('');
console.log('Testing with your last webhook payload...');
console.log('');

const expectedV2 = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
console.log('V2 (raw body):', expectedV2 === actualV2 ? '✅ MATCH' : '❌ no match');

const canonicalBlog = `${testPayload.timestamp}:${testPayload.session_id}:${testPayload.status}:${testPayload.webhook_type}`;
const expectedSimpleBlog = createHmac('sha256', secret).update(canonicalBlog, 'utf8').digest('hex');
console.log(
  'Simple blog (timestamp:session_id:status:webhook_type):',
  expectedSimpleBlog === actualSimple ? '✅ MATCH' : '❌ no match',
);

const canonicalDemo = `${testPayload.session_id}|${testPayload.status}|${testPayload.created_at}`;
const expectedSimpleDemo = createHmac('sha256', secret).update(canonicalDemo, 'utf8').digest('hex');
console.log(
  'Simple demo (session_id|status|created_at):',
  expectedSimpleDemo === actualSimple ? '✅ MATCH' : '❌ no match',
);

const expectedOriginal = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
console.log('Original (raw body):', expectedOriginal === actualV2 ? '✅ MATCH' : '❌ no match');

console.log('');
if (
  expectedV2 !== actualV2 &&
  expectedSimpleBlog !== actualSimple &&
  expectedSimpleDemo !== actualSimple
) {
  console.log('❌ NONE of the signature algorithms matched with your current secret.');
  console.log(
    '   This means your DIDIT_WEBHOOK_SECRET does not match the secret Didit used to sign this webhook.',
  );
  console.log('');
  console.log('   Common causes:');
  console.log('   1. You copied the API key instead of the Webhook Secret from Didit dashboard');
  console.log('   2. You rotated the webhook secret in Didit but did not update .env');
  console.log('   3. Didit test webhooks use a different secret (check with Didit support)');
  console.log('');
  console.log('   How to fix:');
  console.log('   1. Go to https://business.didit.me → API & Webhooks');
  console.log('   2. Copy the Webhook Secret (NOT the API key)');
  console.log('   3. Update DIDIT_WEBHOOK_SECRET in your .env file');
  console.log('   4. Restart your API server');
  console.log('');
  console.log('   Or run this curl to see your current Didit secret:');
  console.log(
    `   curl ${env.DIDIT_API_BASE_URL ?? 'https://verification.didit.me/v3'}/webhook/ -H "x-api-key: YOUR_API_KEY"`,
  );
}
