export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      cabin_documents: {
        Row: {
          ab_expiry_date: string | null
          ab_issue_date: string | null
          ab_number: string | null
          access_password: string | null
          asp_land_320_expiry_date: string | null
          asp_land_320_issue_date: string | null
          asp_land_320_number: string | null
          asp_land_330_expiry_date: string | null
          asp_land_330_issue_date: string | null
          asp_land_330_number: string | null
          asp_water_expiry_date: string | null
          asp_water_issue_date: string | null
          asp_water_number: string | null
          auth_user_id: string | null
          certificate_expiry_date: string | null
          certificate_id: string | null
          certificate_issue_date: string | null
          created_at: string
          crm_expiry_date: string | null
          crm_issue_date: string | null
          crm_number: string | null
          email: string | null
          english_expiry_date: string | null
          english_issue_date: string | null
          english_level: string | null
          full_name: string
          gos_lang_expiry_date: string | null
          gos_lang_issue_date: string | null
          gos_lang_number: string | null
          hire_date: string | null
          id: string
          keta_expiry_date: string | null
          keta_issue_date: string | null
          keta_number: string | null
          kpk_brigadir_expiry_date: string | null
          kpk_brigadir_issue_date: string | null
          kpk_brigadir_number: string | null
          kpk_instr_expiry_date: string | null
          kpk_instr_issue_date: string | null
          kpk_instr_number: string | null
          kpk_ls_320_expiry_date: string | null
          kpk_ls_320_issue_date: string | null
          kpk_ls_320_number: string | null
          kpk_ls_330_expiry_date: string | null
          kpk_ls_330_issue_date: string | null
          kpk_ls_330_number: string | null
          kpk_ls_uzb_320_expiry_date: string | null
          kpk_ls_uzb_320_issue_date: string | null
          kpk_ls_uzb_320_number: string | null
          kpk_ls_uzb_330_expiry_date: string | null
          kpk_ls_uzb_330_issue_date: string | null
          kpk_ls_uzb_330_number: string | null
          line_check_320_expiry_date: string | null
          line_check_320_issue_date: string | null
          line_check_320_number: string | null
          line_check_330_expiry_date: string | null
          line_check_330_issue_date: string | null
          line_check_330_number: string | null
          line_check_spv_320_expiry_date: string | null
          line_check_spv_320_issue_date: string | null
          line_check_spv_320_number: string | null
          line_check_spv_330_expiry_date: string | null
          line_check_spv_330_issue_date: string | null
          line_check_spv_330_number: string | null
          line_check_tre_expiry_date: string | null
          line_check_tre_issue_date: string | null
          line_check_tre_number: string | null
          line_check_tri_320_expiry_date: string | null
          line_check_tri_320_issue_date: string | null
          line_check_tri_320_number: string | null
          line_check_tri_330_expiry_date: string | null
          line_check_tri_330_issue_date: string | null
          line_check_tri_330_number: string | null
          phone: string | null
          pog_expiry_date: string | null
          pog_issue_date: string | null
          pog_number: string | null
          position: string | null
          preflight_expiry_date: string | null
          preflight_issue_date: string | null
          preflight_number: string | null
          sim_check_320_expiry_date: string | null
          sim_check_320_issue_date: string | null
          sim_check_320_number: string | null
          sim_check_330_expiry_date: string | null
          sim_check_330_issue_date: string | null
          sim_check_330_number: string | null
          sim_check_sfi_expiry_date: string | null
          sim_check_sfi_issue_date: string | null
          sim_check_sfi_number: string | null
          sort_order: number | null
          subp_expiry_date: string | null
          subp_issue_date: string | null
          subp_number: string | null
          tab_number: string | null
          updated_at: string
          upload_id: string | null
          validation_expiry_date: string | null
          validation_issue_date: string | null
          visa_expiry_date: string | null
          visa_issue_date: string | null
          visa_number: string | null
          visa_uk_expiry_date: string | null
          visa_uk_issue_date: string | null
          visa_uk_number: string | null
          vlek_ros_expiry_date: string | null
          vlek_ros_issue_date: string | null
          vlek_ros_number: string | null
          vlek_uzb_expiry_date: string | null
          vlek_uzb_issue_date: string | null
          vlek_uzb_number: string | null
        }
        Insert: {
          ab_expiry_date?: string | null
          ab_issue_date?: string | null
          ab_number?: string | null
          access_password?: string | null
          asp_land_320_expiry_date?: string | null
          asp_land_320_issue_date?: string | null
          asp_land_320_number?: string | null
          asp_land_330_expiry_date?: string | null
          asp_land_330_issue_date?: string | null
          asp_land_330_number?: string | null
          asp_water_expiry_date?: string | null
          asp_water_issue_date?: string | null
          asp_water_number?: string | null
          auth_user_id?: string | null
          certificate_expiry_date?: string | null
          certificate_id?: string | null
          certificate_issue_date?: string | null
          created_at?: string
          crm_expiry_date?: string | null
          crm_issue_date?: string | null
          crm_number?: string | null
          email?: string | null
          english_expiry_date?: string | null
          english_issue_date?: string | null
          english_level?: string | null
          full_name: string
          gos_lang_expiry_date?: string | null
          gos_lang_issue_date?: string | null
          gos_lang_number?: string | null
          hire_date?: string | null
          id?: string
          keta_expiry_date?: string | null
          keta_issue_date?: string | null
          keta_number?: string | null
          kpk_brigadir_expiry_date?: string | null
          kpk_brigadir_issue_date?: string | null
          kpk_brigadir_number?: string | null
          kpk_instr_expiry_date?: string | null
          kpk_instr_issue_date?: string | null
          kpk_instr_number?: string | null
          kpk_ls_320_expiry_date?: string | null
          kpk_ls_320_issue_date?: string | null
          kpk_ls_320_number?: string | null
          kpk_ls_330_expiry_date?: string | null
          kpk_ls_330_issue_date?: string | null
          kpk_ls_330_number?: string | null
          kpk_ls_uzb_320_expiry_date?: string | null
          kpk_ls_uzb_320_issue_date?: string | null
          kpk_ls_uzb_320_number?: string | null
          kpk_ls_uzb_330_expiry_date?: string | null
          kpk_ls_uzb_330_issue_date?: string | null
          kpk_ls_uzb_330_number?: string | null
          line_check_320_expiry_date?: string | null
          line_check_320_issue_date?: string | null
          line_check_320_number?: string | null
          line_check_330_expiry_date?: string | null
          line_check_330_issue_date?: string | null
          line_check_330_number?: string | null
          line_check_spv_320_expiry_date?: string | null
          line_check_spv_320_issue_date?: string | null
          line_check_spv_320_number?: string | null
          line_check_spv_330_expiry_date?: string | null
          line_check_spv_330_issue_date?: string | null
          line_check_spv_330_number?: string | null
          line_check_tre_expiry_date?: string | null
          line_check_tre_issue_date?: string | null
          line_check_tre_number?: string | null
          line_check_tri_320_expiry_date?: string | null
          line_check_tri_320_issue_date?: string | null
          line_check_tri_320_number?: string | null
          line_check_tri_330_expiry_date?: string | null
          line_check_tri_330_issue_date?: string | null
          line_check_tri_330_number?: string | null
          phone?: string | null
          pog_expiry_date?: string | null
          pog_issue_date?: string | null
          pog_number?: string | null
          position?: string | null
          preflight_expiry_date?: string | null
          preflight_issue_date?: string | null
          preflight_number?: string | null
          sim_check_320_expiry_date?: string | null
          sim_check_320_issue_date?: string | null
          sim_check_320_number?: string | null
          sim_check_330_expiry_date?: string | null
          sim_check_330_issue_date?: string | null
          sim_check_330_number?: string | null
          sim_check_sfi_expiry_date?: string | null
          sim_check_sfi_issue_date?: string | null
          sim_check_sfi_number?: string | null
          sort_order?: number | null
          subp_expiry_date?: string | null
          subp_issue_date?: string | null
          subp_number?: string | null
          tab_number?: string | null
          updated_at?: string
          upload_id?: string | null
          validation_expiry_date?: string | null
          validation_issue_date?: string | null
          visa_expiry_date?: string | null
          visa_issue_date?: string | null
          visa_number?: string | null
          visa_uk_expiry_date?: string | null
          visa_uk_issue_date?: string | null
          visa_uk_number?: string | null
          vlek_ros_expiry_date?: string | null
          vlek_ros_issue_date?: string | null
          vlek_ros_number?: string | null
          vlek_uzb_expiry_date?: string | null
          vlek_uzb_issue_date?: string | null
          vlek_uzb_number?: string | null
        }
        Update: {
          ab_expiry_date?: string | null
          ab_issue_date?: string | null
          ab_number?: string | null
          access_password?: string | null
          asp_land_320_expiry_date?: string | null
          asp_land_320_issue_date?: string | null
          asp_land_320_number?: string | null
          asp_land_330_expiry_date?: string | null
          asp_land_330_issue_date?: string | null
          asp_land_330_number?: string | null
          asp_water_expiry_date?: string | null
          asp_water_issue_date?: string | null
          asp_water_number?: string | null
          auth_user_id?: string | null
          certificate_expiry_date?: string | null
          certificate_id?: string | null
          certificate_issue_date?: string | null
          created_at?: string
          crm_expiry_date?: string | null
          crm_issue_date?: string | null
          crm_number?: string | null
          email?: string | null
          english_expiry_date?: string | null
          english_issue_date?: string | null
          english_level?: string | null
          full_name?: string
          gos_lang_expiry_date?: string | null
          gos_lang_issue_date?: string | null
          gos_lang_number?: string | null
          hire_date?: string | null
          id?: string
          keta_expiry_date?: string | null
          keta_issue_date?: string | null
          keta_number?: string | null
          kpk_brigadir_expiry_date?: string | null
          kpk_brigadir_issue_date?: string | null
          kpk_brigadir_number?: string | null
          kpk_instr_expiry_date?: string | null
          kpk_instr_issue_date?: string | null
          kpk_instr_number?: string | null
          kpk_ls_320_expiry_date?: string | null
          kpk_ls_320_issue_date?: string | null
          kpk_ls_320_number?: string | null
          kpk_ls_330_expiry_date?: string | null
          kpk_ls_330_issue_date?: string | null
          kpk_ls_330_number?: string | null
          kpk_ls_uzb_320_expiry_date?: string | null
          kpk_ls_uzb_320_issue_date?: string | null
          kpk_ls_uzb_320_number?: string | null
          kpk_ls_uzb_330_expiry_date?: string | null
          kpk_ls_uzb_330_issue_date?: string | null
          kpk_ls_uzb_330_number?: string | null
          line_check_320_expiry_date?: string | null
          line_check_320_issue_date?: string | null
          line_check_320_number?: string | null
          line_check_330_expiry_date?: string | null
          line_check_330_issue_date?: string | null
          line_check_330_number?: string | null
          line_check_spv_320_expiry_date?: string | null
          line_check_spv_320_issue_date?: string | null
          line_check_spv_320_number?: string | null
          line_check_spv_330_expiry_date?: string | null
          line_check_spv_330_issue_date?: string | null
          line_check_spv_330_number?: string | null
          line_check_tre_expiry_date?: string | null
          line_check_tre_issue_date?: string | null
          line_check_tre_number?: string | null
          line_check_tri_320_expiry_date?: string | null
          line_check_tri_320_issue_date?: string | null
          line_check_tri_320_number?: string | null
          line_check_tri_330_expiry_date?: string | null
          line_check_tri_330_issue_date?: string | null
          line_check_tri_330_number?: string | null
          phone?: string | null
          pog_expiry_date?: string | null
          pog_issue_date?: string | null
          pog_number?: string | null
          position?: string | null
          preflight_expiry_date?: string | null
          preflight_issue_date?: string | null
          preflight_number?: string | null
          sim_check_320_expiry_date?: string | null
          sim_check_320_issue_date?: string | null
          sim_check_320_number?: string | null
          sim_check_330_expiry_date?: string | null
          sim_check_330_issue_date?: string | null
          sim_check_330_number?: string | null
          sim_check_sfi_expiry_date?: string | null
          sim_check_sfi_issue_date?: string | null
          sim_check_sfi_number?: string | null
          sort_order?: number | null
          subp_expiry_date?: string | null
          subp_issue_date?: string | null
          subp_number?: string | null
          tab_number?: string | null
          updated_at?: string
          upload_id?: string | null
          validation_expiry_date?: string | null
          validation_issue_date?: string | null
          visa_expiry_date?: string | null
          visa_issue_date?: string | null
          visa_number?: string | null
          visa_uk_expiry_date?: string | null
          visa_uk_issue_date?: string | null
          visa_uk_number?: string | null
          vlek_ros_expiry_date?: string | null
          vlek_ros_issue_date?: string | null
          vlek_ros_number?: string | null
          vlek_uzb_expiry_date?: string | null
          vlek_uzb_issue_date?: string | null
          vlek_uzb_number?: string | null
        }
        Relationships: []
      }
      custom_forms: {
        Row: {
          archived: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          section_ids: string[]
          updated_at: string
        }
        Insert: {
          archived?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          section_ids?: string[]
          updated_at?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          section_ids?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      custom_roles: {
        Row: {
          base_role: Database["public"]["Enums"]["app_role"]
          created_at: string
          description: string | null
          id: string
          name: string
          permissions: Json
          updated_at: string
        }
        Insert: {
          base_role?: Database["public"]["Enums"]["app_role"]
          created_at?: string
          description?: string | null
          id?: string
          name: string
          permissions?: Json
          updated_at?: string
        }
        Update: {
          base_role?: Database["public"]["Enums"]["app_role"]
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          permissions?: Json
          updated_at?: string
        }
        Relationships: []
      }
      custom_sections: {
        Row: {
          category: string
          created_at: string
          id: string
          items: Json
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          id?: string
          items?: Json
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          items?: Json
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      documents_uploads: {
        Row: {
          category: string
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
        }
        Insert: {
          category: string
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Update: {
          category?: string
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Relationships: []
      }
      emarket_settings: {
        Row: {
          additional_part_days: number
          additional_part_deadline: string | null
          created_at: string
          id: string
          main_part_days: number
          main_part_deadline: string | null
          monthly_offer_limit: number
          monthly_take_limit: number
          singleton: boolean
          updated_at: string
          vacation_total_days: number
        }
        Insert: {
          additional_part_days?: number
          additional_part_deadline?: string | null
          created_at?: string
          id?: string
          main_part_days?: number
          main_part_deadline?: string | null
          monthly_offer_limit?: number
          monthly_take_limit?: number
          singleton?: boolean
          updated_at?: string
          vacation_total_days?: number
        }
        Update: {
          additional_part_days?: number
          additional_part_deadline?: string | null
          created_at?: string
          id?: string
          main_part_days?: number
          main_part_deadline?: string | null
          monthly_offer_limit?: number
          monthly_take_limit?: number
          singleton?: boolean
          updated_at?: string
          vacation_total_days?: number
        }
        Relationships: []
      }
      ffs_future_records: {
        Row: {
          aircraft_group: string
          created_at: string
          doc_name: string | null
          doc_type: string | null
          full_name: string
          id: string
          klass: string | null
          note: string | null
          organization: string | null
          p: string | null
          par: string | null
          pass_date: string | null
          position: string | null
          qualification: string | null
          series_number: string | null
          tab_number: string | null
          upload_id: string | null
          valid_from: string | null
          valid_to: string | null
          vs_type: string | null
        }
        Insert: {
          aircraft_group: string
          created_at?: string
          doc_name?: string | null
          doc_type?: string | null
          full_name: string
          id?: string
          klass?: string | null
          note?: string | null
          organization?: string | null
          p?: string | null
          par?: string | null
          pass_date?: string | null
          position?: string | null
          qualification?: string | null
          series_number?: string | null
          tab_number?: string | null
          upload_id?: string | null
          valid_from?: string | null
          valid_to?: string | null
          vs_type?: string | null
        }
        Update: {
          aircraft_group?: string
          created_at?: string
          doc_name?: string | null
          doc_type?: string | null
          full_name?: string
          id?: string
          klass?: string | null
          note?: string | null
          organization?: string | null
          p?: string | null
          par?: string | null
          pass_date?: string | null
          position?: string | null
          qualification?: string | null
          series_number?: string | null
          tab_number?: string | null
          upload_id?: string | null
          valid_from?: string | null
          valid_to?: string | null
          vs_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ffs_future_records_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "ffs_future_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      ffs_future_uploads: {
        Row: {
          aircraft_group: string
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
        }
        Insert: {
          aircraft_group: string
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Update: {
          aircraft_group?: string
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Relationships: []
      }
      ffs_records: {
        Row: {
          aircraft_group: string
          created_at: string
          examiner: string | null
          full_name: string
          grade: string | null
          id: string
          position: string | null
          subtype: string
          upload_id: string | null
          valid_from: string | null
          valid_to: string | null
        }
        Insert: {
          aircraft_group: string
          created_at?: string
          examiner?: string | null
          full_name: string
          grade?: string | null
          id?: string
          position?: string | null
          subtype: string
          upload_id?: string | null
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          aircraft_group?: string
          created_at?: string
          examiner?: string | null
          full_name?: string
          grade?: string | null
          id?: string
          position?: string | null
          subtype?: string
          upload_id?: string | null
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ffs_records_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "ffs_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      ffs_uploads: {
        Row: {
          aircraft_group: string
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
        }
        Insert: {
          aircraft_group: string
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Update: {
          aircraft_group?: string
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Relationships: []
      }
      flight_offers: {
        Row: {
          aircraft_type: string
          arrival_at: string
          created_at: string
          departure_at: string
          flight_date: string
          flight_number: string
          from_city: string
          from_iata: string | null
          from_lat: number | null
          from_lng: number | null
          id: string
          notes: string | null
          owner_name: string
          owner_pilot_id: string | null
          status: string
          taken_at: string | null
          taken_by_name: string | null
          taken_by_pilot_id: string | null
          to_city: string
          to_iata: string | null
          to_lat: number | null
          to_lng: number | null
          updated_at: string
        }
        Insert: {
          aircraft_type: string
          arrival_at: string
          created_at?: string
          departure_at: string
          flight_date: string
          flight_number: string
          from_city: string
          from_iata?: string | null
          from_lat?: number | null
          from_lng?: number | null
          id?: string
          notes?: string | null
          owner_name: string
          owner_pilot_id?: string | null
          status?: string
          taken_at?: string | null
          taken_by_name?: string | null
          taken_by_pilot_id?: string | null
          to_city: string
          to_iata?: string | null
          to_lat?: number | null
          to_lng?: number | null
          updated_at?: string
        }
        Update: {
          aircraft_type?: string
          arrival_at?: string
          created_at?: string
          departure_at?: string
          flight_date?: string
          flight_number?: string
          from_city?: string
          from_iata?: string | null
          from_lat?: number | null
          from_lng?: number | null
          id?: string
          notes?: string | null
          owner_name?: string
          owner_pilot_id?: string | null
          status?: string
          taken_at?: string | null
          taken_by_name?: string | null
          taken_by_pilot_id?: string | null
          to_city?: string
          to_iata?: string | null
          to_lat?: number | null
          to_lng?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flight_offers_owner_pilot_id_fkey"
            columns: ["owner_pilot_id"]
            isOneToOne: false
            referencedRelation: "pilots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flight_offers_taken_by_pilot_id_fkey"
            columns: ["taken_by_pilot_id"]
            isOneToOne: false
            referencedRelation: "pilots"
            referencedColumns: ["id"]
          },
        ]
      }
      form_signature_requests: {
        Row: {
          created_at: string
          document_hash: string | null
          first_viewed_at: string | null
          form_payload: Json
          form_title: string
          form_type: string
          id: string
          instructor_name: string | null
          locked: boolean
          pilot_comment: string | null
          pilot_disagree: boolean
          pilot_ip: string | null
          pilot_name: string
          pilot_signature: string | null
          pilot_signed_at: string | null
          pilot_tab_number: string | null
          pilot_user_agent: string | null
          session_date: string | null
          signed_payload_hash: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          document_hash?: string | null
          first_viewed_at?: string | null
          form_payload?: Json
          form_title: string
          form_type: string
          id?: string
          instructor_name?: string | null
          locked?: boolean
          pilot_comment?: string | null
          pilot_disagree?: boolean
          pilot_ip?: string | null
          pilot_name: string
          pilot_signature?: string | null
          pilot_signed_at?: string | null
          pilot_tab_number?: string | null
          pilot_user_agent?: string | null
          session_date?: string | null
          signed_payload_hash?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          document_hash?: string | null
          first_viewed_at?: string | null
          form_payload?: Json
          form_title?: string
          form_type?: string
          id?: string
          instructor_name?: string | null
          locked?: boolean
          pilot_comment?: string | null
          pilot_disagree?: boolean
          pilot_ip?: string | null
          pilot_name?: string
          pilot_signature?: string | null
          pilot_signed_at?: string | null
          pilot_tab_number?: string | null
          pilot_user_agent?: string | null
          session_date?: string | null
          signed_payload_hash?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      ground_training_records: {
        Row: {
          aircraft_group: string
          created_at: string
          end_date: string | null
          end_time: string | null
          event_date: string | null
          event_name: string | null
          full_name: string
          id: string
          kind: string
          note: string | null
          organization: string | null
          position: string | null
          start_time: string | null
          tab_number: string | null
          upload_id: string | null
          valid_from: string | null
          valid_to: string | null
          work_time: string | null
        }
        Insert: {
          aircraft_group: string
          created_at?: string
          end_date?: string | null
          end_time?: string | null
          event_date?: string | null
          event_name?: string | null
          full_name: string
          id?: string
          kind?: string
          note?: string | null
          organization?: string | null
          position?: string | null
          start_time?: string | null
          tab_number?: string | null
          upload_id?: string | null
          valid_from?: string | null
          valid_to?: string | null
          work_time?: string | null
        }
        Update: {
          aircraft_group?: string
          created_at?: string
          end_date?: string | null
          end_time?: string | null
          event_date?: string | null
          event_name?: string | null
          full_name?: string
          id?: string
          kind?: string
          note?: string | null
          organization?: string | null
          position?: string | null
          start_time?: string | null
          tab_number?: string | null
          upload_id?: string | null
          valid_from?: string | null
          valid_to?: string | null
          work_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ground_training_records_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "ground_training_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      ground_training_uploads: {
        Row: {
          aircraft_group: string
          file_name: string
          id: string
          kind: string
          period_from: string | null
          period_to: string | null
          records_count: number
          uploaded_at: string
        }
        Insert: {
          aircraft_group: string
          file_name: string
          id?: string
          kind?: string
          period_from?: string | null
          period_to?: string | null
          records_count?: number
          uploaded_at?: string
        }
        Update: {
          aircraft_group?: string
          file_name?: string
          id?: string
          kind?: string
          period_from?: string | null
          period_to?: string | null
          records_count?: number
          uploaded_at?: string
        }
        Relationships: []
      }
      hr_vacation_remains: {
        Row: {
          created_at: string
          full_name: string
          id: string
          remain: number | null
          tab_number: string | null
          upload_id: string | null
        }
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          remain?: number | null
          tab_number?: string | null
          upload_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          remain?: number | null
          tab_number?: string | null
          upload_id?: string | null
        }
        Relationships: []
      }
      hr_vacation_uploads: {
        Row: {
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
        }
        Insert: {
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Update: {
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Relationships: []
      }
      kpi_flights: {
        Row: {
          aircraft_type: string | null
          arrival_date: string | null
          arrival_time: string | null
          created_at: string
          crew_category: string
          departure_date: string | null
          departure_time: string | null
          duty: string | null
          flight_hours: string | null
          flight_number: string | null
          full_name: string
          id: string
          imported_at: string
          kvs_sbe: string | null
          night_hours: string | null
          port_arrival: string | null
          port_departure: string | null
          position: string | null
          role: string | null
          tab_number: string | null
          upload_id: string | null
          work_hours: string | null
        }
        Insert: {
          aircraft_type?: string | null
          arrival_date?: string | null
          arrival_time?: string | null
          created_at?: string
          crew_category?: string
          departure_date?: string | null
          departure_time?: string | null
          duty?: string | null
          flight_hours?: string | null
          flight_number?: string | null
          full_name: string
          id?: string
          imported_at?: string
          kvs_sbe?: string | null
          night_hours?: string | null
          port_arrival?: string | null
          port_departure?: string | null
          position?: string | null
          role?: string | null
          tab_number?: string | null
          upload_id?: string | null
          work_hours?: string | null
        }
        Update: {
          aircraft_type?: string | null
          arrival_date?: string | null
          arrival_time?: string | null
          created_at?: string
          crew_category?: string
          departure_date?: string | null
          departure_time?: string | null
          duty?: string | null
          flight_hours?: string | null
          flight_number?: string | null
          full_name?: string
          id?: string
          imported_at?: string
          kvs_sbe?: string | null
          night_hours?: string | null
          port_arrival?: string | null
          port_departure?: string | null
          position?: string | null
          role?: string | null
          tab_number?: string | null
          upload_id?: string | null
          work_hours?: string | null
        }
        Relationships: []
      }
      kpi_three_by_three_records: {
        Row: {
          created_at: string
          full_name: string
          id: string
          monthly: Json
          position: string | null
          total_landings: number | null
          total_takeoffs: number | null
          upload_id: string | null
          year: number
        }
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          monthly?: Json
          position?: string | null
          total_landings?: number | null
          total_takeoffs?: number | null
          upload_id?: string | null
          year: number
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          monthly?: Json
          position?: string | null
          total_landings?: number | null
          total_takeoffs?: number | null
          upload_id?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_three_by_three_records_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "kpi_three_by_three_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_three_by_three_uploads: {
        Row: {
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
          year: number
        }
        Insert: {
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
          year: number
        }
        Update: {
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
          year?: number
        }
        Relationships: []
      }
      kpi_time_records: {
        Row: {
          category: string
          created_at: string
          full_name: string
          id: string
          monthly: Json
          position: string | null
          tab_number: string | null
          total_flight: number | null
          total_night: number | null
          total_work: number | null
          upload_id: string | null
          year: number
        }
        Insert: {
          category: string
          created_at?: string
          full_name: string
          id?: string
          monthly?: Json
          position?: string | null
          tab_number?: string | null
          total_flight?: number | null
          total_night?: number | null
          total_work?: number | null
          upload_id?: string | null
          year: number
        }
        Update: {
          category?: string
          created_at?: string
          full_name?: string
          id?: string
          monthly?: Json
          position?: string | null
          tab_number?: string | null
          total_flight?: number | null
          total_night?: number | null
          total_work?: number | null
          upload_id?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "kpi_time_records_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "kpi_time_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_time_uploads: {
        Row: {
          category: string
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
          year: number
        }
        Insert: {
          category: string
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
          year: number
        }
        Update: {
          category?: string
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
          year?: number
        }
        Relationships: []
      }
      kpi_uploads: {
        Row: {
          crew_category: string
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
        }
        Insert: {
          crew_category?: string
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Update: {
          crew_category?: string
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
        }
        Relationships: []
      }
      onboarding_candidates: {
        Row: {
          created_at: string
          crm_date: string | null
          crm_interview_at: string | null
          crm_interview_result: string | null
          crm_interviewer: string | null
          crm_status: string | null
          crm_test_result: string | null
          current_stage: string
          employment_contract_url: string | null
          employment_date: string | null
          employment_status: string | null
          full_name: string
          id: string
          pa_date: string | null
          pa_practice_score: string | null
          pa_status: string | null
          pa_theory_score: string | null
          permit_date: string | null
          permit_notes: string | null
          permit_status: string | null
          position: string
          psych_date: string | null
          psych_record_id: string | null
          psych_status: string | null
          resume_cv_url: string | null
          resume_date: string | null
          resume_form_url: string | null
          resume_status: string | null
          sb_date: string | null
          sb_notes: string | null
          sb_status: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          crm_date?: string | null
          crm_interview_at?: string | null
          crm_interview_result?: string | null
          crm_interviewer?: string | null
          crm_status?: string | null
          crm_test_result?: string | null
          current_stage?: string
          employment_contract_url?: string | null
          employment_date?: string | null
          employment_status?: string | null
          full_name: string
          id?: string
          pa_date?: string | null
          pa_practice_score?: string | null
          pa_status?: string | null
          pa_theory_score?: string | null
          permit_date?: string | null
          permit_notes?: string | null
          permit_status?: string | null
          position: string
          psych_date?: string | null
          psych_record_id?: string | null
          psych_status?: string | null
          resume_cv_url?: string | null
          resume_date?: string | null
          resume_form_url?: string | null
          resume_status?: string | null
          sb_date?: string | null
          sb_notes?: string | null
          sb_status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          crm_date?: string | null
          crm_interview_at?: string | null
          crm_interview_result?: string | null
          crm_interviewer?: string | null
          crm_status?: string | null
          crm_test_result?: string | null
          current_stage?: string
          employment_contract_url?: string | null
          employment_date?: string | null
          employment_status?: string | null
          full_name?: string
          id?: string
          pa_date?: string | null
          pa_practice_score?: string | null
          pa_status?: string | null
          pa_theory_score?: string | null
          permit_date?: string | null
          permit_notes?: string | null
          permit_status?: string | null
          position?: string
          psych_date?: string | null
          psych_record_id?: string | null
          psych_status?: string | null
          resume_cv_url?: string | null
          resume_date?: string | null
          resume_form_url?: string | null
          resume_status?: string | null
          sb_date?: string | null
          sb_notes?: string | null
          sb_status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      overlay_forms: {
        Row: {
          archived: boolean
          created_at: string
          description: string | null
          fields: Json
          id: string
          name: string
          pages: Json
          updated_at: string
        }
        Insert: {
          archived?: boolean
          created_at?: string
          description?: string | null
          fields?: Json
          id?: string
          name: string
          pages?: Json
          updated_at?: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          description?: string | null
          fields?: Json
          id?: string
          name?: string
          pages?: Json
          updated_at?: string
        }
        Relationships: []
      }
      overlay_submissions: {
        Row: {
          created_at: string
          form_id: string
          id: string
          pilot_name: string | null
          pilot_tab_number: string | null
          session_date: string
          signatures: Json
          updated_at: string
          values: Json
        }
        Insert: {
          created_at?: string
          form_id: string
          id?: string
          pilot_name?: string | null
          pilot_tab_number?: string | null
          session_date?: string
          signatures?: Json
          updated_at?: string
          values?: Json
        }
        Update: {
          created_at?: string
          form_id?: string
          id?: string
          pilot_name?: string | null
          pilot_tab_number?: string | null
          session_date?: string
          signatures?: Json
          updated_at?: string
          values?: Json
        }
        Relationships: [
          {
            foreignKeyName: "overlay_submissions_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "overlay_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      personal_file_documents: {
        Row: {
          doc_date: string | null
          expiry_date: string | null
          file_path: string
          folder: string | null
          id: string
          issue_date: string | null
          mime_type: string | null
          pilot_id: string
          pilot_name: string | null
          size_bytes: number | null
          source: string
          title: string
          uploaded_at: string
        }
        Insert: {
          doc_date?: string | null
          expiry_date?: string | null
          file_path: string
          folder?: string | null
          id?: string
          issue_date?: string | null
          mime_type?: string | null
          pilot_id: string
          pilot_name?: string | null
          size_bytes?: number | null
          source: string
          title: string
          uploaded_at?: string
        }
        Update: {
          doc_date?: string | null
          expiry_date?: string | null
          file_path?: string
          folder?: string | null
          id?: string
          issue_date?: string | null
          mime_type?: string | null
          pilot_id?: string
          pilot_name?: string | null
          size_bytes?: number | null
          source?: string
          title?: string
          uploaded_at?: string
        }
        Relationships: []
      }
      pilot_documents_airbus: {
        Row: {
          ab_expiry_date: string | null
          ab_issue_date: string | null
          ab_number: string | null
          access_password: string | null
          asp_land_320_expiry_date: string | null
          asp_land_320_issue_date: string | null
          asp_land_320_number: string | null
          asp_land_330_expiry_date: string | null
          asp_land_330_issue_date: string | null
          asp_land_330_number: string | null
          asp_water_expiry_date: string | null
          asp_water_issue_date: string | null
          asp_water_number: string | null
          auth_user_id: string | null
          certificate_expiry_date: string | null
          certificate_id: string | null
          certificate_issue_date: string | null
          created_at: string
          crm_expiry_date: string | null
          crm_issue_date: string | null
          crm_number: string | null
          email: string | null
          english_expiry_date: string | null
          english_issue_date: string | null
          english_level: string | null
          full_name: string
          hire_date: string | null
          id: string
          keta_expiry_date: string | null
          keta_issue_date: string | null
          keta_number: string | null
          kpk_instr_expiry_date: string | null
          kpk_instr_issue_date: string | null
          kpk_instr_number: string | null
          kpk_ls_320_expiry_date: string | null
          kpk_ls_320_issue_date: string | null
          kpk_ls_320_number: string | null
          kpk_ls_330_expiry_date: string | null
          kpk_ls_330_issue_date: string | null
          kpk_ls_330_number: string | null
          kpk_ls_uzb_320_expiry_date: string | null
          kpk_ls_uzb_320_issue_date: string | null
          kpk_ls_uzb_320_number: string | null
          kpk_ls_uzb_330_expiry_date: string | null
          kpk_ls_uzb_330_issue_date: string | null
          kpk_ls_uzb_330_number: string | null
          line_check_320_expiry_date: string | null
          line_check_320_issue_date: string | null
          line_check_320_number: string | null
          line_check_330_expiry_date: string | null
          line_check_330_issue_date: string | null
          line_check_330_number: string | null
          line_check_spv_320_expiry_date: string | null
          line_check_spv_320_issue_date: string | null
          line_check_spv_320_number: string | null
          line_check_spv_330_expiry_date: string | null
          line_check_spv_330_issue_date: string | null
          line_check_spv_330_number: string | null
          line_check_tre_expiry_date: string | null
          line_check_tre_issue_date: string | null
          line_check_tre_number: string | null
          line_check_tri_320_expiry_date: string | null
          line_check_tri_320_issue_date: string | null
          line_check_tri_320_number: string | null
          line_check_tri_330_expiry_date: string | null
          line_check_tri_330_issue_date: string | null
          line_check_tri_330_number: string | null
          pog_expiry_date: string | null
          pog_issue_date: string | null
          pog_number: string | null
          position: string | null
          preflight_expiry_date: string | null
          preflight_issue_date: string | null
          preflight_number: string | null
          sim_check_320_expiry_date: string | null
          sim_check_320_issue_date: string | null
          sim_check_320_number: string | null
          sim_check_330_expiry_date: string | null
          sim_check_330_issue_date: string | null
          sim_check_330_number: string | null
          sim_check_sfi_expiry_date: string | null
          sim_check_sfi_issue_date: string | null
          sim_check_sfi_number: string | null
          sort_order: number | null
          subp_expiry_date: string | null
          subp_issue_date: string | null
          subp_number: string | null
          tab_number: string | null
          updated_at: string
          upload_id: string | null
          validation_expiry_date: string | null
          validation_issue_date: string | null
          visa_expiry_date: string | null
          visa_issue_date: string | null
          visa_number: string | null
          visa_uk_expiry_date: string | null
          visa_uk_issue_date: string | null
          visa_uk_number: string | null
          vlek_ros_expiry_date: string | null
          vlek_ros_issue_date: string | null
          vlek_ros_number: string | null
          vlek_uzb_expiry_date: string | null
          vlek_uzb_issue_date: string | null
          vlek_uzb_number: string | null
        }
        Insert: {
          ab_expiry_date?: string | null
          ab_issue_date?: string | null
          ab_number?: string | null
          access_password?: string | null
          asp_land_320_expiry_date?: string | null
          asp_land_320_issue_date?: string | null
          asp_land_320_number?: string | null
          asp_land_330_expiry_date?: string | null
          asp_land_330_issue_date?: string | null
          asp_land_330_number?: string | null
          asp_water_expiry_date?: string | null
          asp_water_issue_date?: string | null
          asp_water_number?: string | null
          auth_user_id?: string | null
          certificate_expiry_date?: string | null
          certificate_id?: string | null
          certificate_issue_date?: string | null
          created_at?: string
          crm_expiry_date?: string | null
          crm_issue_date?: string | null
          crm_number?: string | null
          email?: string | null
          english_expiry_date?: string | null
          english_issue_date?: string | null
          english_level?: string | null
          full_name: string
          hire_date?: string | null
          id?: string
          keta_expiry_date?: string | null
          keta_issue_date?: string | null
          keta_number?: string | null
          kpk_instr_expiry_date?: string | null
          kpk_instr_issue_date?: string | null
          kpk_instr_number?: string | null
          kpk_ls_320_expiry_date?: string | null
          kpk_ls_320_issue_date?: string | null
          kpk_ls_320_number?: string | null
          kpk_ls_330_expiry_date?: string | null
          kpk_ls_330_issue_date?: string | null
          kpk_ls_330_number?: string | null
          kpk_ls_uzb_320_expiry_date?: string | null
          kpk_ls_uzb_320_issue_date?: string | null
          kpk_ls_uzb_320_number?: string | null
          kpk_ls_uzb_330_expiry_date?: string | null
          kpk_ls_uzb_330_issue_date?: string | null
          kpk_ls_uzb_330_number?: string | null
          line_check_320_expiry_date?: string | null
          line_check_320_issue_date?: string | null
          line_check_320_number?: string | null
          line_check_330_expiry_date?: string | null
          line_check_330_issue_date?: string | null
          line_check_330_number?: string | null
          line_check_spv_320_expiry_date?: string | null
          line_check_spv_320_issue_date?: string | null
          line_check_spv_320_number?: string | null
          line_check_spv_330_expiry_date?: string | null
          line_check_spv_330_issue_date?: string | null
          line_check_spv_330_number?: string | null
          line_check_tre_expiry_date?: string | null
          line_check_tre_issue_date?: string | null
          line_check_tre_number?: string | null
          line_check_tri_320_expiry_date?: string | null
          line_check_tri_320_issue_date?: string | null
          line_check_tri_320_number?: string | null
          line_check_tri_330_expiry_date?: string | null
          line_check_tri_330_issue_date?: string | null
          line_check_tri_330_number?: string | null
          pog_expiry_date?: string | null
          pog_issue_date?: string | null
          pog_number?: string | null
          position?: string | null
          preflight_expiry_date?: string | null
          preflight_issue_date?: string | null
          preflight_number?: string | null
          sim_check_320_expiry_date?: string | null
          sim_check_320_issue_date?: string | null
          sim_check_320_number?: string | null
          sim_check_330_expiry_date?: string | null
          sim_check_330_issue_date?: string | null
          sim_check_330_number?: string | null
          sim_check_sfi_expiry_date?: string | null
          sim_check_sfi_issue_date?: string | null
          sim_check_sfi_number?: string | null
          sort_order?: number | null
          subp_expiry_date?: string | null
          subp_issue_date?: string | null
          subp_number?: string | null
          tab_number?: string | null
          updated_at?: string
          upload_id?: string | null
          validation_expiry_date?: string | null
          validation_issue_date?: string | null
          visa_expiry_date?: string | null
          visa_issue_date?: string | null
          visa_number?: string | null
          visa_uk_expiry_date?: string | null
          visa_uk_issue_date?: string | null
          visa_uk_number?: string | null
          vlek_ros_expiry_date?: string | null
          vlek_ros_issue_date?: string | null
          vlek_ros_number?: string | null
          vlek_uzb_expiry_date?: string | null
          vlek_uzb_issue_date?: string | null
          vlek_uzb_number?: string | null
        }
        Update: {
          ab_expiry_date?: string | null
          ab_issue_date?: string | null
          ab_number?: string | null
          access_password?: string | null
          asp_land_320_expiry_date?: string | null
          asp_land_320_issue_date?: string | null
          asp_land_320_number?: string | null
          asp_land_330_expiry_date?: string | null
          asp_land_330_issue_date?: string | null
          asp_land_330_number?: string | null
          asp_water_expiry_date?: string | null
          asp_water_issue_date?: string | null
          asp_water_number?: string | null
          auth_user_id?: string | null
          certificate_expiry_date?: string | null
          certificate_id?: string | null
          certificate_issue_date?: string | null
          created_at?: string
          crm_expiry_date?: string | null
          crm_issue_date?: string | null
          crm_number?: string | null
          email?: string | null
          english_expiry_date?: string | null
          english_issue_date?: string | null
          english_level?: string | null
          full_name?: string
          hire_date?: string | null
          id?: string
          keta_expiry_date?: string | null
          keta_issue_date?: string | null
          keta_number?: string | null
          kpk_instr_expiry_date?: string | null
          kpk_instr_issue_date?: string | null
          kpk_instr_number?: string | null
          kpk_ls_320_expiry_date?: string | null
          kpk_ls_320_issue_date?: string | null
          kpk_ls_320_number?: string | null
          kpk_ls_330_expiry_date?: string | null
          kpk_ls_330_issue_date?: string | null
          kpk_ls_330_number?: string | null
          kpk_ls_uzb_320_expiry_date?: string | null
          kpk_ls_uzb_320_issue_date?: string | null
          kpk_ls_uzb_320_number?: string | null
          kpk_ls_uzb_330_expiry_date?: string | null
          kpk_ls_uzb_330_issue_date?: string | null
          kpk_ls_uzb_330_number?: string | null
          line_check_320_expiry_date?: string | null
          line_check_320_issue_date?: string | null
          line_check_320_number?: string | null
          line_check_330_expiry_date?: string | null
          line_check_330_issue_date?: string | null
          line_check_330_number?: string | null
          line_check_spv_320_expiry_date?: string | null
          line_check_spv_320_issue_date?: string | null
          line_check_spv_320_number?: string | null
          line_check_spv_330_expiry_date?: string | null
          line_check_spv_330_issue_date?: string | null
          line_check_spv_330_number?: string | null
          line_check_tre_expiry_date?: string | null
          line_check_tre_issue_date?: string | null
          line_check_tre_number?: string | null
          line_check_tri_320_expiry_date?: string | null
          line_check_tri_320_issue_date?: string | null
          line_check_tri_320_number?: string | null
          line_check_tri_330_expiry_date?: string | null
          line_check_tri_330_issue_date?: string | null
          line_check_tri_330_number?: string | null
          pog_expiry_date?: string | null
          pog_issue_date?: string | null
          pog_number?: string | null
          position?: string | null
          preflight_expiry_date?: string | null
          preflight_issue_date?: string | null
          preflight_number?: string | null
          sim_check_320_expiry_date?: string | null
          sim_check_320_issue_date?: string | null
          sim_check_320_number?: string | null
          sim_check_330_expiry_date?: string | null
          sim_check_330_issue_date?: string | null
          sim_check_330_number?: string | null
          sim_check_sfi_expiry_date?: string | null
          sim_check_sfi_issue_date?: string | null
          sim_check_sfi_number?: string | null
          sort_order?: number | null
          subp_expiry_date?: string | null
          subp_issue_date?: string | null
          subp_number?: string | null
          tab_number?: string | null
          updated_at?: string
          upload_id?: string | null
          validation_expiry_date?: string | null
          validation_issue_date?: string | null
          visa_expiry_date?: string | null
          visa_issue_date?: string | null
          visa_number?: string | null
          visa_uk_expiry_date?: string | null
          visa_uk_issue_date?: string | null
          visa_uk_number?: string | null
          vlek_ros_expiry_date?: string | null
          vlek_ros_issue_date?: string | null
          vlek_ros_number?: string | null
          vlek_uzb_expiry_date?: string | null
          vlek_uzb_issue_date?: string | null
          vlek_uzb_number?: string | null
        }
        Relationships: []
      }
      pilot_documents_boeing: {
        Row: {
          ab_expiry_date: string | null
          ab_issue_date: string | null
          ab_number: string | null
          access_password: string | null
          asp_land_320_expiry_date: string | null
          asp_land_320_issue_date: string | null
          asp_land_320_number: string | null
          asp_land_330_expiry_date: string | null
          asp_land_330_issue_date: string | null
          asp_land_330_number: string | null
          asp_land_expiry_date: string | null
          asp_land_issue_date: string | null
          asp_land_number: string | null
          asp_water_expiry_date: string | null
          asp_water_issue_date: string | null
          asp_water_number: string | null
          auth_user_id: string | null
          certificate_expiry_date: string | null
          certificate_id: string | null
          certificate_issue_date: string | null
          created_at: string
          crm_expiry_date: string | null
          crm_issue_date: string | null
          crm_number: string | null
          email: string | null
          english_expiry_date: string | null
          english_issue_date: string | null
          english_level: string | null
          full_name: string
          hire_date: string | null
          id: string
          id_card_expiry_date: string | null
          id_card_issue_date: string | null
          id_card_number: string | null
          keta_expiry_date: string | null
          keta_issue_date: string | null
          keta_number: string | null
          kpk_instr_expiry_date: string | null
          kpk_instr_issue_date: string | null
          kpk_instr_number: string | null
          kpk_ls_320_expiry_date: string | null
          kpk_ls_320_issue_date: string | null
          kpk_ls_320_number: string | null
          kpk_ls_330_expiry_date: string | null
          kpk_ls_330_issue_date: string | null
          kpk_ls_330_number: string | null
          kpk_ls_expiry_date: string | null
          kpk_ls_issue_date: string | null
          kpk_ls_number: string | null
          kpk_ls_uzb_320_expiry_date: string | null
          kpk_ls_uzb_320_issue_date: string | null
          kpk_ls_uzb_320_number: string | null
          kpk_ls_uzb_330_expiry_date: string | null
          kpk_ls_uzb_330_issue_date: string | null
          kpk_ls_uzb_330_number: string | null
          kpk_ls_uzb_expiry_date: string | null
          kpk_ls_uzb_issue_date: string | null
          kpk_ls_uzb_number: string | null
          line_check_320_expiry_date: string | null
          line_check_320_issue_date: string | null
          line_check_320_number: string | null
          line_check_330_expiry_date: string | null
          line_check_330_issue_date: string | null
          line_check_330_number: string | null
          line_check_757_expiry_date: string | null
          line_check_757_issue_date: string | null
          line_check_757_number: string | null
          line_check_767_expiry_date: string | null
          line_check_767_issue_date: string | null
          line_check_767_number: string | null
          line_check_inst_757_expiry_date: string | null
          line_check_inst_757_issue_date: string | null
          line_check_inst_757_number: string | null
          line_check_inst_767_expiry_date: string | null
          line_check_inst_767_issue_date: string | null
          line_check_inst_767_number: string | null
          line_check_spv_320_expiry_date: string | null
          line_check_spv_320_issue_date: string | null
          line_check_spv_320_number: string | null
          line_check_spv_330_expiry_date: string | null
          line_check_spv_330_issue_date: string | null
          line_check_spv_330_number: string | null
          line_check_spv_expiry_date: string | null
          line_check_spv_issue_date: string | null
          line_check_spv_number: string | null
          line_check_tre_expiry_date: string | null
          line_check_tre_issue_date: string | null
          line_check_tre_number: string | null
          line_check_tri_320_expiry_date: string | null
          line_check_tri_320_issue_date: string | null
          line_check_tri_320_number: string | null
          line_check_tri_330_expiry_date: string | null
          line_check_tri_330_issue_date: string | null
          line_check_tri_330_number: string | null
          pog_expiry_date: string | null
          pog_issue_date: string | null
          pog_number: string | null
          position: string | null
          preflight_expiry_date: string | null
          preflight_issue_date: string | null
          preflight_number: string | null
          sim_check_320_expiry_date: string | null
          sim_check_320_issue_date: string | null
          sim_check_320_number: string | null
          sim_check_330_expiry_date: string | null
          sim_check_330_issue_date: string | null
          sim_check_330_number: string | null
          sim_check_expiry_date: string | null
          sim_check_issue_date: string | null
          sim_check_number: string | null
          sim_check_sfi_expiry_date: string | null
          sim_check_sfi_issue_date: string | null
          sim_check_sfi_number: string | null
          sort_order: number | null
          subp_expiry_date: string | null
          subp_issue_date: string | null
          subp_number: string | null
          tab_number: string | null
          updated_at: string
          upload_id: string | null
          validation_expiry_date: string | null
          validation_issue_date: string | null
          visa_china_expiry_date: string | null
          visa_china_issue_date: string | null
          visa_china_number: string | null
          visa_expiry_date: string | null
          visa_india_expiry_date: string | null
          visa_india_issue_date: string | null
          visa_india_number: string | null
          visa_issue_date: string | null
          visa_korea_expiry_date: string | null
          visa_korea_issue_date: string | null
          visa_korea_number: string | null
          visa_number: string | null
          visa_uk_expiry_date: string | null
          visa_uk_issue_date: string | null
          visa_uk_number: string | null
          visa_usa_expiry_date: string | null
          visa_usa_issue_date: string | null
          visa_usa_number: string | null
          vlek_ros_expiry_date: string | null
          vlek_ros_issue_date: string | null
          vlek_ros_number: string | null
          vlek_uzb_expiry_date: string | null
          vlek_uzb_issue_date: string | null
          vlek_uzb_number: string | null
        }
        Insert: {
          ab_expiry_date?: string | null
          ab_issue_date?: string | null
          ab_number?: string | null
          access_password?: string | null
          asp_land_320_expiry_date?: string | null
          asp_land_320_issue_date?: string | null
          asp_land_320_number?: string | null
          asp_land_330_expiry_date?: string | null
          asp_land_330_issue_date?: string | null
          asp_land_330_number?: string | null
          asp_land_expiry_date?: string | null
          asp_land_issue_date?: string | null
          asp_land_number?: string | null
          asp_water_expiry_date?: string | null
          asp_water_issue_date?: string | null
          asp_water_number?: string | null
          auth_user_id?: string | null
          certificate_expiry_date?: string | null
          certificate_id?: string | null
          certificate_issue_date?: string | null
          created_at?: string
          crm_expiry_date?: string | null
          crm_issue_date?: string | null
          crm_number?: string | null
          email?: string | null
          english_expiry_date?: string | null
          english_issue_date?: string | null
          english_level?: string | null
          full_name: string
          hire_date?: string | null
          id?: string
          id_card_expiry_date?: string | null
          id_card_issue_date?: string | null
          id_card_number?: string | null
          keta_expiry_date?: string | null
          keta_issue_date?: string | null
          keta_number?: string | null
          kpk_instr_expiry_date?: string | null
          kpk_instr_issue_date?: string | null
          kpk_instr_number?: string | null
          kpk_ls_320_expiry_date?: string | null
          kpk_ls_320_issue_date?: string | null
          kpk_ls_320_number?: string | null
          kpk_ls_330_expiry_date?: string | null
          kpk_ls_330_issue_date?: string | null
          kpk_ls_330_number?: string | null
          kpk_ls_expiry_date?: string | null
          kpk_ls_issue_date?: string | null
          kpk_ls_number?: string | null
          kpk_ls_uzb_320_expiry_date?: string | null
          kpk_ls_uzb_320_issue_date?: string | null
          kpk_ls_uzb_320_number?: string | null
          kpk_ls_uzb_330_expiry_date?: string | null
          kpk_ls_uzb_330_issue_date?: string | null
          kpk_ls_uzb_330_number?: string | null
          kpk_ls_uzb_expiry_date?: string | null
          kpk_ls_uzb_issue_date?: string | null
          kpk_ls_uzb_number?: string | null
          line_check_320_expiry_date?: string | null
          line_check_320_issue_date?: string | null
          line_check_320_number?: string | null
          line_check_330_expiry_date?: string | null
          line_check_330_issue_date?: string | null
          line_check_330_number?: string | null
          line_check_757_expiry_date?: string | null
          line_check_757_issue_date?: string | null
          line_check_757_number?: string | null
          line_check_767_expiry_date?: string | null
          line_check_767_issue_date?: string | null
          line_check_767_number?: string | null
          line_check_inst_757_expiry_date?: string | null
          line_check_inst_757_issue_date?: string | null
          line_check_inst_757_number?: string | null
          line_check_inst_767_expiry_date?: string | null
          line_check_inst_767_issue_date?: string | null
          line_check_inst_767_number?: string | null
          line_check_spv_320_expiry_date?: string | null
          line_check_spv_320_issue_date?: string | null
          line_check_spv_320_number?: string | null
          line_check_spv_330_expiry_date?: string | null
          line_check_spv_330_issue_date?: string | null
          line_check_spv_330_number?: string | null
          line_check_spv_expiry_date?: string | null
          line_check_spv_issue_date?: string | null
          line_check_spv_number?: string | null
          line_check_tre_expiry_date?: string | null
          line_check_tre_issue_date?: string | null
          line_check_tre_number?: string | null
          line_check_tri_320_expiry_date?: string | null
          line_check_tri_320_issue_date?: string | null
          line_check_tri_320_number?: string | null
          line_check_tri_330_expiry_date?: string | null
          line_check_tri_330_issue_date?: string | null
          line_check_tri_330_number?: string | null
          pog_expiry_date?: string | null
          pog_issue_date?: string | null
          pog_number?: string | null
          position?: string | null
          preflight_expiry_date?: string | null
          preflight_issue_date?: string | null
          preflight_number?: string | null
          sim_check_320_expiry_date?: string | null
          sim_check_320_issue_date?: string | null
          sim_check_320_number?: string | null
          sim_check_330_expiry_date?: string | null
          sim_check_330_issue_date?: string | null
          sim_check_330_number?: string | null
          sim_check_expiry_date?: string | null
          sim_check_issue_date?: string | null
          sim_check_number?: string | null
          sim_check_sfi_expiry_date?: string | null
          sim_check_sfi_issue_date?: string | null
          sim_check_sfi_number?: string | null
          sort_order?: number | null
          subp_expiry_date?: string | null
          subp_issue_date?: string | null
          subp_number?: string | null
          tab_number?: string | null
          updated_at?: string
          upload_id?: string | null
          validation_expiry_date?: string | null
          validation_issue_date?: string | null
          visa_china_expiry_date?: string | null
          visa_china_issue_date?: string | null
          visa_china_number?: string | null
          visa_expiry_date?: string | null
          visa_india_expiry_date?: string | null
          visa_india_issue_date?: string | null
          visa_india_number?: string | null
          visa_issue_date?: string | null
          visa_korea_expiry_date?: string | null
          visa_korea_issue_date?: string | null
          visa_korea_number?: string | null
          visa_number?: string | null
          visa_uk_expiry_date?: string | null
          visa_uk_issue_date?: string | null
          visa_uk_number?: string | null
          visa_usa_expiry_date?: string | null
          visa_usa_issue_date?: string | null
          visa_usa_number?: string | null
          vlek_ros_expiry_date?: string | null
          vlek_ros_issue_date?: string | null
          vlek_ros_number?: string | null
          vlek_uzb_expiry_date?: string | null
          vlek_uzb_issue_date?: string | null
          vlek_uzb_number?: string | null
        }
        Update: {
          ab_expiry_date?: string | null
          ab_issue_date?: string | null
          ab_number?: string | null
          access_password?: string | null
          asp_land_320_expiry_date?: string | null
          asp_land_320_issue_date?: string | null
          asp_land_320_number?: string | null
          asp_land_330_expiry_date?: string | null
          asp_land_330_issue_date?: string | null
          asp_land_330_number?: string | null
          asp_land_expiry_date?: string | null
          asp_land_issue_date?: string | null
          asp_land_number?: string | null
          asp_water_expiry_date?: string | null
          asp_water_issue_date?: string | null
          asp_water_number?: string | null
          auth_user_id?: string | null
          certificate_expiry_date?: string | null
          certificate_id?: string | null
          certificate_issue_date?: string | null
          created_at?: string
          crm_expiry_date?: string | null
          crm_issue_date?: string | null
          crm_number?: string | null
          email?: string | null
          english_expiry_date?: string | null
          english_issue_date?: string | null
          english_level?: string | null
          full_name?: string
          hire_date?: string | null
          id?: string
          id_card_expiry_date?: string | null
          id_card_issue_date?: string | null
          id_card_number?: string | null
          keta_expiry_date?: string | null
          keta_issue_date?: string | null
          keta_number?: string | null
          kpk_instr_expiry_date?: string | null
          kpk_instr_issue_date?: string | null
          kpk_instr_number?: string | null
          kpk_ls_320_expiry_date?: string | null
          kpk_ls_320_issue_date?: string | null
          kpk_ls_320_number?: string | null
          kpk_ls_330_expiry_date?: string | null
          kpk_ls_330_issue_date?: string | null
          kpk_ls_330_number?: string | null
          kpk_ls_expiry_date?: string | null
          kpk_ls_issue_date?: string | null
          kpk_ls_number?: string | null
          kpk_ls_uzb_320_expiry_date?: string | null
          kpk_ls_uzb_320_issue_date?: string | null
          kpk_ls_uzb_320_number?: string | null
          kpk_ls_uzb_330_expiry_date?: string | null
          kpk_ls_uzb_330_issue_date?: string | null
          kpk_ls_uzb_330_number?: string | null
          kpk_ls_uzb_expiry_date?: string | null
          kpk_ls_uzb_issue_date?: string | null
          kpk_ls_uzb_number?: string | null
          line_check_320_expiry_date?: string | null
          line_check_320_issue_date?: string | null
          line_check_320_number?: string | null
          line_check_330_expiry_date?: string | null
          line_check_330_issue_date?: string | null
          line_check_330_number?: string | null
          line_check_757_expiry_date?: string | null
          line_check_757_issue_date?: string | null
          line_check_757_number?: string | null
          line_check_767_expiry_date?: string | null
          line_check_767_issue_date?: string | null
          line_check_767_number?: string | null
          line_check_inst_757_expiry_date?: string | null
          line_check_inst_757_issue_date?: string | null
          line_check_inst_757_number?: string | null
          line_check_inst_767_expiry_date?: string | null
          line_check_inst_767_issue_date?: string | null
          line_check_inst_767_number?: string | null
          line_check_spv_320_expiry_date?: string | null
          line_check_spv_320_issue_date?: string | null
          line_check_spv_320_number?: string | null
          line_check_spv_330_expiry_date?: string | null
          line_check_spv_330_issue_date?: string | null
          line_check_spv_330_number?: string | null
          line_check_spv_expiry_date?: string | null
          line_check_spv_issue_date?: string | null
          line_check_spv_number?: string | null
          line_check_tre_expiry_date?: string | null
          line_check_tre_issue_date?: string | null
          line_check_tre_number?: string | null
          line_check_tri_320_expiry_date?: string | null
          line_check_tri_320_issue_date?: string | null
          line_check_tri_320_number?: string | null
          line_check_tri_330_expiry_date?: string | null
          line_check_tri_330_issue_date?: string | null
          line_check_tri_330_number?: string | null
          pog_expiry_date?: string | null
          pog_issue_date?: string | null
          pog_number?: string | null
          position?: string | null
          preflight_expiry_date?: string | null
          preflight_issue_date?: string | null
          preflight_number?: string | null
          sim_check_320_expiry_date?: string | null
          sim_check_320_issue_date?: string | null
          sim_check_320_number?: string | null
          sim_check_330_expiry_date?: string | null
          sim_check_330_issue_date?: string | null
          sim_check_330_number?: string | null
          sim_check_expiry_date?: string | null
          sim_check_issue_date?: string | null
          sim_check_number?: string | null
          sim_check_sfi_expiry_date?: string | null
          sim_check_sfi_issue_date?: string | null
          sim_check_sfi_number?: string | null
          sort_order?: number | null
          subp_expiry_date?: string | null
          subp_issue_date?: string | null
          subp_number?: string | null
          tab_number?: string | null
          updated_at?: string
          upload_id?: string | null
          validation_expiry_date?: string | null
          validation_issue_date?: string | null
          visa_china_expiry_date?: string | null
          visa_china_issue_date?: string | null
          visa_china_number?: string | null
          visa_expiry_date?: string | null
          visa_india_expiry_date?: string | null
          visa_india_issue_date?: string | null
          visa_india_number?: string | null
          visa_issue_date?: string | null
          visa_korea_expiry_date?: string | null
          visa_korea_issue_date?: string | null
          visa_korea_number?: string | null
          visa_number?: string | null
          visa_uk_expiry_date?: string | null
          visa_uk_issue_date?: string | null
          visa_uk_number?: string | null
          visa_usa_expiry_date?: string | null
          visa_usa_issue_date?: string | null
          visa_usa_number?: string | null
          vlek_ros_expiry_date?: string | null
          vlek_ros_issue_date?: string | null
          vlek_ros_number?: string | null
          vlek_uzb_expiry_date?: string | null
          vlek_uzb_issue_date?: string | null
          vlek_uzb_number?: string | null
        }
        Relationships: []
      }
      pilots: {
        Row: {
          aircraft_type: string
          base: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          position: string
          updated_at: string
          vacation_days_total: number
        }
        Insert: {
          aircraft_type?: string
          base?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          position?: string
          updated_at?: string
          vacation_days_total?: number
        }
        Update: {
          aircraft_type?: string
          base?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          position?: string
          updated_at?: string
          vacation_days_total?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          active: boolean
          aircraft_type: string | null
          base_location: string | null
          created_at: string
          custom_role_id: string | null
          custom_role_name: string | null
          department: string | null
          email: string | null
          employee_number: string | null
          first_name: string | null
          full_name: string | null
          id: string
          last_name: string | null
          module_access: string[]
          position: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          aircraft_type?: string | null
          base_location?: string | null
          created_at?: string
          custom_role_id?: string | null
          custom_role_name?: string | null
          department?: string | null
          email?: string | null
          employee_number?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string
          last_name?: string | null
          module_access?: string[]
          position?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          aircraft_type?: string | null
          base_location?: string | null
          created_at?: string
          custom_role_id?: string | null
          custom_role_name?: string | null
          department?: string | null
          email?: string | null
          employee_number?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string
          last_name?: string | null
          module_access?: string[]
          position?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_custom_role_id_fkey"
            columns: ["custom_role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      signature_audit_log: {
        Row: {
          actor_email: string | null
          actor_name: string | null
          actor_role: string | null
          created_at: string
          document_hash: string | null
          event_type: string
          id: string
          ip_address: string | null
          meta: Json
          request_id: string
          user_agent: string | null
        }
        Insert: {
          actor_email?: string | null
          actor_name?: string | null
          actor_role?: string | null
          created_at?: string
          document_hash?: string | null
          event_type: string
          id?: string
          ip_address?: string | null
          meta?: Json
          request_id: string
          user_agent?: string | null
        }
        Update: {
          actor_email?: string | null
          actor_name?: string | null
          actor_role?: string | null
          created_at?: string
          document_hash?: string | null
          event_type?: string
          id?: string
          ip_address?: string | null
          meta?: Json
          request_id?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      test_assignments: {
        Row: {
          allowed_attempts: number
          assigned_date: string
          assigned_to_id: string
          assigned_to_name: string | null
          assigned_to_type: string
          comment: string | null
          created_at: string
          due_date: string | null
          id: string
          required: boolean
          retake_allowed: boolean
          test_id: string
        }
        Insert: {
          allowed_attempts?: number
          assigned_date?: string
          assigned_to_id: string
          assigned_to_name?: string | null
          assigned_to_type: string
          comment?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          required?: boolean
          retake_allowed?: boolean
          test_id: string
        }
        Update: {
          allowed_attempts?: number
          assigned_date?: string
          assigned_to_id?: string
          assigned_to_name?: string | null
          assigned_to_type?: string
          comment?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          required?: boolean
          retake_allowed?: boolean
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_assignments_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      test_attempts: {
        Row: {
          assignment_id: string | null
          attempt_no: number
          created_at: string
          duration_minutes: number | null
          id: string
          passed: boolean | null
          percentage: number | null
          review_comment: string | null
          reviewed_by: string | null
          score: number | null
          started_at: string
          submitted_at: string | null
          test_id: string
          user_id: string | null
          user_name: string
        }
        Insert: {
          assignment_id?: string | null
          attempt_no?: number
          created_at?: string
          duration_minutes?: number | null
          id?: string
          passed?: boolean | null
          percentage?: number | null
          review_comment?: string | null
          reviewed_by?: string | null
          score?: number | null
          started_at?: string
          submitted_at?: string | null
          test_id: string
          user_id?: string | null
          user_name: string
        }
        Update: {
          assignment_id?: string | null
          attempt_no?: number
          created_at?: string
          duration_minutes?: number | null
          id?: string
          passed?: boolean | null
          percentage?: number | null
          review_comment?: string | null
          reviewed_by?: string | null
          score?: number | null
          started_at?: string
          submitted_at?: string | null
          test_id?: string
          user_id?: string | null
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_attempts_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "test_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_attempts_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      test_questions: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          difficulty_level: string
          explanation: string | null
          id: string
          options: Json
          order_no: number
          question_text: string
          question_type: string
          score_weight: number
          test_id: string
        }
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          difficulty_level?: string
          explanation?: string | null
          id?: string
          options?: Json
          order_no?: number
          question_text: string
          question_type?: string
          score_weight?: number
          test_id: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          difficulty_level?: string
          explanation?: string | null
          id?: string
          options?: Json
          order_no?: number
          question_text?: string
          question_type?: string
          score_weight?: number
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_questions_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      tests: {
        Row: {
          active: boolean
          aircraft_type: string
          category: string
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          language: string
          max_attempts: number
          pass_score: number
          program_id: string | null
          requires_proctoring: boolean
          self_study_available: boolean
          shuffle_answers: boolean
          shuffle_questions: boolean
          status: string
          time_limit_minutes: number
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          aircraft_type?: string
          category?: string
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          language?: string
          max_attempts?: number
          pass_score?: number
          program_id?: string | null
          requires_proctoring?: boolean
          self_study_available?: boolean
          shuffle_answers?: boolean
          shuffle_questions?: boolean
          status?: string
          time_limit_minutes?: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          aircraft_type?: string
          category?: string
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          language?: string
          max_attempts?: number
          pass_score?: number
          program_id?: string | null
          requires_proctoring?: boolean
          self_study_available?: boolean
          shuffle_answers?: boolean
          shuffle_questions?: boolean
          status?: string
          time_limit_minutes?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vacation_records: {
        Row: {
          category: string
          created_at: string
          days: number | null
          end_date: string | null
          full_name: string
          id: string
          note: string | null
          position: string | null
          start_date: string | null
          tab_number: string | null
          upload_id: string | null
          vacation_type: string
          year: number
        }
        Insert: {
          category: string
          created_at?: string
          days?: number | null
          end_date?: string | null
          full_name: string
          id?: string
          note?: string | null
          position?: string | null
          start_date?: string | null
          tab_number?: string | null
          upload_id?: string | null
          vacation_type: string
          year: number
        }
        Update: {
          category?: string
          created_at?: string
          days?: number | null
          end_date?: string | null
          full_name?: string
          id?: string
          note?: string | null
          position?: string | null
          start_date?: string | null
          tab_number?: string | null
          upload_id?: string | null
          vacation_type?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "vacation_records_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "vacation_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      vacation_requests: {
        Row: {
          created_at: string
          days_count: number
          end_date: string
          id: string
          is_flexible: boolean
          is_main_part: boolean
          pilot_aircraft_type: string
          pilot_id: string | null
          pilot_name: string
          pilot_position: string
          reason: string | null
          start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          days_count: number
          end_date: string
          id?: string
          is_flexible?: boolean
          is_main_part?: boolean
          pilot_aircraft_type: string
          pilot_id?: string | null
          pilot_name: string
          pilot_position: string
          reason?: string | null
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          days_count?: number
          end_date?: string
          id?: string
          is_flexible?: boolean
          is_main_part?: boolean
          pilot_aircraft_type?: string
          pilot_id?: string | null
          pilot_name?: string
          pilot_position?: string
          reason?: string | null
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vacation_requests_pilot_id_fkey"
            columns: ["pilot_id"]
            isOneToOne: false
            referencedRelation: "pilots"
            referencedColumns: ["id"]
          },
        ]
      }
      vacation_uploads: {
        Row: {
          category: string
          file_name: string
          id: string
          records_count: number
          uploaded_at: string
          vacation_type: string
          year: number
        }
        Insert: {
          category: string
          file_name: string
          id?: string
          records_count?: number
          uploaded_at?: string
          vacation_type: string
          year: number
        }
        Update: {
          category?: string
          file_name?: string
          id?: string
          records_count?: number
          uploaded_at?: string
          vacation_type?: string
          year?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "methodologist" | "instructor" | "cadet" | "auditor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "methodologist", "instructor", "cadet", "auditor"],
    },
  },
} as const
