import { WAITLIST_SECTION_IDS, WAITLIST_SECTION_LABELS, type WaitlistSectionId } from '../config';

type WaitlistNavProps = {
  activeSection: WaitlistSectionId;
  onSectionSelect: (sectionId: WaitlistSectionId) => void;
};

function getLinkClass(isActive: boolean): string {
  return [
    'text-[15px] leading-5 transition-colors',
    isActive
      ? 'font-extrabold text-[#050505]'
      : 'font-semibold text-[#050505]/74 hover:text-[#050505]',
  ].join(' ');
}

export function WaitlistNav({ activeSection, onSectionSelect }: WaitlistNavProps): JSX.Element {
  return (
    <nav
      aria-label="Secciones de la landing"
      className="fixed left-0 top-0 z-40 flex w-full justify-center bg-white/82 px-5 py-4 backdrop-blur-xl"
    >
      <div className="flex w-full max-w-[1180px] items-center justify-between">
        <a
          href="#inicio"
          className="flex items-center gap-3"
          onClick={() => onSectionSelect('inicio')}
          aria-label="Car inicio"
        >
          <span className="flex size-[38px] items-center justify-center rounded-[10px] bg-[#050505] text-[18px] font-extrabold leading-none text-white">
            C
          </span>
          <span className="text-[18px] font-extrabold leading-6 tracking-[0.04em] text-[#050505]">
            CAR
          </span>
        </a>

        <div className="flex items-center gap-7 sm:gap-[34px]">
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
