-- Common helper function for updated_at already exists (update_updated_at_column)

-- Create three identical-structure tables
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY['pilot_documents_airbus', 'pilot_documents_boeing', 'cabin_documents'];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('
      CREATE TABLE IF NOT EXISTS public.%I (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        tab_number text,
        position text,
        full_name text NOT NULL,
        certificate_id text,
        certificate_issue_date date,
        certificate_expiry_date date,
        validation_issue_date date,
        validation_expiry_date date,
        sim_check_320_issue_date date,
        sim_check_320_expiry_date date,
        sim_check_320_number text,
        sim_check_330_issue_date date,
        sim_check_330_expiry_date date,
        sim_check_330_number text,
        sim_check_sfi_issue_date date,
        sim_check_sfi_expiry_date date,
        sim_check_sfi_number text,
        line_check_320_issue_date date,
        line_check_320_expiry_date date,
        line_check_320_number text,
        line_check_330_issue_date date,
        line_check_330_expiry_date date,
        line_check_330_number text,
        line_check_tri_330_issue_date date,
        line_check_tri_330_expiry_date date,
        line_check_tri_330_number text,
        line_check_tre_issue_date date,
        line_check_tre_expiry_date date,
        line_check_tre_number text,
        line_check_tri_320_issue_date date,
        line_check_tri_320_expiry_date date,
        line_check_tri_320_number text,
        line_check_spv_320_issue_date date,
        line_check_spv_320_expiry_date date,
        line_check_spv_320_number text,
        line_check_spv_330_issue_date date,
        line_check_spv_330_expiry_date date,
        line_check_spv_330_number text,
        vlek_uzb_issue_date date,
        vlek_uzb_expiry_date date,
        vlek_uzb_number text,
        vlek_ros_issue_date date,
        vlek_ros_expiry_date date,
        vlek_ros_number text,
        asp_land_330_issue_date date,
        asp_land_330_expiry_date date,
        asp_land_330_number text,
        asp_land_320_issue_date date,
        asp_land_320_expiry_date date,
        asp_land_320_number text,
        asp_water_issue_date date,
        asp_water_expiry_date date,
        asp_water_number text,
        pog_issue_date date,
        pog_expiry_date date,
        pog_number text,
        ab_issue_date date,
        ab_expiry_date date,
        ab_number text,
        kpk_instr_issue_date date,
        kpk_instr_expiry_date date,
        kpk_instr_number text,
        kpk_ls_330_issue_date date,
        kpk_ls_330_expiry_date date,
        kpk_ls_330_number text,
        kpk_ls_uzb_330_issue_date date,
        kpk_ls_uzb_330_expiry_date date,
        kpk_ls_uzb_330_number text,
        kpk_ls_320_issue_date date,
        kpk_ls_320_expiry_date date,
        kpk_ls_320_number text,
        kpk_ls_uzb_320_issue_date date,
        kpk_ls_uzb_320_expiry_date date,
        kpk_ls_uzb_320_number text,
        crm_issue_date date,
        crm_expiry_date date,
        crm_number text,
        english_level text,
        english_issue_date date,
        english_expiry_date date,
        subp_issue_date date,
        subp_expiry_date date,
        subp_number text,
        preflight_issue_date date,
        preflight_expiry_date date,
        preflight_number text,
        hire_date date,
        visa_issue_date date,
        visa_expiry_date date,
        visa_number text,
        keta_issue_date date,
        keta_expiry_date date,
        keta_number text,
        visa_uk_issue_date date,
        visa_uk_expiry_date date,
        visa_uk_number text,
        upload_id uuid,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )', tbl);

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);

    EXECUTE format('CREATE POLICY "Public can view %1$s" ON public.%1$I FOR SELECT USING (true)', tbl);
    EXECUTE format('CREATE POLICY "Public can insert %1$s" ON public.%1$I FOR INSERT WITH CHECK (true)', tbl);
    EXECUTE format('CREATE POLICY "Public can update %1$s" ON public.%1$I FOR UPDATE USING (true)', tbl);
    EXECUTE format('CREATE POLICY "Public can delete %1$s" ON public.%1$I FOR DELETE USING (true)', tbl);

    EXECUTE format('CREATE TRIGGER set_updated_at_%1$s BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', tbl);

    EXECUTE format('CREATE INDEX idx_%1$s_full_name ON public.%1$I (full_name)', tbl);
    EXECUTE format('CREATE INDEX idx_%1$s_tab_number ON public.%1$I (tab_number)', tbl);
  END LOOP;
END $$;

-- Upload tracking table
CREATE TABLE IF NOT EXISTS public.documents_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('airbus','boeing','cabin')),
  file_name text NOT NULL,
  records_count integer NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.documents_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public view documents_uploads" ON public.documents_uploads FOR SELECT USING (true);
CREATE POLICY "Public insert documents_uploads" ON public.documents_uploads FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update documents_uploads" ON public.documents_uploads FOR UPDATE USING (true);
CREATE POLICY "Public delete documents_uploads" ON public.documents_uploads FOR DELETE USING (true);