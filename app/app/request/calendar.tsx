import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { OptionList, StepScreen } from '@car/ui';

import { useRequestFormStore } from '../../src/store/requestForm';

type DateOptionId = 'sat-17' | 'sun-18' | 'flexible';

export default function RequestCalendarScreen(): JSX.Element {
  const router = useRouter();
  const { date, setDate } = useRequestFormStore();
  const [selectedDate, setSelectedDate] = useState<DateOptionId>(
    (date as DateOptionId) ?? 'sat-17',
  );

  const dateOptions = useMemo(
    () => [
      {
        id: 'sat-17' as const,
        label: 'Sábado 17 de mayo · 08:30',
        description: 'Más resultados disponibles',
      },
      {
        id: 'sun-18' as const,
        label: 'Domingo 18 de mayo · 09:00',
        description: 'Opciones con menor tarifa',
      },
      {
        id: 'flexible' as const,
        label: 'Soy flexible con la fecha',
        description: 'Mostrame resultados cercanos',
      },
    ],
    [],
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
