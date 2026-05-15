import {
  diditSessionCreateInputSchema,
  diditSessionCreateResponseSchema,
  type DiditSessionStatus,
} from '@car/shared';

import type {
  CreateDiditSessionInput,
  CreateDiditSessionResult,
  DiditClientConfig,
  RetrieveDiditSessionDecisionInput,
} from './types';

const defaultDiditApiBaseUrl = 'https://verification.didit.me/v3';

type DiditCreateSessionApiResponse = {
  session_id: string;
  session_number?: number;
  session_token: string;
  status: DiditSessionStatus;
  workflow_id: string;
  vendor_data?: string;
  verification_url?: string;
  url?: string;
};

function getBaseUrl(config: DiditClientConfig): string {
  const baseUrl = config.apiBaseUrl ?? defaultDiditApiBaseUrl;
  return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}

function buildDiditSessionBody(
  workflowId: string,
  input: CreateDiditSessionInput,
): Record<string, unknown> {
  const payload = diditSessionCreateInputSchema.parse(input);

  return {
    workflow_id: workflowId,
    vendor_data: payload.userId,
    callback: payload.callbackUrl,
    callback_method: 'both',
    metadata: payload.metadata,
    language: payload.language,
    contact_details: payload.contactDetails
      ? {
          email: payload.contactDetails.email,
          phone: payload.contactDetails.phone,
          email_lang: payload.contactDetails.emailLang,
          send_notification_emails: payload.contactDetails.sendNotificationEmails,
        }
      : undefined,
    expected_details: payload.expectedDetails
      ? {
          first_name: payload.expectedDetails.firstName,
          last_name: payload.expectedDetails.lastName,
          date_of_birth: payload.expectedDetails.dateOfBirth,
          identification_number: payload.expectedDetails.identificationNumber,
          expected_document_types: payload.expectedDetails.expectedDocumentTypes,
        }
      : undefined,
  };
}

function mapDiditCreateSessionResponse(
  apiResponse: DiditCreateSessionApiResponse,
): CreateDiditSessionResult {
  return diditSessionCreateResponseSchema.parse({
    sessionId: apiResponse.session_id,
    sessionToken: apiResponse.session_token,
    sessionNumber: apiResponse.session_number,
    status: apiResponse.status,
    workflowId: apiResponse.workflow_id,
    vendorData: apiResponse.vendor_data,
    verificationUrl: apiResponse.verification_url ?? apiResponse.url,
  });
}

export async function createDiditSession(
  config: DiditClientConfig,
  input: CreateDiditSessionInput,
): Promise<CreateDiditSessionResult> {
  const baseUrl = getBaseUrl(config);
  const body = buildDiditSessionBody(config.workflowId, input);

  const response = await fetch(`${baseUrl}/session/`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Didit create session failed with status ${response.status}: ${errorBody}`);
  }

  const apiResponse = (await response.json()) as DiditCreateSessionApiResponse;
  return mapDiditCreateSessionResponse(apiResponse);
}

export async function retrieveDiditSessionDecision(
  config: DiditClientConfig,
  input: RetrieveDiditSessionDecisionInput,
): Promise<Record<string, unknown>> {
  const baseUrl = getBaseUrl(config);
  const response = await fetch(`${baseUrl}/session/${input.sessionId}/decision/`, {
    method: 'GET',
    headers: {
      'x-api-key': config.apiKey,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Didit retrieve session failed with status ${response.status}: ${errorBody}`);
  }

  return (await response.json()) as Record<string, unknown>;
}
