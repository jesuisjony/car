export class EvolutionApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseBody?: string,
  ) {
    super(message);
    this.name = 'EvolutionApiError';
  }
}

export type EvolutionSendTextInput = {
  baseUrl: string;
  apiKey: string;
  instanceName: string;
  number: string;
  text: string;
  delay?: number;
  linkPreview?: boolean;
};

type EvolutionSendTextResult = {
  providerMessageId?: string;
  status?: string;
};

function buildSendTextUrl(baseUrl: string, instanceName: string): string {
  const root = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const endpoint = `message/sendText/${encodeURIComponent(instanceName)}`;
  return new URL(endpoint, root).toString();
}

export async function sendEvolutionTextMessage(
  input: EvolutionSendTextInput,
  options?: { fetchImpl?: typeof fetch },
): Promise<EvolutionSendTextResult> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  const response = await fetchImpl(buildSendTextUrl(input.baseUrl, input.instanceName), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: input.apiKey,
    },
    body: JSON.stringify({
      number: input.number,
      text: input.text,
      delay: input.delay,
      linkPreview: input.linkPreview ?? false,
    }),
  });

  if (!response.ok) {
    const responseBody = await response.text();
    throw new EvolutionApiError(
      `Evolution API sendText failed with status ${response.status}`,
      response.status,
      responseBody,
    );
  }

  const payload = (await response.json()) as {
    key?: { id?: string };
    status?: string;
  };

  return {
    providerMessageId: payload.key?.id,
    status: payload.status,
  };
}
