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
      <div className="flex w-full max-w-[1180px] flex-col items-center px-5 pb-[26px] pt-[148px] text-center">
        <div className="flex items-center justify-center rounded-full border border-[#DDEB6F] bg-[#ECF39E] px-3.5 py-2">
          <span className="text-xs font-extrabold leading-4 text-[#55610E]">
            {waitlistContent.hero.eyebrow}
          </span>
        </div>
        <h1 className="mt-6 max-w-[980px] text-[46px] font-extrabold leading-[1.04] tracking-[-0.01em] text-[#1C1C1C] sm:text-[64px] lg:text-[76px]">
          {waitlistContent.hero.title}
        </h1>
        <p className="mt-6 max-w-[680px] text-[18px] font-medium leading-[31px] text-[#555555] sm:text-xl">
          {waitlistContent.hero.description}
        </p>
        <div className="mt-6 w-full max-w-[560px]">
          {isSubmitted ? (
            <WaitlistSuccess onReset={onReset} />
          ) : (
            <WaitlistForm onSuccess={onSuccess} />
          )}
        </div>
      </div>

      <div className="relative flex w-full flex-col items-center px-5 pt-[54px] pb-[92px]">
        <div className="flex items-center justify-center rounded-full border border-[#E5E3D9] bg-white px-3.5 py-2">
          <span className="text-[13px] font-extrabold leading-[18px] text-[#555555]">
            {waitlistContent.hero.cityChip}
          </span>
        </div>

        <div className="mt-6">
          <AppPreview />
        </div>
      </div>
    </div>
  );
}
