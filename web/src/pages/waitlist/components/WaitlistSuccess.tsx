type WaitlistSuccessProps = {
  onReset: () => void;
};

export function WaitlistSuccess({ onReset }: WaitlistSuccessProps): JSX.Element {
  return (
    <section
      className="flex w-full items-start gap-4 rounded-[22px] border border-[#E5E3D9] bg-white px-6 py-5"
      aria-live="polite"
    >
      <div className="flex size-9 flex-shrink-0 items-center justify-center rounded-full bg-[#111111]">
        <span className="text-[18px] font-extrabold leading-5 text-white">✓</span>
      </div>
      <div className="min-w-0 text-left">
        <h2 className="text-[17px] font-extrabold leading-6 text-[#1C1C1C]">
          Ya estás en la lista.
        </h2>
        <p className="mt-1 text-[14px] font-medium leading-5 text-[#555555]">
          Te vamos a escribir cuando tengamos novedades para tu ciudad.
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-3 text-sm font-bold leading-[18px] text-[#1C1C1C] underline underline-offset-4"
        >
          Enviar otra respuesta
        </button>
      </div>
    </section>
  );
}
