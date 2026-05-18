import { waitlistContent } from '../content';

export function FaqSection(): JSX.Element {
  return (
    <section className="mx-auto flex w-full max-w-[1180px] flex-col items-center px-5 pb-[92px]">
      <div className="flex w-full max-w-[760px] flex-col items-center pt-[72px] pb-[18px]">
        <p className="sr-only">{waitlistContent.faq.eyebrow}</p>
        <h2 className="max-w-[760px] text-center text-[38px] font-extrabold leading-[46px] text-[#1C1C1C] sm:text-5xl sm:leading-[56px]">
          {waitlistContent.faq.title}
        </h2>
        <p className="mt-3.5 max-w-[560px] text-center text-lg font-medium leading-7 text-[#555555]">
          {waitlistContent.faq.description}
        </p>
      </div>

      <div className="flex w-full max-w-[760px] flex-col gap-3">
        {waitlistContent.faq.items.map((item) => (
          <article
            key={item.title}
            className="flex flex-col gap-2.5 rounded-[18px] border border-[#E5E3D9] bg-white px-6 py-[22px]"
          >
            <h3 className="text-xl font-extrabold leading-[27px] text-[#1C1C1C]">{item.title}</h3>
            <p className="text-base font-medium leading-[25px] text-[#555555]">
              {item.description}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
