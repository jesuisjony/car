import { useEffect } from 'react';

import {
  captureWebEvent,
  useCarVariantFeatureFlag
} from './lib/posthog';

const bullets = [
  'Long-distance rides designed for Argentina',
  'Trust stack: ratings, identity checks, and transparent profiles',
  'Low-cost launch with open tooling and modular integrations'
];

export default function App(): JSX.Element {
  const heroVariant = useCarVariantFeatureFlag('marketingHeroExperiment');

  const heroSubtitle =
    heroVariant === 'value-focused'
      ? 'Save money and travel farther with transparent shared ride costs.'
      : heroVariant === 'trust-focused'
        ? 'Trust-first mobility with verification and transparent rider profiles.'
        : 'Car is a long-distance carpooling product architecture focused on Argentina, balancing low operational cost, shared mobility, and trusted community behaviors.';

  useEffect(() => {
    captureWebEvent('marketing hero viewed', {
      variant: heroVariant
    });
  }, [heroVariant]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-10">
      <header className="rounded-3xl bg-ink px-6 py-10 text-sand shadow-2xl md:px-10">
        <p className="text-sm uppercase tracking-[0.2em] text-mint">Carpooling Platform</p>
        <h1 className="mt-3 text-4xl font-bold md:text-6xl">Move farther together.</h1>
        <p className="mt-4 max-w-2xl text-base text-sand/90 md:text-lg">{heroSubtitle}</p>
      </header>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {bullets.map((bullet) => (
          <article key={bullet} className="rounded-2xl border border-ink/10 bg-white/80 p-5 backdrop-blur">
            <h2 className="text-lg font-semibold text-ink">{bullet}</h2>
          </article>
        ))}
      </section>

      <section className="mt-8 rounded-3xl bg-coral p-6 text-white md:p-8">
        <h3 className="text-2xl font-bold">Early launch principle</h3>
        <p className="mt-3 max-w-3xl text-sm md:text-base">
          Keep fixed costs low until ride liquidity proves demand. Prioritize product quality, security, and clear user communication before expensive infrastructure expansion.
        </p>
      </section>
    </main>
  );
}
