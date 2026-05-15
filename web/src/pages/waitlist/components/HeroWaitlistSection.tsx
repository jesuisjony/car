import { waitlistContent } from '../content';
import { AppPreview } from './AppPreview';
import { WaitlistForm } from './WaitlistForm';
import { WaitlistSuccess } from './WaitlistSuccess';

type HeroWaitlistSectionProps = {
  isSubmitted: boolean;
  onSuccess: () => void;
  onReset: () => void;
};

export function HeroWaitlistSection({
  isSubmitted,
  onSuccess,
  onReset,
}: HeroWaitlistSectionProps): JSX.Element {
  return (
    <div className="flex w-full flex-col items-center">
      <div className="flex w-full max-w-[1180px] flex-col items-center px-5 pb-12 pt-36 text-center md:pb-[52px] md:pt-[148px]">
        <p className="text-[13px] font-extrabold uppercase leading-5 tracking-[0.34em] text-[#111]">
          {waitlistContent.hero.eyebrow}
        </p>
        <h1 className="mt-[22px] max-w-[820px] text-[46px] font-extrabold leading-[1.04] tracking-[-0.01em] text-[#050505] sm:text-[64px] sm:leading-[70px]">
          {waitlistContent.hero.title}
        </h1>
        <p className="mt-[22px] max-w-[650px] text-[18px] font-medium leading-[30px] text-[#4b5563]">
          {waitlistContent.hero.description}
        </p>
        <div className="mt-[34px] w-full max-w-[760px]">
          {isSubmitted ? (
            <WaitlistSuccess onReset={onReset} />
          ) : (
            <WaitlistForm onSuccess={onSuccess} />
          )}
        </div>
      </div>

      <div className="relative flex h-[650px] w-full justify-center overflow-hidden bg-[linear-gradient(180deg,#fff_0%,#d9ebe8_60%,#fff_100%)] px-5">
        <div className="absolute left-5 top-6 z-10 flex min-h-[54px] max-w-[calc(100vw-40px)] items-center gap-3 rounded-full bg-white px-[22px] text-left text-[14px] font-extrabold leading-5 text-[#050505] shadow-[0_18px_50px_rgba(5,5,5,0.10)] sm:left-[14%]">
          <span className="size-3 flex-shrink-0 rounded-full bg-[#f5c84b]" />
          <span>{waitlistContent.hero.cityChip}</span>
        </div>

        <div className="absolute top-24 z-0">
          <AppPreview />
        </div>

        <div className="pointer-events-none absolute bottom-0 h-[130px] w-full bg-[linear-gradient(180deg,rgba(255,255,255,0),#fff_64%)]" />
      </div>
    </div>
  );
}
