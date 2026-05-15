type WaitlistSuccessProps = {
  onReset: () => void;
};

export function WaitlistSuccess({ onReset }: WaitlistSuccessProps): JSX.Element {
  return (
    <section
      className="flex w-full items-start gap-4 rounded-[24px] border border-[#d7ebe5] bg-[#f1f8f6] px-5 py-5"
      aria-live="polite"
    >
      <div className="flex size-9 flex-shrink-0 items-center justify-center rounded-full bg-[#050505]">
        <span className="text-[18px] font-extrabold leading-5 text-white">✓</span>
      </div>
      <div className="min-w-0 text-left">
        <h2 className="text-[17px] font-extrabold leading-6 text-[#050505]">
          Ya estas en la lista.
        </h2>
        <p className="mt-1 text-[14px] font-medium leading-5 text-[#4b5563]">
          Te vamos a escribir cuando tengamos novedades para tu ciudad.
        </p>
        <button
          type="button"
          onClick={onReset}
          className="mt-3 text-sm font-bold leading-[18px] text-[#050505] underline underline-offset-4"
        >
          Enviar otra respuesta
        </button>
      </div>
    </section>
  );
}
