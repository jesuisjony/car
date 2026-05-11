import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { toWaitlistPayload, waitlistFormSchema, type WaitlistFormValues } from '../schema';

type WaitlistFormProps = {
  onSuccess: () => void;
};

export function WaitlistForm({ onSuccess }: WaitlistFormProps): JSX.Element {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<WaitlistFormValues>({
    resolver: zodResolver(waitlistFormSchema),
    defaultValues: {
      name: '',
      email: '',
      location: '',
      phone: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);

    const response = await fetch('/api/waitlist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(toWaitlistPayload(values)),
    });

    if (!response.ok) {
      setSubmitError('Could not submit the form. Please try again.');
      return;
    }

    form.reset();
    onSuccess();
  });

  const inputClass =
    'h-12 w-full rounded-xl border border-ink/15 bg-white px-4 text-sm text-ink placeholder:text-ink/40 focus:border-mint focus:outline-none focus:ring-1 focus:ring-mint transition-colors';
  const labelClass = 'mb-1.5 block text-sm font-semibold text-ink/80';
  const errorClass = 'mt-1 text-xs font-medium text-coral';

  return (
    <form className="w-full" onSubmit={onSubmit} noValidate>
      <fieldset className="space-y-4" disabled={form.formState.isSubmitting}>
        <div>
          <label htmlFor="waitlist-name" className={labelClass}>
            Nombre completo
          </label>
          <input
            id="waitlist-name"
            type="text"
            autoComplete="name"
            placeholder="Tu nombre"
            className={inputClass}
            {...form.register('name')}
          />
          {form.formState.errors.name ? (
            <p className={errorClass}>{form.formState.errors.name.message}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="waitlist-email" className={labelClass}>
            Email
          </label>
          <input
            id="waitlist-email"
            type="email"
            autoComplete="email"
            placeholder="tu@email.com"
            className={inputClass}
            {...form.register('email')}
          />
          {form.formState.errors.email ? (
            <p className={errorClass}>{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="waitlist-location" className={labelClass}>
            Provincia / Ciudad <span className="font-normal text-ink/40">(opcional)</span>
          </label>
          <input
            id="waitlist-location"
            type="text"
            autoComplete="address-level2"
            placeholder="Buenos Aires"
            className={inputClass}
            {...form.register('location')}
          />
          {form.formState.errors.location ? (
            <p className={errorClass}>{form.formState.errors.location.message}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="waitlist-phone" className={labelClass}>
            Teléfono <span className="font-normal text-ink/40">(opcional)</span>
          </label>
          <input
            id="waitlist-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+54 11 1234 5678"
            className={inputClass}
            {...form.register('phone')}
          />
          {form.formState.errors.phone ? (
            <p className={errorClass}>{form.formState.errors.phone.message}</p>
          ) : null}
        </div>

        {submitError ? <p className={errorClass}>{submitError}</p> : null}

        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-14 w-full rounded-2xl bg-mint text-sm font-bold text-white transition-colors hover:bg-mint/90 disabled:opacity-60"
        >
          {form.formState.isSubmitting ? 'Enviando...' : 'Unirme a la lista de espera'}
        </button>
      </fieldset>
    </form>
  );
}
