import { useRouter } from 'expo-router';
import type { PropsWithChildren } from 'react';

import { StepScreen } from '@car/ui';

type FlowScaffoldScreenProps = PropsWithChildren<{
  eyebrow?: string;
  title: string;
  description?: string;
  nextHref?: string;
  nextLabel?: string;
  backHref?: string;
  backLabel?: string;
  footerNote?: string;
}>;

export function FlowScaffoldScreen({
  eyebrow,
  title,
  description,
  nextHref,
  nextLabel = 'Continuar',
  backHref,
  backLabel = 'Volver',
  footerNote,
  children,
}: FlowScaffoldScreenProps): JSX.Element {
  const router = useRouter();

  return (
    <StepScreen
      eyebrow={eyebrow}
      title={title}
      description={description}
      primaryLabel={nextLabel}
      onPrimaryPress={
        nextHref
          ? () => {
              router.push(nextHref);
            }
          : undefined
      }
      secondaryLabel={backLabel}
      onSecondaryPress={
        backHref
          ? () => {
              router.push(backHref);
            }
          : undefined
      }
      footerNote={footerNote}
    >
      {children}
    </StepScreen>
  );
}
