import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { captureWebEvent } from '../../../lib/posthog';
import { submitLead } from '../api';
import { contactFormSchema, toContactPayload, type ContactFormValues } from '../schema';
import { CityAutocompleteField } from './CityAutocompleteField';
import { formErrorClass, formFieldsetClass, formInputClass } from './formStyles';

type ContactFormProps = {
  onSuccess: () => void;
};

export function ContactForm({ onSuccess }: ContactFormProps): JSX.Element {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      city: '',
      message: '',
      companyWebsite: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);

    // Best-effort analytics (never throw and break the submit flow)
    try {
      captureWebEvent('waitlist form submitted', {
        form: 'contact',
        has_phone: Boolean(values.phone?.trim()),
        has_message: Boolean(values.message?.trim()),
      });
    } catch {
      // noop
    }

    try {
      await submitLead(toContactPayload(values));
    } catch (error) {
      try {
        captureWebEvent('waitlist form failed', {
          form: 'contact',
        });
      } catch {
        // noop
      }
      setSubmitError(error instanceof Error ? error.message : 'No pudimos guardar tus datos.');
      return;
    }

    captureWebEvent('waitlist form succeeded', {
      form: 'contact',
    });
    form.reset();
    onSuccess();
  });

  return (
    <form className="w-full" onSubmit={onSubmit} noValidate autoComplete="off">
      <fieldset className={formFieldsetClass} disabled={form.formState.isSubmitting}>
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
          {...form.register('companyWebsite')}
        />

        <div>
          <div>
            <label htmlFor="contact-name" className="sr-only">
              Nombre
            </label>
            <input
              id="contact-name"
              type="text"
              autoComplete="name"
              placeholder="Nombre"
              className={formInputClass}
              {...form.register('name')}
            />
            {form.formState.errors.name ? (
              <p className={formErrorClass}>{form.formState.errors.name.message}</p>
            ) : null}
          </div>
        </div>

        <div>
          <Controller
            control={form.control}
            name="city"
            render={({ field, fieldState }) => (
              <CityAutocompleteField
                id="contact-city"
                label="Ciudad"
                placeholder="Ciudad"
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
        </div>

        <div>
          <label htmlFor="contact-email" className="sr-only">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder="Email"
            className={formInputClass}
            {...form.register('email')}
          />
          {form.formState.errors.email ? (
            <p className={formErrorClass}>{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-message" className="sr-only">
            Mensaje
          </label>
          <textarea
            id="contact-message"
            placeholder="Contanos como queres participar"
            className="min-h-[160px] w-full resize-none rounded-[24px] border border-transparent bg-[#FAF9F5] px-5 py-5 text-[15px] font-medium leading-6 text-[#1C1C1C] placeholder:text-[#8A8A8A] transition-colors focus:border-[#111111]/18 focus:outline-none focus:ring-2 focus:ring-[#111111]/8"
            {...form.register('message')}
          />
          {form.formState.errors.message ? (
            <p className={formErrorClass}>{form.formState.errors.message.message}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-phone" className="sr-only">
            Telefono opcional
          </label>
          <input
            id="contact-phone"
            type="tel"
            autoComplete="tel"
            placeholder="Telefono opcional"
            className={formInputClass}
            {...form.register('phone')}
          />
          {form.formState.errors.phone ? (
            <p className={formErrorClass}>{form.formState.errors.phone.message}</p>
          ) : null}
        </div>

        {submitError ? <p className={formErrorClass}>{submitError}</p> : null}

        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="h-14 w-full rounded-[28px] bg-[#111111] text-[15px] font-extrabold leading-5 text-white transition-colors hover:bg-[#333333] disabled:opacity-60 sm:ml-auto sm:w-[180px]"
        >
          {form.formState.isSubmitting ? 'Enviando...' : 'Enviar'}
        </button>
      </fieldset>
    </form>
  );
}
