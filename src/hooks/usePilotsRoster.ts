import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface RosterPerson {
  id: string;
  fullName: string;
  employeeNumber: string;
  position: string;
  aircraftType: string;
  source: 'airbus' | 'boeing';
  licenseNumber?: string;
}

const norm = (s?: string | null) => (s || '').toLowerCase().replace(/[\s\-–—\/]+/g, '');

const isAirbusExaminer = (pos?: string | null) => {
  const n = norm(pos);
  // ПИ, ПИЭ, ПИ 320, ПИЭ 330, etc.
  return n.startsWith('пи') || n.startsWith('пиэ');
};

const isBoeingExaminer = (pos?: string | null) => {
  const n = norm(pos);
  // Any instructor / examiner role: contains "инстр" or "тренажер"
  return n.includes('инстр') || n.includes('тренажер');
};

export function usePilotsRoster() {
  const [trainees, setTrainees] = useState<RosterPerson[]>([]);
  const [examiners, setExaminers] = useState<RosterPerson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [airbusRes, boeingRes] = await Promise.all([
        supabase
          .from('pilot_documents_airbus')
          .select('id, full_name, tab_number, position, certificate_id')
          .order('full_name'),
        supabase
          .from('pilot_documents_boeing')
          .select('id, full_name, tab_number, position, certificate_id')
          .order('full_name'),
      ]);
      if (cancelled) return;

      const airbus: RosterPerson[] = (airbusRes.data || []).map((r: any) => ({
        id: `airbus_${r.id}`,
        fullName: r.full_name || '',
        employeeNumber: r.tab_number || '',
        position: r.position || '',
        aircraftType: 'A320/A330',
        source: 'airbus',
        licenseNumber: r.certificate_id || '',
      }));
      const boeing: RosterPerson[] = (boeingRes.data || []).map((r: any) => ({
        id: `boeing_${r.id}`,
        fullName: r.full_name || '',
        employeeNumber: r.tab_number || '',
        position: r.position || '',
        aircraftType: 'B757/B767',
        source: 'boeing',
        licenseNumber: r.certificate_id || '',
      }));

      const all = [...airbus, ...boeing].sort((a, b) =>
        a.fullName.localeCompare(b.fullName, 'ru')
      );

      setTrainees(all);
      // Examiners list mirrors the full roster from Module 1 (pilot documents),
      // so all FIO search fields show every person available in the system.
      setExaminers(all);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { trainees, examiners, loading };
}
