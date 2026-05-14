import { waitlistContent } from '../content';
import { ContactForm } from './ContactForm';
import { WaitlistSuccess } from './WaitlistSuccess';

type ContactSectionProps = {
  isSubmitted: boolean;
  onSuccess: () => void;
  onReset: () => void;
};

export function ContactSection({
  isSubmitted,
  onSuccess,
  onReset,
}: ContactSectionProps): JSX.Element {
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col px-5 pb-24 pt-28 md:pt-36">
      <div className="grid gap-10 lg:grid-cols-[510px_1fr] lg:gap-[70px]">
        <div className="pt-6 text-left">
          <p className="text-[13px] font-extrabold uppercase leading-5 tracking-[0.34em] text-[#111]">
            {waitlistContent.contact.eyebrow}
          </p>
          <h2 className="mt-[22px] max-w-[510px] text-[46px] font-extrabold leading-[1.06] text-[#050505] sm:text-[64px] sm:leading-[70px]">
            {waitlistContent.contact.title}
          </h2>
          <p className="mt-6 max-w-[455px] text-[19px] font-medium leading-[30px] text-[#4b5563]">
            {waitlistContent.contact.description}
          </p>
        </div>

        <div className="rounded-[28px] border border-[#e4e7e5] bg-[#f8faf9] p-5 shadow-[0_26px_70px_rgba(5,5,5,0.08)] sm:p-7">
          {isSubmitted ? (
            <WaitlistSuccess onReset={onReset} />
          ) : (
            <ContactForm onSuccess={onSuccess} />
          )}
          <p className="mt-5 text-[13px] font-medium leading-5 text-[#6b7280]">
            {waitlistContent.contact.legalCopy}
          </p>
        </div>
      </div>
    </div>
  );
}
