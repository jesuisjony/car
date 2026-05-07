export type DiditVerificationFlow = 'identity' | 'driver_license';

export type ResolveDiditWorkflowIdInput = {
  flow: DiditVerificationFlow;
  defaultWorkflowId: string;
  identityWorkflowId?: string;
  driverLicenseWorkflowId?: string;
};

export function resolveDiditWorkflowId(input: ResolveDiditWorkflowIdInput): string {
  if (input.flow === 'driver_license') {
    return input.driverLicenseWorkflowId ?? input.defaultWorkflowId;
  }

  return input.identityWorkflowId ?? input.defaultWorkflowId;
}
