import { useEffect } from 'react';

import { captureWebEvent, useCarVariantFeatureFlag } from './lib/posthog';
import WaitlistPage from './pages/waitlist/WaitlistPage';

export default function App(): JSX.Element {
  const heroVariant = useCarVariantFeatureFlag('marketingHeroExperiment');

  const heroSubtitle =
    heroVariant === 'value-focused'
      ? 'Ahorra en viajes de larga distancia con costos compartidos transparentes.'
      : heroVariant === 'trust-focused'
        ? 'Movilidad con confianza: verificación, perfiles públicos y reputación visible.'
        : 'Carpooling de larga distancia para Argentina, diseñado para crecer con costos bajos y foco en seguridad.';

  useEffect(() => {
    captureWebEvent('marketing hero viewed', {
      variant: heroVariant,
    });
  }, [heroVariant]);

  return (
    <main className="min-h-screen bg-sand text-ink">
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <p className="text-sm font-bold uppercase tracking-[0.2em]">Car</p>
          <div className="flex items-center gap-4 text-sm font-semibold">
            <a href="#waitlist" className="text-ink hover:text-coral">
              Waitlist
            </a>
            <a href="#about" className="text-ink hover:text-coral">
              About
            </a>
            <a href="#contacto" className="text-ink hover:text-coral">
              Contacto
            </a>
          </div>
        </nav>
      </header>

      <section id="waitlist" className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">
        <div className="mb-6 rounded-3xl bg-ink px-6 py-8 text-sand md:px-10">
          <p className="text-sm uppercase tracking-[0.2em] text-mint">09 · Waitlist Landing</p>
          <h1 className="mt-3 text-4xl font-bold md:text-6xl">Viaja más lejos, en comunidad.</h1>
          <p className="mt-4 max-w-2xl text-base text-sand/90 md:text-lg">{heroSubtitle}</p>
        </div>
        <WaitlistPage />
      </section>

      <section id="about" className="mx-auto w-full max-w-6xl px-6 py-12">
        <h2 className="text-3xl font-bold">About</h2>
        <p className="mt-4 max-w-3xl text-base leading-7 text-ink/80">
          Car es una plataforma de carpooling de larga distancia para Argentina. Priorizamos
          verificación, trazabilidad y costos operativos bajos para escalar sin sacrificar
          confianza.
        </p>
      </section>

      <section
        id="contacto"
        className="mx-auto mb-12 w-full max-w-6xl rounded-3xl bg-coral px-6 py-10 text-white"
      >
        <h2 className="text-3xl font-bold">Contacto</h2>
        <p className="mt-3 text-sm md:text-base">
          ¿Querés sumar tu ciudad, colaborar o pilotear la plataforma?
        </p>
        <p className="mt-3 text-sm md:text-base">Escribinos a hola@car.app</p>
      </section>
    </main>
  );
}
