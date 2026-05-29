export type ManualTransferConfig = {
  alias: string;
  cbu: string;
};

export function getManualTransferInstructions(config: ManualTransferConfig): {
  alias: string;
  cbu: string;
  message: string;
} {
  return {
    alias: config.alias,
    cbu: config.cbu,
    message: 'Send transfer proof to support for manual reconciliation.',
  };
}
