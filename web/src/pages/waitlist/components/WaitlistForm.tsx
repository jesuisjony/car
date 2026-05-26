import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { captureWebEvent } from '../../../lib/posthog';
import { submitLead } from '../api';
import { toWaitlistPayload, waitlistFormSchema, type WaitlistFormValues } from '../schema';
import { CityAutocompleteField } from './CityAutocompleteField';
import { formErrorClass, srOnlyLabelClass } from './formStyles';

type WaitlistFormProps = {
  onSuccess: () => void;
};

export function WaitlistForm({ onSuccess }: WaitlistFormProps): JSX.Element {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCitySelected, setIsCitySelected] = useState(false);

  const form = useForm<WaitlistFormValues>({
    resolver: zodResolver(waitlistFormSchema),
    mode: 'onChange',
    defaultValues: {
      email: '',
      city: '',
      companyWebsite: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);

    // Best-effort analytics (never throw and break the submit flow)
    try {
      captureWebEvent('waitlist form submitted', {
        form: 'hero_waitlist',
        has_city: Boolean(values.city.trim()),
      });
    } catch {
      // noop
    }

    if (!isCitySelected) {
      try {
        captureWebEvent('waitlist form rejected', {
          form: 'hero_waitlist',
          reason: 'city_not_selected',
        });
      } catch {
        // noop
      }
      form.setError('city', {
        type: 'manual',
        message: 'Select a city from the list',
      });
      return;
    }

    try {
      await submitLead(toWaitlistPayload(values));
    } catch (error) {
      captureWebEvent('waitlist form failed', {
        form: 'hero_waitlist',
      });
      setSubmitError(error instanceof Error ? error.message : 'No pudimos guardar tus datos.');
      return;
    }

    captureWebEvent('waitlist form succeeded', {
      form: 'hero_waitlist',
    });
    form.reset();
    setIsCitySelected(false);
    onSuccess();
  });
  const isJoinDisabled = form.formState.isSubmitting || !form.formState.isValid || !isCitySelected;

  return (
    <form className="w-full" onSubmit={onSubmit} noValidate autoComplete="off">
      <fieldset disabled={form.formState.isSubmitting}>
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
          {...form.register('companyWebsite')}
        />

        <div className="flex flex-col gap-2">
          <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2.5 rounded-[22px] border border-[#E5E3D9] bg-white p-2.5">
            <div className="min-w-0">
              <label htmlFor="waitlist-email" className={srOnlyLabelClass}>
                Email
              </label>
              <Controller
                control={form.control}
                name="email"
                render={({ field }) => (
                  <input
                    id="waitlist-email"
                    name="car-waitlist-email-entry"
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    data-1p-ignore="true"
                    data-lpignore="true"
                    data-form-type="other"
                    placeholder="tu@email.com"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    className="h-[54px] w-full rounded-2xl bg-[#FAF9F5] px-[18px] text-[15px] font-semibold text-[#1C1C1C] placeholder:text-[#8A8A8A] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
                  />
                )}
              />
            </div>

            <div className="min-w-0">
              <Controller
                control={form.control}
                name="city"
                render={({ field }) => (
                  <CityAutocompleteField
                    id="waitlist-city"
                    label="Ciudad"
                    placeholder="Ciudad"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    onSelectionChange={setIsCitySelected}
                    inputClassName="h-[54px] w-full rounded-2xl bg-[#FAF9F5] px-[18px] pr-11 text-[15px] font-bold text-[#1C1C1C] placeholder:text-[#8A8A8A] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
                  />
                )}
              />
            </div>

            <button
              type="submit"
              disabled={isJoinDisabled}
              className="h-[54px] w-full rounded-2xl bg-[#111111] px-10 text-[15px] font-extrabold leading-5 text-white transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:bg-[#d1d5db] disabled:text-[#6b7280]"
            >
              {form.formState.isSubmitting ? '...' : 'Unirme'}
            </button>
          </div>

          {form.formState.errors.email ? (
            <p className={formErrorClass}>{form.formState.errors.email.message}</p>
          ) : null}
          {form.formState.errors.city ? (
            <p className={formErrorClass}>{form.formState.errors.city.message}</p>
          ) : null}
          {submitError ? <p className={formErrorClass}>{submitError}</p> : null}
        </div>
      </fieldset>
    </form>
  );
}
