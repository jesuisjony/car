import { RequestHomeScreen } from '../../../src/components/request/RequestHomeScreen';

export default function HomeTab(): JSX.Element {
  return <RequestHomeScreen showBottomNav={false} testID="home-screen" />;
}
