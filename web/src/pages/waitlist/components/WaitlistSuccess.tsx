type WaitlistSuccessProps = {
  onReset: () => void;
};

export function WaitlistSuccess({ onReset }: WaitlistSuccessProps): JSX.Element {
  return (
    <section className="w-full" aria-live="polite">
      {/* Final design from Figma will be applied here */}
      <h1>Thanks for joining the waitlist</h1>
      <p>Your request was submitted successfully.</p>

      <div className="pt-4">
        <button type="button" onClick={onReset}>
          Submit another response
        </button>
      </div>
    </section>
  );
}
