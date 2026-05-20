export type DiditVerificationFlow = 'identity' | 'driver_license' | 'background_check';

export type ResolveDiditWorkflowIdInput = {
  flow: DiditVerificationFlow;
  defaultWorkflowId: string;
  identityWorkflowId?: string;
  driverLicenseWorkflowId?: string;
  backgroundCheckWorkflowId?: string;
};

export function resolveDiditWorkflowId(input: ResolveDiditWorkflowIdInput): string {
  if (input.flow === 'driver_license') {
    return input.driverLicenseWorkflowId ?? input.defaultWorkflowId;
  }

  if (input.flow === 'background_check') {
    return input.backgroundCheckWorkflowId ?? input.defaultWorkflowId;
  }

  return input.identityWorkflowId ?? input.defaultWorkflowId;
}
