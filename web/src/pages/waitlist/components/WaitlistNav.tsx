import { WAITLIST_SECTION_IDS, WAITLIST_SECTION_LABELS, type WaitlistSectionId } from '../config';

type WaitlistNavProps = {
  activeSection: WaitlistSectionId;
  onSectionSelect: (sectionId: WaitlistSectionId) => void;
};

function getLinkClass(isActive: boolean): string {
  return [
    'text-sm font-bold leading-5 transition-colors',
    isActive ? 'text-[#1C1C1C]' : 'text-[#555555] hover:text-[#1C1C1C]',
  ].join(' ');
}

export function WaitlistNav({ activeSection, onSectionSelect }: WaitlistNavProps): JSX.Element {
  return (
    <nav
      aria-label="Secciones de la landing"
      className="fixed left-0 top-0 z-40 flex w-full justify-center bg-[#F8F6F0]/90 px-5 py-5 backdrop-blur-xl"
    >
      <div className="flex w-full max-w-[1180px] items-center justify-between">
        <a
          href="#inicio"
          className="flex items-center gap-3.5"
          onClick={() => onSectionSelect('inicio')}
          aria-label="Car inicio"
        >
          <span className="flex size-[42px] items-center justify-center rounded-[21px] bg-[#111111] text-lg font-extrabold leading-none text-white">
            C
          </span>
          <span className="text-lg font-extrabold leading-6 text-[#1C1C1C]">Car</span>
        </a>

        <div className="hidden items-center gap-7 sm:flex">
          {WAITLIST_SECTION_IDS.map((sectionId) => (
            <a
              key={sectionId}
              href={`#${sectionId}`}
              className={getLinkClass(activeSection === sectionId)}
              aria-current={activeSection === sectionId ? 'page' : undefined}
              onClick={() => onSectionSelect(sectionId)}
            >
              {WAITLIST_SECTION_LABELS[sectionId]}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
