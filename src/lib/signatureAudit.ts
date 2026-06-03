import { supabase } from '@/integrations/supabase/client';

// Canonical JSON stringify (stable key order) for deterministic hashing.
const stableStringify = (v: any): string => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  const keys = Object.keys(v).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(v[k])).join(',') + '}';
};

export const sha256Hex = async (input: string): Promise<string> => {
  const enc = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};

export const hashPayload = (payload: any) => sha256Hex(stableStringify(payload));

let cachedIp: string | null | undefined;
export const getClientIp = async (): Promise<string | null> => {
  if (cachedIp !== undefined) return cachedIp;
  try {
    const r = await fetch('https://api.ipify.org?format=json', { cache: 'no-store' });
    const j = await r.json();
    cachedIp = j?.ip || null;
  } catch {
    cachedIp = null;
  }
  return cachedIp;
};

export interface AuditEvent {
  request_id: string;
  event_type: 'created' | 'viewed' | 'opened' | 'signed' | 'declined' | 'locked';
  actor_name?: string | null;
  actor_role?: 'instructor' | 'pilot' | 'system' | null;
  actor_email?: string | null;
  document_hash?: string | null;
  meta?: Record<string, any>;
}

export const logSignatureEvent = async (ev: AuditEvent) => {
  const ip = await getClientIp();
  await (supabase as any).from('signature_audit_log').insert({
    request_id: ev.request_id,
    event_type: ev.event_type,
    actor_name: ev.actor_name ?? null,
    actor_role: ev.actor_role ?? null,
    actor_email: ev.actor_email ?? null,
    ip_address: ip,
    user_agent: navigator.userAgent,
    document_hash: ev.document_hash ?? null,
    meta: ev.meta ?? {},
  });
};
