type WaitlistSuccessProps = {
  onReset: () => void;
};

export function WaitlistSuccess({ onReset }: WaitlistSuccessProps): JSX.Element {
  return (
    <section className="w-full text-center" aria-live="polite">
      <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-mint/10 mx-auto">
        <span className="text-3xl font-black text-mint">✓</span>
      </div>

      <h1 className="text-2xl font-bold text-ink">¡Gracias por sumarte!</h1>
      <p className="mt-2 text-sm text-ink/70">
        Tu solicitud fue enviada correctamente. Te contactaremos cuando estemos disponibles en tu
        zona.
      </p>

      <div className="pt-6">
        <button
          type="button"
          onClick={onReset}
          className="text-sm font-semibold text-mint underline underline-offset-4 hover:text-mint/80 transition-colors"
        >
          Enviar otra respuesta
        </button>
      </div>
    </section>
  );
}
