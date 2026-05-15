import { useState } from 'react';

import { ContactSection } from './components/ContactSection';
import { FaqSection } from './components/FaqSection';
import { HeroWaitlistSection } from './components/HeroWaitlistSection';
import { WaitlistNav } from './components/WaitlistNav';
import { useActiveSection } from './useActiveSection';

export default function WaitlistPage(): JSX.Element {
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const { activeSection, setActiveSection } = useActiveSection();

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-white font-jakarta text-[#050505]">
      <WaitlistNav activeSection={activeSection} onSectionSelect={setActiveSection} />

      <section id="inicio">
        <HeroWaitlistSection
          isSubmitted={waitlistSubmitted}
          onSuccess={() => setWaitlistSubmitted(true)}
          onReset={() => setWaitlistSubmitted(false)}
        />
        <FaqSection />
      </section>

      <section id="contacto" className="border-t border-[#edf0ee]">
        <ContactSection
          isSubmitted={contactSubmitted}
          onSuccess={() => setContactSubmitted(true)}
          onReset={() => setContactSubmitted(false)}
        />
      </section>
    </main>
  );
}
