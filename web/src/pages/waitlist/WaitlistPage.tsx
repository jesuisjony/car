import { useState } from 'react';

import { VideoBackground } from './components/VideoBackground';
import { WaitlistForm } from './components/WaitlistForm';
import { WaitlistSuccess } from './components/WaitlistSuccess';

export default function WaitlistPage(): JSX.Element {
  const [isSubmitted, setIsSubmitted] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      <VideoBackground />

      <section className="relative z-10 flex min-h-screen w-full items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-ink/80 p-8 backdrop-blur-md">
          {isSubmitted ? (
            <WaitlistSuccess onReset={() => setIsSubmitted(false)} />
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <h1 className="text-2xl font-bold text-white">Lista de espera</h1>
                <p className="mt-2 text-sm text-white/70">
                  Dejanos tus datos y sé de los primeros en usar Car.
                </p>
              </div>
              <WaitlistForm onSuccess={() => setIsSubmitted(true)} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
