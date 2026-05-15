import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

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

    if (!isCitySelected) {
      form.setError('city', {
        type: 'manual',
        message: 'Select a city from the list',
      });
      return;
    }

    try {
      await submitLead(toWaitlistPayload(values));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'No pudimos guardar tus datos.');
      return;
    }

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
          <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 rounded-[34px] border border-[#e4e7e5] bg-[#f8faf9] p-2.5 shadow-[0_18px_48px_rgba(5,5,5,0.08)]">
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
                    placeholder="Email"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                    className="h-[54px] w-full rounded-[27px] bg-white px-[18px] text-[15px] font-medium text-[#050505] placeholder:text-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#050505]/10"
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
                    inputClassName="h-[54px] w-full rounded-[27px] bg-white px-[18px] pr-11 text-[15px] font-medium text-[#050505] placeholder:text-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#050505]/10"
                  />
                )}
              />
            </div>

            <button
              type="submit"
              disabled={isJoinDisabled}
              className="h-[54px] rounded-[27px] bg-[#050505] px-10 text-[15px] font-extrabold leading-5 text-white transition-colors hover:bg-[#232323] disabled:cursor-not-allowed disabled:bg-[#d1d5db] disabled:text-[#6b7280]"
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
