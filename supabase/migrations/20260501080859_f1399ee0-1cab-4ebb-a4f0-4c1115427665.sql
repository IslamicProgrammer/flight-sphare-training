-- Custom roles library
CREATE TABLE IF NOT EXISTS public.custom_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  base_role public.app_role NOT NULL DEFAULT 'cadet',
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.custom_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated view custom_roles" ON public.custom_roles;
CREATE POLICY "Authenticated view custom_roles" ON public.custom_roles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins insert custom_roles" ON public.custom_roles;
CREATE POLICY "Admins insert custom_roles" ON public.custom_roles
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins update custom_roles" ON public.custom_roles;
CREATE POLICY "Admins update custom_roles" ON public.custom_roles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins delete custom_roles" ON public.custom_roles;
CREATE POLICY "Admins delete custom_roles" ON public.custom_roles
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS custom_roles_updated_at ON public.custom_roles;
CREATE TRIGGER custom_roles_updated_at
  BEFORE UPDATE ON public.custom_roles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Reference from profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS custom_role_id uuid REFERENCES public.custom_roles(id) ON DELETE SET NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS custom_role_name text;