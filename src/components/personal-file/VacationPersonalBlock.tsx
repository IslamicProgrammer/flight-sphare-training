import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';

interface Props { pilotName: string }

export const VacationPersonalBlock: React.FC<Props> = ({ pilotName }) => {
  const [vacationSettings, setVacationSettings] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('emarket_settings').select('*').limit(1).maybeSingle();
      setVacationSettings(data);
    })();
  }, [pilotName]);

  return (
    <Card className="p-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-4 rounded-lg bg-sky-50">
          <p className="text-xs text-sky-700 uppercase">Всего дней</p>
          <p className="text-3xl font-bold text-sky-900 mt-1">{vacationSettings?.vacation_total_days ?? 42}</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-emerald-50">
          <p className="text-xs text-emerald-700 uppercase">Основная часть</p>
          <p className="text-3xl font-bold text-emerald-900 mt-1">{vacationSettings?.main_part_days ?? 22}</p>
        </div>
        <div className="text-center p-4 rounded-lg bg-amber-50">
          <p className="text-xs text-amber-700 uppercase">Доп. часть</p>
          <p className="text-3xl font-bold text-amber-900 mt-1">{vacationSettings?.additional_part_days ?? 20}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-4 text-center">
        Индивидуальный график отпусков формируется в Модуле V (E-Market)
      </p>
    </Card>
  );
};
