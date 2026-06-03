-- Audit trail for signature requests (DocuSign-like)
CREATE TABLE IF NOT EXISTS public.signature_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL,
  event_type text NOT NULL, -- 'created' | 'viewed' | 'opened' | 'signed' | 'declined' | 'locked'
  actor_name text,
  actor_role text, -- 'instructor' | 'pilot' | 'system'
  actor_email text,
  ip_address text,
  user_agent text,
  document_hash text,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.signature_audit_log TO anon, authenticated;
GRANT ALL ON public.signature_audit_log TO service_role;

ALTER TABLE public.signature_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read audit" ON public.signature_audit_log FOR SELECT USING (true);
CREATE POLICY "Public insert audit" ON public.signature_audit_log FOR INSERT WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_sig_audit_request ON public.signature_audit_log(request_id, created_at DESC);

-- Extend form_signature_requests with hash & lock fields
ALTER TABLE public.form_signature_requests
  ADD COLUMN IF NOT EXISTS document_hash text,
  ADD COLUMN IF NOT EXISTS signed_payload_hash text,
  ADD COLUMN IF NOT EXISTS locked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pilot_ip text,
  ADD COLUMN IF NOT EXISTS pilot_user_agent text,
  ADD COLUMN IF NOT EXISTS first_viewed_at timestamptz;