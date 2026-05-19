import { useRouter } from 'expo-router';

import {
  RequestBottomNav,
  RequestHomeContent,
  RequestScreen,
} from '../../src/components/request/PaperRequestFlow';
import { useRequestFormStore } from '../../src/store/requestForm';

export default function RequestIndexScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination } = useRequestFormStore();

  return (
    <RequestScreen footer={<RequestBottomNav />} scroll={false}>
      <RequestHomeContent
        origin={origin || 'Buenos Aires'}
        destination={destination || 'Pinamar'}
        onOriginPress={() => router.push('/request/origin')}
        onDestinationPress={() => router.push('/request/destination')}
        onDatePress={() => router.push('/request/calendar')}
        onSearchPress={() => router.push('/request/results')}
      />
    </RequestScreen>
  );
}
