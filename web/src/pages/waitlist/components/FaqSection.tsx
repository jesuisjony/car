import { waitlistContent } from '../content';

export function FaqSection(): JSX.Element {
  return (
    <section className="mx-auto flex w-full max-w-[760px] flex-col items-center px-5 pb-20 pt-[82px]">
      <p className="sr-only">{waitlistContent.faq.eyebrow}</p>
      <h2 className="text-center text-[38px] font-extrabold leading-[46px] text-[#050505] sm:text-[44px] sm:leading-[52px]">
        {waitlistContent.faq.title}
      </h2>
      <p className="mt-4 max-w-[560px] text-center text-[16px] font-medium leading-[25px] text-[#6b7280]">
        {waitlistContent.faq.description}
      </p>

      <div className="mt-9 flex w-full flex-col gap-3.5">
        {waitlistContent.faq.items.map((item) => (
          <article
            key={item.title}
            className={[
              'rounded-[22px] border border-[#ecefed] bg-[#f6f7f6] px-6 py-6 sm:px-7',
              item.expanded ? 'min-h-[150px]' : 'min-h-[84px]',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-6">
              <h3 className="text-[18px] font-extrabold leading-6 text-[#050505]">{item.title}</h3>
              <span
                className={[
                  'flex size-[34px] flex-shrink-0 items-center justify-center rounded-full text-[18px] font-bold leading-none',
                  item.expanded
                    ? 'bg-[#050505] text-white'
                    : 'border border-[#e2e5e3] bg-white text-[#050505]',
                ].join(' ')}
                aria-hidden="true"
              >
                +
              </span>
            </div>
            {item.expanded ? (
              <p className="mt-4 max-w-[610px] text-[15px] font-medium leading-6 text-[#4b5563]">
                {item.description}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
