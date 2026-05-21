import { useEffect, useState } from 'react';

import { OfferHomeScreen } from '../offer/OfferHomeScreen';
import { RequestHomeScreen } from '../request/RequestHomeScreen';
import { useFlowProgressStore } from '../../store/flowProgress';

type HomeMode = 'request' | 'offer';

type HomeModeScreenProps = {
  initialMode?: HomeMode;
  showBottomNav?: boolean;
  testID?: string;
};

export function HomeModeScreen({
  initialMode = 'request',
  showBottomNav = true,
  testID,
}: HomeModeScreenProps): JSX.Element {
  const [mode, setMode] = useState<HomeMode>(initialMode);
  const setPreferredExperience = useFlowProgressStore((state) => state.setPreferredExperience);

  useEffect(() => {
    setPreferredExperience(mode);
  }, [mode, setPreferredExperience]);

  if (mode === 'offer') {
    return (
      <OfferHomeScreen
        showBottomNav={showBottomNav}
        testID={testID}
        onRequestModePress={() => setMode('request')}
      />
    );
  }

  return (
    <RequestHomeScreen
      showBottomNav={showBottomNav}
      testID={testID}
      onOfferModePress={() => setMode('offer')}
    />
  );
}
