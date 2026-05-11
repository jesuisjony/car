import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { OptionList, StepScreen } from '@car/ui';

import { useRequestFormStore } from '../../src/store/requestForm';

function getNextSaturday(): string {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
}

function getNextSunday(): string {
  const d = new Date();
  d.setDate(d.getDate() + ((0 - d.getDay() + 7) % 7 || 7));
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
}

type DateOptionId = 'next-sat' | 'next-sun' | 'flexible';

export default function RequestCalendarScreen(): JSX.Element {
  const router = useRouter();
  const { date, setDate } = useRequestFormStore();
  const [selectedDate, setSelectedDate] = useState<DateOptionId>(
    (date as DateOptionId) ?? 'next-sat',
  );

  const satLabel = getNextSaturday();
  const sunLabel = getNextSunday();

  const dateOptions = useMemo(
    () => [
      {
        id: 'next-sat' as const,
        label: `${satLabel} · 08:30`,
        description: 'Más resultados disponibles',
      },
      {
        id: 'next-sun' as const,
        label: `${sunLabel} · 09:00`,
        description: 'Opciones con menor tarifa',
      },
      {
        id: 'flexible' as const,
        label: 'Soy flexible con la fecha',
        description: 'Mostrame resultados cercanos',
      },
    ],
    [satLabel, sunLabel],
  );

  return (
    <StepScreen
      eyebrow="04b · Solicitar · Calendario"
      title="¿Cuándo querés viajar?"
      description="Seleccioná una fecha para filtrar resultados disponibles."
      onPrimaryPress={() => {
        setDate(selectedDate);
        router.push('/request/origin');
      }}
      onSecondaryPress={() => {
        router.push('/request');
      }}
    >
      <OptionList options={dateOptions} selectedId={selectedDate} onSelect={setSelectedDate} />
    </StepScreen>
  );
}
