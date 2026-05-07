import { useState } from 'react';

import { VideoBackground } from './components/VideoBackground';
import { WaitlistForm } from './components/WaitlistForm';
import { WaitlistSuccess } from './components/WaitlistSuccess';

export default function WaitlistPage(): JSX.Element {
  const [isSubmitted, setIsSubmitted] = useState(false);

  return (
    <main className="relative min-h-screen w-full overflow-hidden">
      {/* Final design from Figma will be applied here */}
      <VideoBackground />

      <section className="relative z-10 flex min-h-screen w-full items-center justify-center p-6">
        {/* Final design from Figma will be applied here */}
        <div className="w-full max-w-xl">
          {isSubmitted ? (
            <WaitlistSuccess
              onReset={() => {
                setIsSubmitted(false);
              }}
            />
          ) : (
            <WaitlistForm
              onSuccess={() => {
                setIsSubmitted(true);
              }}
            />
          )}
        </div>
      </section>
    </main>
  );
}
