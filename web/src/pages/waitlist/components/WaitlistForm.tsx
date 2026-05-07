import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  toWaitlistPayload,
  waitlistFormSchema,
  type WaitlistFormValues
} from '../schema';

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
      phone: ''
    }
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);

    const response = await fetch('/api/waitlist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(toWaitlistPayload(values))
    });

    if (!response.ok) {
      setSubmitError('Could not submit the form. Please try again.');
      return;
    }

    form.reset();
    onSuccess();
  });

  return (
    <form className="w-full" onSubmit={onSubmit} noValidate>
      {/* Final design from Figma will be applied here */}
      <fieldset className="space-y-4" disabled={form.formState.isSubmitting}>
        <div>
          <label htmlFor="waitlist-name">Name</label>
          <input
            id="waitlist-name"
            type="text"
            autoComplete="name"
            {...form.register('name')}
          />
          {form.formState.errors.name ? <p>{form.formState.errors.name.message}</p> : null}
        </div>

        <div>
          <label htmlFor="waitlist-email">Email</label>
          <input
            id="waitlist-email"
            type="email"
            autoComplete="email"
            {...form.register('email')}
          />
          {form.formState.errors.email ? <p>{form.formState.errors.email.message}</p> : null}
        </div>

        <div>
          <label htmlFor="waitlist-location">Province / City (optional)</label>
          <input
            id="waitlist-location"
            type="text"
            autoComplete="address-level2"
            {...form.register('location')}
          />
          {form.formState.errors.location ? <p>{form.formState.errors.location.message}</p> : null}
        </div>

        <div>
          <label htmlFor="waitlist-phone">Phone (optional)</label>
          <input
            id="waitlist-phone"
            type="tel"
            autoComplete="tel"
            {...form.register('phone')}
          />
          {form.formState.errors.phone ? <p>{form.formState.errors.phone.message}</p> : null}
        </div>

        {submitError ? <p>{submitError}</p> : null}

        <button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Submitting...' : 'Join waitlist'}
        </button>
      </fieldset>
    </form>
  );
}
