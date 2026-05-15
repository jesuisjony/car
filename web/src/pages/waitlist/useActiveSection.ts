import { useEffect, useState } from 'react';

import { isWaitlistSectionId, WAITLIST_SECTION_IDS, type WaitlistSectionId } from './config';

const ACTIVE_SECTION_OFFSET = 140;

function resolveHashSection(): WaitlistSectionId | null {
  const hashValue = window.location.hash.replace('#', '');
  return isWaitlistSectionId(hashValue) ? hashValue : null;
}

function resolveScrollSection(): WaitlistSectionId {
  const scrollPosition = window.scrollY + ACTIVE_SECTION_OFFSET;
  let resolvedSection: WaitlistSectionId = 'inicio';

  for (const sectionId of WAITLIST_SECTION_IDS) {
    const section = document.getElementById(sectionId);

    if (section && section.offsetTop <= scrollPosition) {
      resolvedSection = sectionId;
    }
  }

  return resolvedSection;
}

export function useActiveSection(initialSection: WaitlistSectionId = 'inicio'): {
  activeSection: WaitlistSectionId;
  setActiveSection: (section: WaitlistSectionId) => void;
} {
  const [activeSection, setActiveSection] = useState<WaitlistSectionId>(initialSection);

  useEffect(() => {
    const updateActiveSection = (): void => {
      setActiveSection(resolveScrollSection());
    };

    const initialHashSection = resolveHashSection();
    setActiveSection(initialHashSection ?? resolveScrollSection());

    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection);

    const handleHashChange = (): void => {
      const hashSection = resolveHashSection();

      if (hashSection) {
        setActiveSection(hashSection);
        return;
      }

      updateActiveSection();
    };

    window.addEventListener('hashchange', handleHashChange);

    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  return {
    activeSection,
    setActiveSection,
  };
}
