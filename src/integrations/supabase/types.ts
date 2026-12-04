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
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      attendance_events: {
        Row: {
          created_at: string | null
          created_by: string | null
          day_index: number | null
          dcg_id: string | null
          description: string | null
          event_date: string
          id: string
          name: string
          parent_event_id: string | null
          region_id: string | null
          source_event_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          day_index?: number | null
          dcg_id?: string | null
          description?: string | null
          event_date: string
          id?: string
          name: string
          parent_event_id?: string | null
          region_id?: string | null
          source_event_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          day_index?: number | null
          dcg_id?: string | null
          description?: string | null
          event_date?: string
          id?: string
          name?: string
          parent_event_id?: string | null
          region_id?: string | null
          source_event_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_events_dcg_id_fkey"
            columns: ["dcg_id"]
            isOneToOne: false
            referencedRelation: "dcgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_parent_event_id_fkey"
            columns: ["parent_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_events_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          event_id: string
          id: string
          is_present: boolean | null
          member_id: string
          recorded_at: string | null
          recorded_by: string | null
        }
        ComputedFields: never
        Insert: {
          event_id: string
          id?: string
          is_present?: boolean | null
          member_id: string
          recorded_at?: string | null
          recorded_by?: string | null
        }
        Update: {
          event_id?: string
          id?: string
          is_present?: boolean | null
          member_id?: string
          recorded_at?: string | null
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "attendance_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      backfill_auth_users_report: {
        Row: {
          action: string
          email: string | null
          id: string
          note: string | null
          profile_id: string | null
          run_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          email?: string | null
          id?: string
          note?: string | null
          profile_id?: string | null
          run_at?: string
        }
        Update: {
          action?: string
          email?: string | null
          id?: string
          note?: string | null
          profile_id?: string | null
          run_at?: string
        }
        Relationships: []
      }
      bible_books: {
        Row: {
          abbreviation: string
          book_number: number
          chapters_count: number
          created_at: string | null
          id: string
          name: string
          name_fr: string | null
          testament: string
        }
        ComputedFields: never
        Insert: {
          abbreviation: string
          book_number: number
          chapters_count: number
          created_at?: string | null
          id?: string
          name: string
          name_fr?: string | null
          testament: string
        }
        Update: {
          abbreviation?: string
          book_number?: number
          chapters_count?: number
          created_at?: string | null
          id?: string
          name?: string
          name_fr?: string | null
          testament?: string
        }
        Relationships: []
      }
      bible_verses: {
        Row: {
          book_number: number
          chapter: number
          created_at: string | null
          id: string
          text: string
          verse: number
          version_id: string
        }
        ComputedFields: never
        Insert: {
          book_number: number
          chapter: number
          created_at?: string | null
          id?: string
          text: string
          verse: number
          version_id: string
        }
        Update: {
          book_number?: number
          chapter?: number
          created_at?: string | null
          id?: string
          text?: string
          verse?: number
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bible_verses_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "bible_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      bible_versions: {
        Row: {
          api_id: string | null
          code: string
          copyright_info: string | null
          created_at: string | null
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          is_stored: boolean
          language: string
          name: string
        }
        ComputedFields: never
        Insert: {
          api_id?: string | null
          code: string
          copyright_info?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_stored?: boolean
          language?: string
          name: string
        }
        Update: {
          api_id?: string | null
          code?: string
          copyright_info?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_stored?: boolean
          language?: string
          name?: string
        }
        Relationships: []
      }
      certificate_templates: {
        Row: {
          additional_fields: Json | null
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          name_position: Json | null
          output_type: string
          qr_position: Json | null
          region_id: string | null
          template_name: string
          template_type: string
          template_url: string
        }
        ComputedFields: never
        Insert: {
          additional_fields?: Json | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name_position?: Json | null
          output_type?: string
          qr_position?: Json | null
          region_id?: string | null
          template_name: string
          template_type: string
          template_url: string
        }
        Update: {
          additional_fields?: Json | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          name_position?: Json | null
          output_type?: string
          qr_position?: Json | null
          region_id?: string | null
          template_name?: string
          template_type?: string
          template_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificate_templates_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          certificate_number: string
          certificate_type: string
          certificate_url: string
          created_at: string | null
          email_delivery_details: Json | null
          email_last_status_update: string | null
          email_sent_at: string | null
          email_status:
            | Database["public"]["Enums"]["email_delivery_status"]
            | null
          event_date: string | null
          event_name: string | null
          id: string
          is_active: boolean | null
          issued_by: string | null
          issued_date: string
          member_id: string | null
          output_type: string
          pre_registration_id: string | null
          qr_code_data: string | null
          recipient_email: string | null
          recipient_name: string
          region_id: string
          resend_email_id: string | null
          updated_at: string | null
          verification_code: string
        }
        ComputedFields: never
        Insert: {
          certificate_number: string
          certificate_type: string
          certificate_url: string
          created_at?: string | null
          email_delivery_details?: Json | null
          email_last_status_update?: string | null
          email_sent_at?: string | null
          email_status?:
            | Database["public"]["Enums"]["email_delivery_status"]
            | null
          event_date?: string | null
          event_name?: string | null
          id?: string
          is_active?: boolean | null
          issued_by?: string | null
          issued_date?: string
          member_id?: string | null
          output_type?: string
          pre_registration_id?: string | null
          qr_code_data?: string | null
          recipient_email?: string | null
          recipient_name: string
          region_id: string
          resend_email_id?: string | null
          updated_at?: string | null
          verification_code: string
        }
        Update: {
          certificate_number?: string
          certificate_type?: string
          certificate_url?: string
          created_at?: string | null
          email_delivery_details?: Json | null
          email_last_status_update?: string | null
          email_sent_at?: string | null
          email_status?:
            | Database["public"]["Enums"]["email_delivery_status"]
            | null
          event_date?: string | null
          event_name?: string | null
          id?: string
          is_active?: boolean | null
          issued_by?: string | null
          issued_date?: string
          member_id?: string | null
          output_type?: string
          pre_registration_id?: string | null
          qr_code_data?: string | null
          recipient_email?: string | null
          recipient_name?: string
          region_id?: string
          resend_email_id?: string | null
          updated_at?: string | null
          verification_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_pre_registration_id_fkey"
            columns: ["pre_registration_id"]
            isOneToOne: false
            referencedRelation: "event_pre_registrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_templates: {
        Row: {
          category: string | null
          content: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          region_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          region_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          region_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_templates_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      communications: {
        Row: {
          audience: string
          channels: string[]
          content: string
          created_at: string
          created_by: string | null
          id: string
          message_type:
            | Database["public"]["Enums"]["communication_message_type"]
            | null
          region_id: string
          scheduled_for: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["communication_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          channels: string[]
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          message_type?:
            | Database["public"]["Enums"]["communication_message_type"]
            | null
          region_id: string
          scheduled_for?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["communication_status"]
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          channels?: string[]
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          message_type?:
            | Database["public"]["Enums"]["communication_message_type"]
            | null
          region_id?: string
          scheduled_for?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["communication_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communications_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      currencies: {
        Row: {
          code: string
          created_at: string | null
          created_by: string | null
          decimal_places: number | null
          id: string
          is_active: boolean | null
          name: string
          symbol: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          created_by?: string | null
          decimal_places?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          symbol: string
          updated_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          created_by?: string | null
          decimal_places?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          symbol?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      dcg_members: {
        Row: {
          created_at: string
          dcg_id: string
          id: string
          is_active: boolean
          joined_date: string
          member_id: string
          role: Database["public"]["Enums"]["dcg_member_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dcg_id: string
          id?: string
          is_active?: boolean
          joined_date?: string
          member_id: string
          role?: Database["public"]["Enums"]["dcg_member_role"]
        }
        Update: {
          created_at?: string
          dcg_id?: string
          id?: string
          is_active?: boolean
          joined_date?: string
          member_id?: string
          role?: Database["public"]["Enums"]["dcg_member_role"]
        }
        Relationships: [
          {
            foreignKeyName: "dcg_members_dcg_id_fkey"
            columns: ["dcg_id"]
            isOneToOne: false
            referencedRelation: "dcgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dcg_members_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      dcg_user_sessions: {
        Row: {
          created_at: string | null
          dcg_id: string
          id: string
          is_active: boolean | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dcg_id: string
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          dcg_id?: string
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dcg_user_sessions_dcg_id_fkey"
            columns: ["dcg_id"]
            isOneToOne: false
            referencedRelation: "dcgs"
            referencedColumns: ["id"]
          },
        ]
      }
      dcgs: {
        Row: {
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          leader_id: string | null
          location: string | null
          meeting_day: string | null
          meeting_time: string | null
          name: string
          region_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          leader_id?: string | null
          location?: string | null
          meeting_day?: string | null
          meeting_time?: string | null
          name: string
          region_id: string
          updated_at?: string
        }
        Update: {
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          leader_id?: string | null
          location?: string | null
          meeting_day?: string | null
          meeting_time?: string | null
          name?: string
          region_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dcgs_leader_id_fkey"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dcgs_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      discipleship_progress: {
        Row: {
          achieved_date: string | null
          created_at: string | null
          id: string
          milestone: Database["public"]["Enums"]["discipleship_milestone"]
          notes: string | null
          recorded_by: string | null
          relationship_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_date?: string | null
          created_at?: string | null
          id?: string
          milestone: Database["public"]["Enums"]["discipleship_milestone"]
          notes?: string | null
          recorded_by?: string | null
          relationship_id: string
        }
        Update: {
          achieved_date?: string | null
          created_at?: string | null
          id?: string
          milestone?: Database["public"]["Enums"]["discipleship_milestone"]
          notes?: string | null
          recorded_by?: string | null
          relationship_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discipleship_progress_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discipleship_progress_relationship_id_fkey"
            columns: ["relationship_id"]
            isOneToOne: false
            referencedRelation: "discipleship_relationships"
            referencedColumns: ["id"]
          },
        ]
      }
      discipleship_relationships: {
        Row: {
          created_at: string | null
          disciple_id: string
          end_date: string | null
          id: string
          mentor_id: string
          notes: string | null
          region_id: string
          start_date: string | null
          status: Database["public"]["Enums"]["discipleship_status"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          disciple_id: string
          end_date?: string | null
          id?: string
          mentor_id: string
          notes?: string | null
          region_id: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["discipleship_status"] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          disciple_id?: string
          end_date?: string | null
          id?: string
          mentor_id?: string
          notes?: string | null
          region_id?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["discipleship_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discipleship_relationships_disciple_id_fkey"
            columns: ["disciple_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discipleship_relationships_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discipleship_relationships_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      donors: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          email: string | null
          first_name: string
          id: string
          last_name: string
          notes: string | null
          phone: string | null
          region_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          first_name: string
          id?: string
          last_name: string
          notes?: string | null
          phone?: string | null
          region_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string
          notes?: string | null
          phone?: string | null
          region_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_faqs: {
        Row: {
          answer: string
          answer_fr: string | null
          created_at: string | null
          display_order: number | null
          event_id: string
          id: string
          question: string
          question_fr: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          answer_fr?: string | null
          created_at?: string | null
          display_order?: number | null
          event_id: string
          id?: string
          question: string
          question_fr?: string | null
          updated_at?: string | null
        }
        Update: {
          answer?: string
          answer_fr?: string | null
          created_at?: string | null
          display_order?: number | null
          event_id?: string
          id?: string
          question?: string
          question_fr?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_faqs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_feedback: {
        Row: {
          challenges: string | null
          children_management_rating: number | null
          communication_rating: number | null
          created_at: string
          enjoyed_most: string[]
          enjoyed_most_other: string | null
          event_id: string
          fellowship: string | null
          first_time_attending: boolean | null
          food_rating: number | null
          future_topics: string | null
          id: string
          impactful_sessions: string | null
          kids_attended: boolean | null
          kids_care_rating: number | null
          kids_comprehension_rating: number | null
          kids_daily_attendance: string | null
          kids_meals_rating: number | null
          kids_remarks: string | null
          lodging_rating: number | null
          member_id: string | null
          overall_rating: number | null
          profile_id: string | null
          schedule_feedback: string | null
          submitted_at: string
          suggestions: string | null
          teaching_impact: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          challenges?: string | null
          children_management_rating?: number | null
          communication_rating?: number | null
          created_at?: string
          enjoyed_most?: string[]
          enjoyed_most_other?: string | null
          event_id: string
          fellowship?: string | null
          first_time_attending?: boolean | null
          food_rating?: number | null
          future_topics?: string | null
          id?: string
          impactful_sessions?: string | null
          kids_attended?: boolean | null
          kids_care_rating?: number | null
          kids_comprehension_rating?: number | null
          kids_daily_attendance?: string | null
          kids_meals_rating?: number | null
          kids_remarks?: string | null
          lodging_rating?: number | null
          member_id?: string | null
          overall_rating?: number | null
          profile_id?: string | null
          schedule_feedback?: string | null
          submitted_at?: string
          suggestions?: string | null
          teaching_impact?: string | null
          updated_at?: string
        }
        Update: {
          challenges?: string | null
          children_management_rating?: number | null
          communication_rating?: number | null
          created_at?: string
          enjoyed_most?: string[]
          enjoyed_most_other?: string | null
          event_id?: string
          fellowship?: string | null
          first_time_attending?: boolean | null
          food_rating?: number | null
          future_topics?: string | null
          id?: string
          impactful_sessions?: string | null
          kids_attended?: boolean | null
          kids_care_rating?: number | null
          kids_comprehension_rating?: number | null
          kids_daily_attendance?: string | null
          kids_meals_rating?: number | null
          kids_remarks?: string | null
          lodging_rating?: number | null
          member_id?: string | null
          overall_rating?: number | null
          profile_id?: string | null
          schedule_feedback?: string | null
          submitted_at?: string
          suggestions?: string | null
          teaching_impact?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_feedback_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_feedback_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_feedback_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_images: {
        Row: {
          created_at: string | null
          display_order: number | null
          event_id: string
          id: string
          image_url: string
          image_url_fr: string | null
          is_hero_image: boolean | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          event_id: string
          id?: string
          image_url: string
          image_url_fr?: string | null
          is_hero_image?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          event_id?: string
          id?: string
          image_url?: string
          image_url_fr?: string | null
          is_hero_image?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_images_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_pre_registrations: {
        Row: {
          arrival_date: string | null
          attending_with_family: boolean
          created_at: string
          departure_date: string | null
          dietary_notes: string | null
          email: string
          event_id: string
          fee_is_group: boolean
          fee_paid_at: string | null
          fee_payment_method: string | null
          fee_payment_reference: string | null
          fee_status: string
          financial_transaction_id: string | null
          group_id: string | null
          has_children: boolean
          id: string
          is_primary: boolean
          lodging_party_size: number | null
          meal_preferences: string[] | null
          member_id: string
          needs_lodging: boolean
          phone: string | null
          pledge_amount: number | null
          pledge_currency_code: string | null
          pledge_status: string | null
          registration_fee_amount: number | null
          registration_fee_category: string | null
          registration_type: string
        }
        ComputedFields: never
        Insert: {
          arrival_date?: string | null
          attending_with_family?: boolean
          created_at?: string
          departure_date?: string | null
          dietary_notes?: string | null
          email: string
          event_id: string
          fee_is_group?: boolean
          fee_paid_at?: string | null
          fee_payment_method?: string | null
          fee_payment_reference?: string | null
          fee_status?: string
          financial_transaction_id?: string | null
          group_id?: string | null
          has_children?: boolean
          id?: string
          is_primary?: boolean
          lodging_party_size?: number | null
          meal_preferences?: string[] | null
          member_id: string
          needs_lodging?: boolean
          phone?: string | null
          pledge_amount?: number | null
          pledge_currency_code?: string | null
          pledge_status?: string | null
          registration_fee_amount?: number | null
          registration_fee_category?: string | null
          registration_type: string
        }
        Update: {
          arrival_date?: string | null
          attending_with_family?: boolean
          created_at?: string
          departure_date?: string | null
          dietary_notes?: string | null
          email?: string
          event_id?: string
          fee_is_group?: boolean
          fee_paid_at?: string | null
          fee_payment_method?: string | null
          fee_payment_reference?: string | null
          fee_status?: string
          financial_transaction_id?: string | null
          group_id?: string | null
          has_children?: boolean
          id?: string
          is_primary?: boolean
          lodging_party_size?: number | null
          meal_preferences?: string[] | null
          member_id?: string
          needs_lodging?: boolean
          phone?: string | null
          pledge_amount?: number | null
          pledge_currency_code?: string | null
          pledge_status?: string | null
          registration_fee_amount?: number | null
          registration_fee_category?: string | null
          registration_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_pre_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_pre_registrations_financial_transaction_id_fkey"
            columns: ["financial_transaction_id"]
            isOneToOne: false
            referencedRelation: "financial_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_pre_registrations_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      event_recurrence_rules: {
        Row: {
          created_at: string
          created_by: string | null
          days_of_week: number[]
          dcg_id: string | null
          duration_minutes: number
          end_date: string | null
          frequency: string
          id: string
          interval_count: number
          is_active: boolean
          last_generated_until: string | null
          lead_time_days: number
          name: string
          region_id: string | null
          start_time: string
          template_event_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          days_of_week?: number[]
          dcg_id?: string | null
          duration_minutes?: number
          end_date?: string | null
          frequency?: string
          id?: string
          interval_count?: number
          is_active?: boolean
          last_generated_until?: string | null
          lead_time_days?: number
          name: string
          region_id?: string | null
          start_time?: string
          template_event_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          days_of_week?: number[]
          dcg_id?: string | null
          duration_minutes?: number
          end_date?: string | null
          frequency?: string
          id?: string
          interval_count?: number
          is_active?: boolean
          last_generated_until?: string | null
          lead_time_days?: number
          name?: string
          region_id?: string | null
          start_time?: string
          template_event_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_recurrence_rules_dcg_id_fkey"
            columns: ["dcg_id"]
            isOneToOne: false
            referencedRelation: "dcgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_recurrence_rules_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_recurrence_rules_template_event_id_fkey"
            columns: ["template_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_registration_fees: {
        Row: {
          amount: number
          category: string
          created_at: string
          currency_code: string | null
          event_id: string
          id: string
          label: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category: string
          created_at?: string
          currency_code?: string | null
          event_id: string
          id?: string
          label?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          currency_code?: string | null
          event_id?: string
          id?: string
          label?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registration_fees_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "event_registration_fees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_slug_history: {
        Row: {
          changed_at: string | null
          changed_by: string | null
          event_id: string
          id: string
          old_slug: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string | null
          changed_by?: string | null
          event_id: string
          id?: string
          old_slug: string
        }
        Update: {
          changed_at?: string | null
          changed_by?: string | null
          event_id?: string
          id?: string
          old_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_slug_history_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_speakers: {
        Row: {
          bio: string | null
          bio_fr: string | null
          created_at: string | null
          display_order: number | null
          event_id: string
          id: string
          linkedin_url: string | null
          name: string
          name_fr: string | null
          photo_url: string | null
          title: string
          title_fr: string | null
          twitter_url: string | null
          updated_at: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          bio_fr?: string | null
          created_at?: string | null
          display_order?: number | null
          event_id: string
          id?: string
          linkedin_url?: string | null
          name: string
          name_fr?: string | null
          photo_url?: string | null
          title: string
          title_fr?: string | null
          twitter_url?: string | null
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          bio?: string | null
          bio_fr?: string | null
          created_at?: string | null
          display_order?: number | null
          event_id?: string
          id?: string
          linkedin_url?: string | null
          name?: string
          name_fr?: string | null
          photo_url?: string | null
          title?: string
          title_fr?: string | null
          twitter_url?: string | null
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_speakers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_testimonials: {
        Row: {
          content: string
          content_fr: string | null
          created_at: string | null
          display_order: number | null
          event_id: string
          id: string
          member_id: string | null
          name: string
          name_fr: string | null
          rating: number | null
          role: string
          role_fr: string | null
          status: string
          submitted_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          content_fr?: string | null
          created_at?: string | null
          display_order?: number | null
          event_id: string
          id?: string
          member_id?: string | null
          name: string
          name_fr?: string | null
          rating?: number | null
          role: string
          role_fr?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
        }
        Update: {
          content?: string
          content_fr?: string | null
          created_at?: string | null
          display_order?: number | null
          event_id?: string
          id?: string
          member_id?: string | null
          name?: string
          name_fr?: string | null
          rating?: number | null
          role?: string
          role_fr?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_testimonials_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_testimonials_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          address_fr: string | null
          attendance_target: number | null
          capacity: number | null
          category: Database["public"]["Enums"]["event_category"] | null
          collect_lodging: boolean
          collect_meal_preferences: boolean
          collect_pledges: boolean
          cost: number | null
          cost_currency_code: string | null
          created_at: string
          created_by: string | null
          dcg_id: string | null
          description: string | null
          description_fr: string | null
          detached_from_series: boolean
          end_datetime: string | null
          expectations: string | null
          expectations_fr: string | null
          fees_compulsory: boolean
          id: string
          image_url: string | null
          image_url_fr: string | null
          is_featured: boolean
          is_public: boolean
          is_recurring_instance: boolean
          is_special: boolean | null
          linked_fundraising_campaign_id: string | null
          location_name: string | null
          location_name_fr: string | null
          name: string
          name_fr: string | null
          organizer_email: string | null
          organizer_name: string | null
          organizer_phone: string | null
          recurrence_rule_id: string | null
          region_id: string | null
          registration_url: string | null
          requirements: string | null
          requirements_fr: string | null
          requires_pre_registration: boolean
          slug: string | null
          start_datetime: string
          status: Database["public"]["Enums"]["event_status"]
          updated_at: string
          whatsapp_contact: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_fr?: string | null
          attendance_target?: number | null
          capacity?: number | null
          category?: Database["public"]["Enums"]["event_category"] | null
          collect_lodging?: boolean
          collect_meal_preferences?: boolean
          collect_pledges?: boolean
          cost?: number | null
          cost_currency_code?: string | null
          created_at?: string
          created_by?: string | null
          dcg_id?: string | null
          description?: string | null
          description_fr?: string | null
          detached_from_series?: boolean
          end_datetime?: string | null
          expectations?: string | null
          expectations_fr?: string | null
          fees_compulsory?: boolean
          id?: string
          image_url?: string | null
          image_url_fr?: string | null
          is_featured?: boolean
          is_public?: boolean
          is_recurring_instance?: boolean
          is_special?: boolean | null
          linked_fundraising_campaign_id?: string | null
          location_name?: string | null
          location_name_fr?: string | null
          name: string
          name_fr?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          organizer_phone?: string | null
          recurrence_rule_id?: string | null
          region_id?: string | null
          registration_url?: string | null
          requirements?: string | null
          requirements_fr?: string | null
          requires_pre_registration?: boolean
          slug?: string | null
          start_datetime: string
          status?: Database["public"]["Enums"]["event_status"]
          updated_at?: string
          whatsapp_contact?: string | null
        }
        Update: {
          address?: string | null
          address_fr?: string | null
          attendance_target?: number | null
          capacity?: number | null
          category?: Database["public"]["Enums"]["event_category"] | null
          collect_lodging?: boolean
          collect_meal_preferences?: boolean
          collect_pledges?: boolean
          cost?: number | null
          cost_currency_code?: string | null
          created_at?: string
          created_by?: string | null
          dcg_id?: string | null
          description?: string | null
          description_fr?: string | null
          detached_from_series?: boolean
          end_datetime?: string | null
          expectations?: string | null
          expectations_fr?: string | null
          fees_compulsory?: boolean
          id?: string
          image_url?: string | null
          image_url_fr?: string | null
          is_featured?: boolean
          is_public?: boolean
          is_recurring_instance?: boolean
          is_special?: boolean | null
          linked_fundraising_campaign_id?: string | null
          location_name?: string | null
          location_name_fr?: string | null
          name?: string
          name_fr?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          organizer_phone?: string | null
          recurrence_rule_id?: string | null
          region_id?: string | null
          registration_url?: string | null
          requirements?: string | null
          requirements_fr?: string | null
          requires_pre_registration?: boolean
          slug?: string | null
          start_datetime?: string
          status?: Database["public"]["Enums"]["event_status"]
          updated_at?: string
          whatsapp_contact?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_cost_currency_code_fkey"
            columns: ["cost_currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_dcg_id_fkey"
            columns: ["dcg_id"]
            isOneToOne: false
            referencedRelation: "dcgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_linked_fundraising_campaign_id_fkey"
            columns: ["linked_fundraising_campaign_id"]
            isOneToOne: false
            referencedRelation: "fundraising_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_recurrence_rule_id_fkey"
            columns: ["recurrence_rule_id"]
            isOneToOne: false
            referencedRelation: "event_recurrence_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rates: {
        Row: {
          ask: number
          auto_sync: boolean
          base_code: string
          bid: number
          buy_spread_pct: number
          created_at: string
          created_by: string | null
          effective_at: string
          id: string
          is_active: boolean
          last_api_fetch_at: string | null
          mid: number | null
          quote_code: string
          sell_spread_pct: number
          spot_price: number | null
          spread_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ask: number
          auto_sync?: boolean
          base_code: string
          bid: number
          buy_spread_pct?: number
          created_at?: string
          created_by?: string | null
          effective_at?: string
          id?: string
          is_active?: boolean
          last_api_fetch_at?: string | null
          mid?: never
          quote_code: string
          sell_spread_pct?: number
          spot_price?: number | null
          spread_mode?: string
          updated_at?: string
        }
        Update: {
          ask?: number
          auto_sync?: boolean
          base_code?: string
          bid?: number
          buy_spread_pct?: number
          created_at?: string
          created_by?: string | null
          effective_at?: string
          id?: string
          is_active?: boolean
          last_api_fetch_at?: string | null
          mid?: never
          quote_code?: string
          sell_spread_pct?: number
          spot_price?: number | null
          spread_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_rates_base_code_fkey"
            columns: ["base_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "exchange_rates_quote_code_fkey"
            columns: ["quote_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      financial_transaction_categories: {
        Row: {
          description: string | null
          id: string
          is_active: boolean
          name: string
          type: Database["public"]["Enums"]["financial_transaction_type"]
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          type: Database["public"]["Enums"]["financial_transaction_type"]
        }
        Update: {
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          type?: Database["public"]["Enums"]["financial_transaction_type"]
        }
        Relationships: []
      }
      financial_transactions: {
        Row: {
          amount: number
          category_id: string
          created_at: string
          currency_code: string
          dcg_id: string | null
          description: string | null
          donor_email: string | null
          donor_name: string | null
          donor_phone: string | null
          gateway_transaction_id: string | null
          id: string
          member_id: string | null
          payment_confirmed_at: string | null
          payment_confirmed_by: string | null
          payment_method: string | null
          payment_reference: string | null
          payment_status: string
          receipt_sent_at: string | null
          recorded_by: string | null
          refund_reason: string | null
          refund_reference: string | null
          refunded_at: string | null
          refunded_by: string | null
          region_id: string | null
          scope: string
          transaction_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id: string
          created_at?: string
          currency_code: string
          dcg_id?: string | null
          description?: string | null
          donor_email?: string | null
          donor_name?: string | null
          donor_phone?: string | null
          gateway_transaction_id?: string | null
          id?: string
          member_id?: string | null
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string
          receipt_sent_at?: string | null
          recorded_by?: string | null
          refund_reason?: string | null
          refund_reference?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          region_id?: string | null
          scope?: string
          transaction_date?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category_id?: string
          created_at?: string
          currency_code?: string
          dcg_id?: string | null
          description?: string | null
          donor_email?: string | null
          donor_name?: string | null
          donor_phone?: string | null
          gateway_transaction_id?: string | null
          id?: string
          member_id?: string | null
          payment_confirmed_at?: string | null
          payment_confirmed_by?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string
          receipt_sent_at?: string | null
          recorded_by?: string | null
          refund_reason?: string | null
          refund_reference?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          region_id?: string | null
          scope?: string
          transaction_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_transactions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "financial_transaction_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "financial_transactions_dcg_id_fkey"
            columns: ["dcg_id"]
            isOneToOne: false
            referencedRelation: "dcgs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_transactions_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      fundraising_campaigns: {
        Row: {
          created_at: string
          created_by: string | null
          currency_code: string
          description: string | null
          end_date: string | null
          goal: number
          id: string
          image_url: string | null
          is_public: boolean
          name: string
          pledged_total: number
          raised: number
          region_id: string | null
          scope: string
          start_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          currency_code?: string
          description?: string | null
          end_date?: string | null
          goal: number
          id?: string
          image_url?: string | null
          is_public?: boolean
          name: string
          pledged_total?: number
          raised?: number
          region_id?: string | null
          scope?: string
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency_code?: string
          description?: string | null
          end_date?: string | null
          goal?: number
          id?: string
          image_url?: string | null
          is_public?: boolean
          name?: string
          pledged_total?: number
          raised?: number
          region_id?: string | null
          scope?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_fundraising_campaigns_currency"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "fundraising_campaigns_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      fundraising_donations: {
        Row: {
          amount: number
          anonymous: boolean
          campaign_id: string
          created_at: string
          currency_code: string
          donation_date: string
          donor_email: string | null
          donor_id: string | null
          donor_name: string | null
          event_pre_registration_id: string | null
          id: string
          member_id: string | null
          message: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          anonymous?: boolean
          campaign_id: string
          created_at?: string
          currency_code?: string
          donation_date?: string
          donor_email?: string | null
          donor_id?: string | null
          donor_name?: string | null
          event_pre_registration_id?: string | null
          id?: string
          member_id?: string | null
          message?: string | null
          status?: string
        }
        Update: {
          amount?: number
          anonymous?: boolean
          campaign_id?: string
          created_at?: string
          currency_code?: string
          donation_date?: string
          donor_email?: string | null
          donor_id?: string | null
          donor_name?: string | null
          event_pre_registration_id?: string | null
          id?: string
          member_id?: string | null
          message?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_fundraising_donations_currency"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "fundraising_donations_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "fundraising_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fundraising_donations_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fundraising_donations_event_pre_registration_id_fkey"
            columns: ["event_pre_registration_id"]
            isOneToOne: false
            referencedRelation: "event_pre_registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      fundraising_pledges: {
        Row: {
          amount: number
          campaign_id: string
          created_at: string
          currency_code: string
          donor_id: string | null
          id: string
          member_id: string | null
          note: string | null
          pledger_email: string | null
          pledger_name: string
          pledger_phone: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          campaign_id: string
          created_at?: string
          currency_code: string
          donor_id?: string | null
          id?: string
          member_id?: string | null
          note?: string | null
          pledger_email?: string | null
          pledger_name: string
          pledger_phone: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          campaign_id?: string
          created_at?: string
          currency_code?: string
          donor_id?: string | null
          id?: string
          member_id?: string | null
          note?: string | null
          pledger_email?: string | null
          pledger_name?: string
          pledger_phone?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fundraising_pledges_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "fundraising_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fundraising_pledges_donor_id_fkey"
            columns: ["donor_id"]
            isOneToOne: false
            referencedRelation: "donors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fundraising_pledges_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      global_content: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          page_type: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          page_type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          page_type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      locations: {
        Row: {
          address: string
          capacity: number | null
          city: string
          contact_person: string | null
          contact_phone: string | null
          created_at: string
          facilities: string | null
          fellowship_times: Json | null
          id: string
          image_url: string | null
          is_featured: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          region_id: string
          state: string
          status: string
          type: string
          updated_at: string
          website_url: string | null
          whatsapp_link: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          address: string
          capacity?: number | null
          city: string
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          facilities?: string | null
          fellowship_times?: Json | null
          id?: string
          image_url?: string | null
          is_featured?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          region_id: string
          state: string
          status?: string
          type: string
          updated_at?: string
          website_url?: string | null
          whatsapp_link?: string | null
          zip: string
        }
        Update: {
          address?: string
          capacity?: number | null
          city?: string
          contact_person?: string | null
          contact_phone?: string | null
          created_at?: string
          facilities?: string | null
          fellowship_times?: Json | null
          id?: string
          image_url?: string | null
          is_featured?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          region_id?: string
          state?: string
          status?: string
          type?: string
          updated_at?: string
          website_url?: string | null
          whatsapp_link?: string | null
          zip?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      member_relationships: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          member_id: string
          notes: string | null
          related_member_id: string
          relationship_type: Database["public"]["Enums"]["family_relationship_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          member_id: string
          notes?: string | null
          related_member_id: string
          relationship_type: Database["public"]["Enums"]["family_relationship_type"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          member_id?: string
          notes?: string | null
          related_member_id?: string
          relationship_type?: Database["public"]["Enums"]["family_relationship_type"]
        }
        Relationships: [
          {
            foreignKeyName: "member_relationships_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_relationships_related_member_id_fkey"
            columns: ["related_member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_targets: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_active: boolean
          region_id: string
          target_date: string
          target_members: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean
          region_id: string
          target_date: string
          target_members: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          region_id?: string
          target_date?: string
          target_members?: number
          updated_at?: string
        }
        Relationships: []
      }
      member_transfers: {
        Row: {
          from_region_id: string
          id: string
          member_id: string
          new_member_code: string
          notes: string | null
          old_member_code: string
          reason: string | null
          to_region_id: string
          transferred_at: string
          transferred_by: string | null
        }
        ComputedFields: never
        Insert: {
          from_region_id: string
          id?: string
          member_id: string
          new_member_code: string
          notes?: string | null
          old_member_code: string
          reason?: string | null
          to_region_id: string
          transferred_at?: string
          transferred_by?: string | null
        }
        Update: {
          from_region_id?: string
          id?: string
          member_id?: string
          new_member_code?: string
          notes?: string | null
          old_member_code?: string
          reason?: string | null
          to_region_id?: string
          transferred_at?: string
          transferred_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "member_transfers_from_region_id_fkey"
            columns: ["from_region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_transfers_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_transfers_to_region_id_fkey"
            columns: ["to_region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          baptism_date: string | null
          created_at: string | null
          event_satisfaction_rating: number | null
          foundation_school_date: string | null
          id: string
          is_volunteer: boolean | null
          join_date: string | null
          join_interest: string | null
          member_id: string
          member_type: string
          membership_class_completed: boolean | null
          notes: string | null
          photo_url: string | null
          preferred_service_areas: string[] | null
          profile_id: string | null
          rated_event_id: string | null
          referral_other_details: string | null
          referral_person_name: string | null
          referral_source: string | null
          region_id: string
          skills_talents: string[] | null
          status: Database["public"]["Enums"]["member_status"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          baptism_date?: string | null
          created_at?: string | null
          event_satisfaction_rating?: number | null
          foundation_school_date?: string | null
          id?: string
          is_volunteer?: boolean | null
          join_date?: string | null
          join_interest?: string | null
          member_id: string
          member_type?: string
          membership_class_completed?: boolean | null
          notes?: string | null
          photo_url?: string | null
          preferred_service_areas?: string[] | null
          profile_id?: string | null
          rated_event_id?: string | null
          referral_other_details?: string | null
          referral_person_name?: string | null
          referral_source?: string | null
          region_id: string
          skills_talents?: string[] | null
          status?: Database["public"]["Enums"]["member_status"] | null
          updated_at?: string | null
        }
        Update: {
          baptism_date?: string | null
          created_at?: string | null
          event_satisfaction_rating?: number | null
          foundation_school_date?: string | null
          id?: string
          is_volunteer?: boolean | null
          join_date?: string | null
          join_interest?: string | null
          member_id?: string
          member_type?: string
          membership_class_completed?: boolean | null
          notes?: string | null
          photo_url?: string | null
          preferred_service_areas?: string[] | null
          profile_id?: string | null
          rated_event_id?: string | null
          referral_other_details?: string | null
          referral_person_name?: string | null
          referral_source?: string | null
          region_id?: string
          skills_talents?: string[] | null
          status?: Database["public"]["Enums"]["member_status"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_rated_event_id_fkey"
            columns: ["rated_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "members_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      news_articles: {
        Row: {
          author_name: string | null
          category: string
          content: string | null
          created_at: string
          created_by: string | null
          external_url: string | null
          id: string
          image_url: string | null
          is_featured: boolean
          is_published: boolean
          published_at: string
          region_id: string | null
          slug: string
          summary: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          category?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          external_url?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          region_id?: string | null
          slug: string
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          category?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          external_url?: string | null
          id?: string
          image_url?: string | null
          is_featured?: boolean
          is_published?: boolean
          published_at?: string
          region_id?: string | null
          slug?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_articles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      occupations: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          name_fr: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          name_fr?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          name_fr?: string | null
        }
        Relationships: []
      }
      password_reset_otps: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          is_used: boolean
          otp_code: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          id?: string
          is_used?: boolean
          otp_code: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          is_used?: boolean
          otp_code?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      payment_webhook_events: {
        Row: {
          created_at: string
          event_type: string | null
          flw_tx_id: string | null
          id: string
          processed_at: string | null
          provider: string
          raw_payload: Json | null
          signature_valid: boolean
          tenant_setting_id: string | null
          tx_ref: string
          verified_status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string | null
          flw_tx_id?: string | null
          id?: string
          processed_at?: string | null
          provider?: string
          raw_payload?: Json | null
          signature_valid?: boolean
          tenant_setting_id?: string | null
          tx_ref: string
          verified_status?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string | null
          flw_tx_id?: string | null
          id?: string
          processed_at?: string | null
          provider?: string
          raw_payload?: Json | null
          signature_valid?: boolean
          tenant_setting_id?: string | null
          tx_ref?: string
          verified_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_webhook_events_tenant_setting_id_fkey"
            columns: ["tenant_setting_id"]
            isOneToOne: false
            referencedRelation: "region_payment_settings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          first_name: string | null
          gender: string | null
          id: string
          last_name: string | null
          occupation: string | null
          phone: string | null
          region_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          last_name?: string | null
          occupation?: string | null
          phone?: string | null
          region_id?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          first_name?: string | null
          gender?: string | null
          id?: string
          last_name?: string | null
          occupation?: string | null
          phone?: string | null
          region_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      region_payment_settings: {
        Row: {
          allow_central_fallback: boolean
          bank_accounts: NonNullable<Json>
          bank_instructions: string | null
          bank_transfer_enabled: boolean
          card_enabled: boolean
          created_at: string
          flutterwave_enabled: boolean
          flutterwave_encryption_key: string | null
          flutterwave_mode: string
          flutterwave_public_key: string | null
          flutterwave_secret_key: string | null
          id: string
          last_verified_at: string | null
          last_verified_mode: string | null
          mobile_money_enabled: boolean
          primary_currency: string | null
          primary_provider: string
          provider: string
          region_id: string | null
          stripe_enabled: boolean
          stripe_mode: string
          stripe_publishable_key: string | null
          stripe_secret_key: string | null
          stripe_webhook_secret: string | null
          tenant_code: string | null
          tenant_type: string
          updated_at: string
          updated_by: string | null
          wallet_pay_enabled: boolean
          webhook_secret_hash: string | null
        }
        ComputedFields: never
        Insert: {
          allow_central_fallback?: boolean
          bank_accounts?: NonNullable<Json>
          bank_instructions?: string | null
          bank_transfer_enabled?: boolean
          card_enabled?: boolean
          created_at?: string
          flutterwave_enabled?: boolean
          flutterwave_encryption_key?: string | null
          flutterwave_mode?: string
          flutterwave_public_key?: string | null
          flutterwave_secret_key?: string | null
          id?: string
          last_verified_at?: string | null
          last_verified_mode?: string | null
          mobile_money_enabled?: boolean
          primary_currency?: string | null
          primary_provider?: string
          provider?: string
          region_id?: string | null
          stripe_enabled?: boolean
          stripe_mode?: string
          stripe_publishable_key?: string | null
          stripe_secret_key?: string | null
          stripe_webhook_secret?: string | null
          tenant_code?: string | null
          tenant_type?: string
          updated_at?: string
          updated_by?: string | null
          wallet_pay_enabled?: boolean
          webhook_secret_hash?: string | null
        }
        Update: {
          allow_central_fallback?: boolean
          bank_accounts?: NonNullable<Json>
          bank_instructions?: string | null
          bank_transfer_enabled?: boolean
          card_enabled?: boolean
          created_at?: string
          flutterwave_enabled?: boolean
          flutterwave_encryption_key?: string | null
          flutterwave_mode?: string
          flutterwave_public_key?: string | null
          flutterwave_secret_key?: string | null
          id?: string
          last_verified_at?: string | null
          last_verified_mode?: string | null
          mobile_money_enabled?: boolean
          primary_currency?: string | null
          primary_provider?: string
          provider?: string
          region_id?: string | null
          stripe_enabled?: boolean
          stripe_mode?: string
          stripe_publishable_key?: string | null
          stripe_secret_key?: string | null
          stripe_webhook_secret?: string | null
          tenant_code?: string | null
          tenant_type?: string
          updated_at?: string
          updated_by?: string | null
          wallet_pay_enabled?: boolean
          webhook_secret_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "region_payment_settings_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      regional_plan_initiatives: {
        Row: {
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          owner_user_id: string | null
          plan_id: string
          priority: Database["public"]["Enums"]["regional_plan_initiative_priority"]
          status: Database["public"]["Enums"]["regional_plan_initiative_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          owner_user_id?: string | null
          plan_id: string
          priority?: Database["public"]["Enums"]["regional_plan_initiative_priority"]
          status?: Database["public"]["Enums"]["regional_plan_initiative_status"]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          owner_user_id?: string | null
          plan_id?: string
          priority?: Database["public"]["Enums"]["regional_plan_initiative_priority"]
          status?: Database["public"]["Enums"]["regional_plan_initiative_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_plan_initiatives_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "regional_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      regional_plan_targets: {
        Row: {
          category: Database["public"]["Enums"]["regional_plan_target_category"]
          created_at: string
          id: string
          metric_key: string
          notes: string | null
          plan_id: string
          target_value: number
          unit: Database["public"]["Enums"]["regional_plan_target_unit"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["regional_plan_target_category"]
          created_at?: string
          id?: string
          metric_key: string
          notes?: string | null
          plan_id: string
          target_value?: number
          unit?: Database["public"]["Enums"]["regional_plan_target_unit"]
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["regional_plan_target_category"]
          created_at?: string
          id?: string
          metric_key?: string
          notes?: string | null
          plan_id?: string
          target_value?: number
          unit?: Database["public"]["Enums"]["regional_plan_target_unit"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_plan_targets_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "regional_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      regional_plans: {
        Row: {
          created_at: string
          created_by: string | null
          end_date: string
          id: string
          mission_statement: string | null
          period_type: Database["public"]["Enums"]["regional_plan_period_type"]
          region_id: string
          review_notes: string | null
          start_date: string
          status: Database["public"]["Enums"]["regional_plan_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          end_date: string
          id?: string
          mission_statement?: string | null
          period_type?: Database["public"]["Enums"]["regional_plan_period_type"]
          region_id: string
          review_notes?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["regional_plan_status"]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          end_date?: string
          id?: string
          mission_statement?: string | null
          period_type?: Database["public"]["Enums"]["regional_plan_period_type"]
          region_id?: string
          review_notes?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["regional_plan_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_plans_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      regional_roles: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          permissions: NonNullable<Json>
          region_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          permissions?: NonNullable<Json>
          region_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          permissions?: NonNullable<Json>
          region_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      regional_user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          is_active: boolean
          region_id: string
          regional_role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_active?: boolean
          region_id: string
          regional_role_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_active?: boolean
          region_id?: string
          regional_role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_user_roles_regional_role_id_fkey"
            columns: ["regional_role_id"]
            isOneToOne: false
            referencedRelation: "regional_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          address: string | null
          code: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          currency_code: string | null
          description: string | null
          established_date: string | null
          hero_slide_images: Json | null
          hero_slide_images_mobile: Json | null
          hero_slide_images_tablet: Json | null
          id: string
          is_active: boolean | null
          name: string
          regional_president: string | null
          regional_president_photo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          code: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          currency_code?: string | null
          description?: string | null
          established_date?: string | null
          hero_slide_images?: Json | null
          hero_slide_images_mobile?: Json | null
          hero_slide_images_tablet?: Json | null
          id?: string
          is_active?: boolean | null
          name: string
          regional_president?: string | null
          regional_president_photo?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          code?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          currency_code?: string | null
          description?: string | null
          established_date?: string | null
          hero_slide_images?: Json | null
          hero_slide_images_mobile?: Json | null
          hero_slide_images_tablet?: Json | null
          id?: string
          is_active?: boolean | null
          name?: string
          regional_president?: string | null
          regional_president_photo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "regions_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      super_admin_roles: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          is_reserved: boolean
          name: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_reserved?: boolean
          name: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_reserved?: boolean
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      super_admin_user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          is_active: boolean
          super_admin_role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_active?: boolean
          super_admin_role_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_active?: boolean
          super_admin_role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "super_admin_user_roles_super_admin_role_id_fkey"
            columns: ["super_admin_role_id"]
            isOneToOne: false
            referencedRelation: "super_admin_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      system_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_at: string | null
          assigned_by: string | null
          decided_at: string | null
          decided_by: string | null
          id: string
          is_active: boolean | null
          region_id: string | null
          rejection_reason: string | null
          requested_regional_role_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["user_role_status"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          assigned_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          is_active?: boolean | null
          region_id?: string | null
          rejection_reason?: string | null
          requested_regional_role_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["user_role_status"] | null
          user_id: string
        }
        Update: {
          assigned_at?: string | null
          assigned_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          is_active?: boolean | null
          region_id?: string | null
          rejection_reason?: string | null
          requested_regional_role_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["user_role_status"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_requested_regional_role_id_fkey"
            columns: ["requested_regional_role_id"]
            isOneToOne: false
            referencedRelation: "regional_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_annual_reviews: {
        Row: {
          achievements: string | null
          business_status: string | null
          businesses_supported: number
          challenges: string | null
          community_initiatives: number
          created_at: string
          id: string
          jobs_created: number
          next_objectives: string | null
          people_trained: number
          review_feedback: string | null
          review_year: number
          reviewed_at: string | null
          reviewed_by: string | null
          sdg_evidence: NonNullable<Json>
          status: string
          submitted_at: string | null
          updated_at: string
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          achievements?: string | null
          business_status?: string | null
          businesses_supported?: number
          challenges?: string | null
          community_initiatives?: number
          created_at?: string
          id?: string
          jobs_created?: number
          next_objectives?: string | null
          people_trained?: number
          review_feedback?: string | null
          review_year: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          sdg_evidence?: NonNullable<Json>
          status?: string
          submitted_at?: string | null
          updated_at?: string
          wcbn_member_id: string
        }
        Update: {
          achievements?: string | null
          business_status?: string | null
          businesses_supported?: number
          challenges?: string | null
          community_initiatives?: number
          created_at?: string
          id?: string
          jobs_created?: number
          next_objectives?: string | null
          people_trained?: number
          review_feedback?: string | null
          review_year?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          sdg_evidence?: NonNullable<Json>
          status?: string
          submitted_at?: string | null
          updated_at?: string
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_annual_reviews_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_annual_reviews_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_application_stages: {
        Row: {
          application_id: string
          completed_at: string | null
          created_at: string
          id: string
          notes: string | null
          reviewer_id: string | null
          risk_level: string | null
          stage_code: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          reviewer_id?: string | null
          risk_level?: string | null
          stage_code: string
          status?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          reviewer_id?: string | null
          risk_level?: string | null
          stage_code?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_application_stages_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "wcbn_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_application_stages_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_applications: {
        Row: {
          applicant_data: NonNullable<Json>
          applicant_type: string
          created_at: string
          criteria_version_id: string
          current_stage: string
          dcg_verified: boolean
          decided_at: string | null
          decided_by: string | null
          decision_reason: string | null
          id: string
          status: string
          submitted_at: string | null
          updated_at: string
          wca_verified: boolean
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          applicant_data?: NonNullable<Json>
          applicant_type?: string
          created_at?: string
          criteria_version_id: string
          current_stage?: string
          dcg_verified?: boolean
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          id?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          wca_verified?: boolean
          wcbn_member_id: string
        }
        Update: {
          applicant_data?: NonNullable<Json>
          applicant_type?: string
          created_at?: string
          criteria_version_id?: string
          current_stage?: string
          dcg_verified?: boolean
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          id?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          wca_verified?: boolean
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_applications_criteria_version_id_fkey"
            columns: ["criteria_version_id"]
            isOneToOne: false
            referencedRelation: "wcbn_criteria_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_applications_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_applications_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_business_sdgs: {
        Row: {
          business_id: string
          contribution: string | null
          sdg_number: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          contribution?: string | null
          sdg_number: number
        }
        Update: {
          business_id?: string
          contribution?: string | null
          sdg_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_business_sdgs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "wcbn_businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_businesses: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          city: string | null
          country: string
          cover_url: string | null
          created_at: string
          description: string | null
          display_name: string
          email: string | null
          employee_count: number | null
          gallery: NonNullable<Json>
          id: string
          is_active: boolean
          is_featured: boolean
          legal_name: string
          listing_type: string
          logo_url: string | null
          markets: NonNullable<Json>
          owner_member_id: string
          phone: string | null
          products_services: NonNullable<Json>
          registration_number: string | null
          risk_level: string
          sector: string
          slug: string
          summary: string | null
          updated_at: string
          vetting_status: string
          website_url: string | null
          years_operating: number | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          city?: string | null
          country: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          display_name: string
          email?: string | null
          employee_count?: number | null
          gallery?: NonNullable<Json>
          id?: string
          is_active?: boolean
          is_featured?: boolean
          legal_name: string
          listing_type?: string
          logo_url?: string | null
          markets?: NonNullable<Json>
          owner_member_id: string
          phone?: string | null
          products_services?: NonNullable<Json>
          registration_number?: string | null
          risk_level?: string
          sector: string
          slug: string
          summary?: string | null
          updated_at?: string
          vetting_status?: string
          website_url?: string | null
          years_operating?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          city?: string | null
          country?: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          display_name?: string
          email?: string | null
          employee_count?: number | null
          gallery?: NonNullable<Json>
          id?: string
          is_active?: boolean
          is_featured?: boolean
          legal_name?: string
          listing_type?: string
          logo_url?: string | null
          markets?: NonNullable<Json>
          owner_member_id?: string
          phone?: string | null
          products_services?: NonNullable<Json>
          registration_number?: string | null
          risk_level?: string
          sector?: string
          slug?: string
          summary?: string | null
          updated_at?: string
          vetting_status?: string
          website_url?: string | null
          years_operating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_businesses_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_businesses_owner_member_id_fkey"
            columns: ["owner_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_course_assignments: {
        Row: {
          assigned_by: string | null
          course_id: string
          created_at: string
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          course_id: string
          created_at?: string
          id?: string
          member_id: string
        }
        Update: {
          assigned_by?: string | null
          course_id?: string
          created_at?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_course_assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "wcbn_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_course_assignments_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_course_lessons: {
        Row: {
          allow_download: boolean
          content_url: string | null
          course_id: string
          created_at: string
          duration_minutes: number | null
          id: string
          lesson_type: string
          pass_percent: number
          position: number
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_download?: boolean
          content_url?: string | null
          course_id: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          lesson_type?: string
          pass_percent?: number
          position?: number
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          allow_download?: boolean
          content_url?: string | null
          course_id?: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          lesson_type?: string
          pass_percent?: number
          position?: number
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_course_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "wcbn_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_courses: {
        Row: {
          audience: string[]
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          level: string
          sequential: boolean
          status: string
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string[]
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          level?: string
          sequential?: boolean
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string[]
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          level?: string
          sequential?: boolean
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_criteria: {
        Row: {
          applies_to: string
          code: string
          config: NonNullable<Json>
          description: string | null
          display_order: number
          id: string
          is_active: boolean
          is_disqualifying: boolean
          is_required: boolean
          label: string
          section: string
          version_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          applies_to?: string
          code: string
          config?: NonNullable<Json>
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_disqualifying?: boolean
          is_required?: boolean
          label: string
          section: string
          version_id: string
          weight?: number
        }
        Update: {
          applies_to?: string
          code?: string
          config?: NonNullable<Json>
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_disqualifying?: boolean
          is_required?: boolean
          label?: string
          section?: string
          version_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_criteria_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "wcbn_criteria_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_criteria_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          minimum_score: number
          name: string
          professional_minimum_score: number
          professional_strong_score: number
          strong_score: number
          version_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          minimum_score?: number
          name: string
          professional_minimum_score?: number
          professional_strong_score?: number
          strong_score?: number
          version_number: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          minimum_score?: number
          name?: string
          professional_minimum_score?: number
          professional_strong_score?: number
          strong_score?: number
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_criteria_versions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_dues_plans: {
        Row: {
          amount: number
          category: string
          created_at: string
          currency_code: string
          frequency: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          currency_code: string
          frequency: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          currency_code?: string
          frequency?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_dues_plans_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      wcbn_event_registrations: {
        Row: {
          created_at: string
          event_id: string
          id: string
          note: string | null
          status: string
          updated_at: string
          user_id: string
          wcbn_member_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
          user_id: string
          wcbn_member_id?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          wcbn_member_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "wcbn_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_event_registrations_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_events: {
        Row: {
          address: string | null
          audience: string
          capacity: number | null
          category: string
          city: string | null
          cost: number | null
          cost_currency_code: string | null
          country: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_datetime: string | null
          event_format: string
          id: string
          image_url: string | null
          is_featured: boolean
          meeting_id: string | null
          meeting_passcode: string | null
          organizer_email: string | null
          organizer_name: string | null
          organizer_phone: string | null
          requires_registration: boolean
          slug: string
          start_datetime: string
          status: string
          summary: string | null
          title: string
          updated_at: string
          venue_name: string | null
          virtual_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          audience?: string
          capacity?: number | null
          category?: string
          city?: string | null
          cost?: number | null
          cost_currency_code?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_datetime?: string | null
          event_format?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          meeting_id?: string | null
          meeting_passcode?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          organizer_phone?: string | null
          requires_registration?: boolean
          slug: string
          start_datetime: string
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
          venue_name?: string | null
          virtual_url?: string | null
        }
        Update: {
          address?: string | null
          audience?: string
          capacity?: number | null
          category?: string
          city?: string | null
          cost?: number | null
          cost_currency_code?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_datetime?: string | null
          event_format?: string
          id?: string
          image_url?: string | null
          is_featured?: boolean
          meeting_id?: string | null
          meeting_passcode?: string | null
          organizer_email?: string | null
          organizer_name?: string | null
          organizer_phone?: string | null
          requires_registration?: boolean
          slug?: string
          start_datetime?: string
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
          venue_name?: string | null
          virtual_url?: string | null
        }
        Relationships: []
      }
      wcbn_fund_subscriptions: {
        Row: {
          admin_note: string | null
          amount: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          fund_id: string
          id: string
          member_note: string | null
          status: string
          updated_at: string
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          fund_id: string
          id?: string
          member_note?: string | null
          status?: string
          updated_at?: string
          wcbn_member_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          fund_id?: string
          id?: string
          member_note?: string | null
          status?: string
          updated_at?: string
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_fund_subscriptions_fund_id_fkey"
            columns: ["fund_id"]
            isOneToOne: false
            referencedRelation: "wcbn_funds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_fund_subscriptions_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_funds: {
        Row: {
          closes_on: string | null
          created_at: string
          created_by: string | null
          currency_code: string
          description: string | null
          id: string
          min_investment: number
          name: string
          status: string
          summary: string | null
          target_amount: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closes_on?: string | null
          created_at?: string
          created_by?: string | null
          currency_code?: string
          description?: string | null
          id?: string
          min_investment?: number
          name: string
          status?: string
          summary?: string | null
          target_amount?: number | null
          updated_at?: string
        }
        Update: {
          closes_on?: string | null
          created_at?: string
          created_by?: string | null
          currency_code?: string
          description?: string | null
          id?: string
          min_investment?: number
          name?: string
          status?: string
          summary?: string | null
          target_amount?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_impact_commitments: {
        Row: {
          created_at: string
          id: string
          measures: NonNullable<Json>
          sdg_numbers: number[]
          statement: string
          status: string
          target_year: number
          updated_at: string
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          measures?: NonNullable<Json>
          sdg_numbers?: number[]
          statement: string
          status?: string
          target_year: number
          updated_at?: string
          wcbn_member_id: string
        }
        Update: {
          created_at?: string
          id?: string
          measures?: NonNullable<Json>
          sdg_numbers?: number[]
          statement?: string
          status?: string
          target_year?: number
          updated_at?: string
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_impact_commitments_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_invoices: {
        Row: {
          amount: number
          application_id: string | null
          billing_cycle: string
          category_id: string | null
          created_at: string
          currency_code: string
          due_date: string
          dues_plan_id: string | null
          id: string
          installment_number: number
          installments_total: number
          invoice_number: string
          paid_amount: number
          payment_method: string | null
          period_end: string
          period_start: string
          status: string
          updated_at: string
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          application_id?: string | null
          billing_cycle?: string
          category_id?: string | null
          created_at?: string
          currency_code: string
          due_date: string
          dues_plan_id?: string | null
          id?: string
          installment_number?: number
          installments_total?: number
          invoice_number?: string
          paid_amount?: number
          payment_method?: string | null
          period_end: string
          period_start: string
          status?: string
          updated_at?: string
          wcbn_member_id: string
        }
        Update: {
          amount?: number
          application_id?: string | null
          billing_cycle?: string
          category_id?: string | null
          created_at?: string
          currency_code?: string
          due_date?: string
          dues_plan_id?: string | null
          id?: string
          installment_number?: number
          installments_total?: number
          invoice_number?: string
          paid_amount?: number
          payment_method?: string | null
          period_end?: string
          period_start?: string
          status?: string
          updated_at?: string
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_invoices_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "wcbn_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_invoices_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "wcbn_membership_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_invoices_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "wcbn_invoices_dues_plan_id_fkey"
            columns: ["dues_plan_id"]
            isOneToOne: false
            referencedRelation: "wcbn_dues_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_invoices_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_jobs: {
        Row: {
          application_email: string | null
          application_url: string | null
          benefits: string | null
          business_id: string
          city: string | null
          country: string
          created_at: string
          currency_code: string
          deadline: string | null
          department: string | null
          description: string
          employment_type: string
          id: string
          location_type: string
          requirements: string | null
          salary_max: number | null
          salary_min: number | null
          slug: string
          status: string
          title: string
          updated_at: string
          views_count: number
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          application_email?: string | null
          application_url?: string | null
          benefits?: string | null
          business_id: string
          city?: string | null
          country?: string
          created_at?: string
          currency_code?: string
          deadline?: string | null
          department?: string | null
          description: string
          employment_type?: string
          id?: string
          location_type?: string
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          slug: string
          status?: string
          title: string
          updated_at?: string
          views_count?: number
          wcbn_member_id: string
        }
        Update: {
          application_email?: string | null
          application_url?: string | null
          benefits?: string | null
          business_id?: string
          city?: string | null
          country?: string
          created_at?: string
          currency_code?: string
          deadline?: string | null
          department?: string | null
          description?: string
          employment_type?: string
          id?: string
          location_type?: string
          requirements?: string | null
          salary_max?: number | null
          salary_min?: number | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          views_count?: number
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_jobs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "wcbn_businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_jobs_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_lesson_progress: {
        Row: {
          attempts: number
          completed_at: string | null
          course_id: string
          created_at: string
          id: string
          last_attempt_at: string | null
          lesson_id: string
          member_id: string
          quiz_passed: boolean | null
          quiz_score: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          course_id: string
          created_at?: string
          id?: string
          last_attempt_at?: string | null
          lesson_id: string
          member_id: string
          quiz_passed?: boolean | null
          quiz_score?: number | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          course_id?: string
          created_at?: string
          id?: string
          last_attempt_at?: string | null
          lesson_id?: string
          member_id?: string
          quiz_passed?: boolean | null
          quiz_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_lesson_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "wcbn_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "wcbn_course_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_lesson_progress_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_member_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string
          storage_path: string
          updated_at: string
          uploaded_by: string
          wcbn_member_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          label: string
          storage_path: string
          updated_at?: string
          uploaded_by: string
          wcbn_member_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string
          storage_path?: string
          updated_at?: string
          uploaded_by?: string
          wcbn_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_member_documents_wcbn_member_id_fkey"
            columns: ["wcbn_member_id"]
            isOneToOne: false
            referencedRelation: "wcbn_members"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_members: {
        Row: {
          category: string
          category_id: string | null
          covenant_accepted_at: string | null
          created_at: string
          id: string
          inducted_at: string | null
          member_id: string
          member_type: string
          next_review_date: string | null
          profile_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          category_id?: string | null
          covenant_accepted_at?: string | null
          created_at?: string
          id?: string
          inducted_at?: string | null
          member_id: string
          member_type?: string
          next_review_date?: string | null
          profile_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          category_id?: string | null
          covenant_accepted_at?: string | null
          created_at?: string
          id?: string
          inducted_at?: string | null
          member_id?: string
          member_type?: string
          next_review_date?: string | null
          profile_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_members_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "wcbn_membership_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_members_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: true
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_membership_categories: {
        Row: {
          allow_installments: boolean
          applicant_type: string
          benefits: NonNullable<Json>
          code: string
          created_at: string
          description: string | null
          display_order: number
          fees: NonNullable<Json>
          id: string
          is_active: boolean
          name: string
          target_audience: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_installments?: boolean
          applicant_type?: string
          benefits?: NonNullable<Json>
          code: string
          created_at?: string
          description?: string | null
          display_order?: number
          fees?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name: string
          target_audience?: string | null
          updated_at?: string
        }
        Update: {
          allow_installments?: boolean
          applicant_type?: string
          benefits?: NonNullable<Json>
          code?: string
          created_at?: string
          description?: string | null
          display_order?: number
          fees?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name?: string
          target_audience?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_payment_credentials: {
        Row: {
          encryption_key: string | null
          mode: string
          public_key: string | null
          secret_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          encryption_key?: string | null
          mode: string
          public_key?: string | null
          secret_key?: string | null
          updated_at?: string
        }
        Update: {
          encryption_key?: string | null
          mode?: string
          public_key?: string | null
          secret_key?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_payment_settings: {
        Row: {
          bank_accounts: NonNullable<Json>
          bank_transfer_enabled: boolean
          card_enabled: boolean
          flutterwave_enabled: boolean
          flutterwave_mode: string
          flutterwave_public_key: string | null
          id: number
          invoice_note: string | null
          mobile_money_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bank_accounts?: NonNullable<Json>
          bank_transfer_enabled?: boolean
          card_enabled?: boolean
          flutterwave_enabled?: boolean
          flutterwave_mode?: string
          flutterwave_public_key?: string | null
          id?: number
          invoice_note?: string | null
          mobile_money_enabled?: boolean
          updated_at?: string
        }
        Update: {
          bank_accounts?: NonNullable<Json>
          bank_transfer_enabled?: boolean
          card_enabled?: boolean
          flutterwave_enabled?: boolean
          flutterwave_mode?: string
          flutterwave_public_key?: string | null
          id?: number
          invoice_note?: string | null
          mobile_money_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_payments: {
        Row: {
          amount: number
          created_at: string
          currency_code: string
          id: string
          invoice_id: string
          method: string
          notes: string | null
          paid_at: string | null
          proof_url: string | null
          provider: string | null
          reference: string | null
          status: string
          submitted_by: string
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency_code: string
          id?: string
          invoice_id: string
          method: string
          notes?: string | null
          paid_at?: string | null
          proof_url?: string | null
          provider?: string | null
          reference?: string | null
          status?: string
          submitted_by: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency_code?: string
          id?: string
          invoice_id?: string
          method?: string
          notes?: string | null
          paid_at?: string | null
          proof_url?: string | null
          provider?: string | null
          reference?: string | null
          status?: string
          submitted_by?: string
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_payments_currency_code_fkey"
            columns: ["currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "wcbn_payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "wcbn_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_payments_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_payments_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_posts: {
        Row: {
          audience: string
          body: string | null
          created_at: string
          created_by: string | null
          id: string
          image_url: string | null
          is_pinned: boolean
          post_type: string
          published_at: string | null
          slug: string
          status: string
          summary: string | null
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean
          post_type?: string
          published_at?: string | null
          slug: string
          status?: string
          summary?: string | null
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean
          post_type?: string
          published_at?: string | null
          slug?: string
          status?: string
          summary?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_quiz_questions: {
        Row: {
          correct_index: number
          created_at: string
          explanation: string | null
          id: string
          lesson_id: string
          options: NonNullable<Json>
          position: number
          prompt: string
        }
        ComputedFields: never
        Insert: {
          correct_index?: number
          created_at?: string
          explanation?: string | null
          id?: string
          lesson_id: string
          options?: NonNullable<Json>
          position?: number
          prompt: string
        }
        Update: {
          correct_index?: number
          created_at?: string
          explanation?: string | null
          id?: string
          lesson_id?: string
          options?: NonNullable<Json>
          position?: number
          prompt?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_quiz_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "wcbn_course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_roles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          permissions: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          permissions?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      wcbn_scores: {
        Row: {
          application_id: string
          created_at: string
          criterion_id: string
          id: string
          is_red_flag: boolean
          notes: string | null
          reviewer_id: string
          score: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          criterion_id: string
          id?: string
          is_red_flag?: boolean
          notes?: string | null
          reviewer_id: string
          score?: number
          updated_at?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          criterion_id?: string
          id?: string
          is_red_flag?: boolean
          notes?: string | null
          reviewer_id?: string
          score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_scores_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "wcbn_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_scores_criterion_id_fkey"
            columns: ["criterion_id"]
            isOneToOne: false
            referencedRelation: "wcbn_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_scores_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wcbn_user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          is_active: boolean
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_active?: boolean
          role_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_active?: boolean
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wcbn_user_roles_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "wcbn_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wcbn_user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_auth_user_for_profile: {
        Args: { p_email: string; p_password?: string; p_profile_id: string }
        Returns: string
      }
      admin_sync_auth_email_for_profile: {
        Args: { p_profile_id: string }
        Returns: string
      }
      can_manage_regional_access: {
        Args: { _region_id: string; _user_id: string }
        Returns: boolean
      }
      generate_member_id: { Args: { _region_id: string }; Returns: string }
      get_attendance_summary: {
        Args: { p_region_id: string }
        Returns: {
          absent_count: number
          event_date: string
          event_id: string
          event_name: string
          present_count: number
        }[]
      }
      get_discipleship_impact_trend: {
        Args: { _member_id: string; _region_id: string }
        Returns: {
          disciples_attended: number
          event_date: string
          event_name: string
          mentor_attended: boolean
        }[]
      }
      get_global_attendance_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          avg_attendance: number
          region_id: string
          total_events: number
          total_present: number
        }[]
      }
      get_member_discipleship_stats: {
        Args: { _member_id: string }
        Returns: {
          active_disciples: number
          completed_disciples: number
          success_rate: number
          total_disciples: number
        }[]
      }
      get_member_ids_for_user: { Args: { _user_id: string }; Returns: string[] }
      get_my_regional_context: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_next_dcg_meeting: {
        Args: { _dcg_id: string }
        Returns: {
          event_date: string
          event_id: string
          event_name: string
          is_today: boolean
          is_upcoming: boolean
        }[]
      }
      get_public_payment_capabilities: {
        Args: {
          _region_id?: string
          _tenant_code?: string
          _tenant_type?: string
        }
        Returns: Json
      }
      get_public_region_dcgs: {
        Args: { _region_id: string }
        Returns: {
          description: string
          id: string
          leader_name: string
          location: string
          meeting_day: string
          meeting_time: string
          member_count: number
          name: string
        }[]
      }
      get_region_from_dcg: { Args: { _dcg_id: string }; Returns: string }
      get_user_dcg: { Args: { _user_id: string }; Returns: string }
      get_user_region: { Args: { _user_id: string }; Returns: string }
      has_regional_permission: {
        Args: { _permission: string; _region_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_super_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      is_portal_staff: { Args: { _user_id: string }; Returns: boolean }
      is_principal_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin_user: { Args: { _user_id: string }; Returns: boolean }
      recompute_member_activity: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      run_member_activity_now: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      search_all_donors: {
        Args: { _search?: string }
        Returns: {
          email: string
          first_name: string
          id: string
          last_name: string
          phone: string
          region_id: string
        }[]
      }
      search_all_members: {
        Args: { _search?: string }
        Returns: {
          first_name: string
          id: string
          last_name: string
          member_id: string
        }[]
      }
      search_region_members: {
        Args: { _region_id: string; _search?: string }
        Returns: {
          first_name: string
          id: string
          last_name: string
          member_id: string
        }[]
      }
      user_belongs_to_region: {
        Args: { _region_id: string; _user_id: string }
        Returns: boolean
      }
      wcbn_accept_covenant: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      wcbn_assert_lesson_unlocked: {
        Args: { _lesson_id: string; _member_id: string }
        Returns: undefined
      }
      wcbn_can_access_course: { Args: { _course_id: string }; Returns: boolean }
      wcbn_cancel_fund_subscription: {
        Args: { _subscription_id: string }
        Returns: undefined
      }
      wcbn_complete_lesson: { Args: { _lesson_id: string }; Returns: string }
      wcbn_confirm_payment: {
        Args: {
          _amount?: number
          _invoice_id: string
          _method: string
          _provider: string
          _reference: string
        }
        Returns: string
      }
      wcbn_create_onboarding_invoices: {
        Args: {
          _application_id: string
          _category_id: string
          _cycle: string
          _method: string
        }
        Returns: string
      }
      wcbn_fee_cover_period: {
        Args: { _on?: string }
        Returns: {
          period_end: string
          period_start: string
        }[]
      }
      wcbn_get_quiz: { Args: { _lesson_id: string }; Returns: Json }
      wcbn_has_permission: {
        Args: { _permission: string; _user_id: string }
        Returns: boolean
      }
      wcbn_login_email_for_phone: { Args: { _phone: string }; Returns: string }
      wcbn_member_track: { Args: { _member_id: string }; Returns: string }
      wcbn_my_member_id: { Args: Record<PropertyKey, never>; Returns: string }
      wcbn_submit_application: {
        Args: { _application_id: string }
        Returns: string
      }
      wcbn_submit_mentor_application: {
        Args: { _application_id: string }
        Returns: string
      }
      wcbn_submit_quiz: {
        Args: { _answers: Json; _lesson_id: string }
        Returns: Json
      }
      wcbn_subscribe_to_fund: {
        Args: { _amount: number; _fund_id: string; _note?: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "super_admin" | "regional_admin" | "member" | "dcg_admin"
      communication_message_type:
        | "announcement"
        | "invitation"
        | "reminder"
        | "update"
        | "urgent"
      communication_status:
        | "draft"
        | "sent"
        | "scheduled"
        | "failed"
        | "cancelled"
      dcg_member_role: "Leader" | "Assistant" | "Member"
      discipleship_milestone:
        | "first_visit"
        | "second_visit"
        | "committed"
        | "baptized"
        | "became_member"
        | "serving"
        | "talking_stage"
      discipleship_status: "active" | "completed" | "transferred" | "inactive"
      email_delivery_status:
        | "pending"
        | "sent"
        | "delivered"
        | "bounced"
        | "failed"
        | "complained"
      event_category:
        | "Conference"
        | "Worship"
        | "Revival"
        | "Outreach"
        | "Training"
        | "Workshop"
        | "Community Service"
        | "Bible Study"
        | "Retreat"
        | "Seminar"
        | "DCG Meeting"
        | "Other"
      event_status: "Upcoming" | "Completed" | "Cancelled" | "Draft"
      family_relationship_type:
        | "spouse"
        | "parent"
        | "child"
        | "sibling"
        | "guardian"
        | "other"
      financial_transaction_type: "Income" | "Expense"
      member_status: "active" | "inactive" | "new" | "transferred"
      regional_permission:
        | "dashboard_view"
        | "members_view"
        | "members_create"
        | "members_edit"
        | "members_export"
        | "events_view"
        | "events_create"
        | "events_edit"
        | "events_delete"
        | "finances_view"
        | "finances_create"
        | "finances_edit"
        | "dcg_view"
        | "dcg_create"
        | "dcg_edit"
        | "reports_view"
        | "reports_export"
        | "communication_view"
        | "communication_create"
        | "communication_send"
        | "locations_view"
        | "locations_create"
        | "locations_edit"
        | "fundraising_view"
        | "fundraising_create"
        | "fundraising_edit"
        | "settings_view"
        | "settings_edit"
      regional_plan_initiative_priority: "low" | "medium" | "high"
      regional_plan_initiative_status:
        | "not_started"
        | "in_progress"
        | "done"
        | "blocked"
      regional_plan_period_type: "quarter" | "year" | "custom"
      regional_plan_status: "draft" | "active" | "closed"
      regional_plan_target_category:
        | "growth"
        | "discipleship"
        | "events"
        | "dcg"
        | "finance"
      regional_plan_target_unit: "count" | "currency" | "percent"
      user_role_status: "pending" | "active" | "rejected"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["super_admin", "regional_admin", "member", "dcg_admin"],
      communication_message_type: [
        "announcement",
        "invitation",
        "reminder",
        "update",
        "urgent",
      ],
      communication_status: [
        "draft",
        "sent",
        "scheduled",
        "failed",
        "cancelled",
      ],
      dcg_member_role: ["Leader", "Assistant", "Member"],
      discipleship_milestone: [
        "first_visit",
        "second_visit",
        "committed",
        "baptized",
        "became_member",
        "serving",
        "talking_stage",
      ],
      discipleship_status: ["active", "completed", "transferred", "inactive"],
      email_delivery_status: [
        "pending",
        "sent",
        "delivered",
        "bounced",
        "failed",
        "complained",
      ],
      event_category: [
        "Conference",
        "Worship",
        "Revival",
        "Outreach",
        "Training",
        "Workshop",
        "Community Service",
        "Bible Study",
        "Retreat",
        "Seminar",
        "DCG Meeting",
        "Other",
      ],
      event_status: ["Upcoming", "Completed", "Cancelled", "Draft"],
      family_relationship_type: [
        "spouse",
        "parent",
        "child",
        "sibling",
        "guardian",
        "other",
      ],
      financial_transaction_type: ["Income", "Expense"],
      member_status: ["active", "inactive", "new", "transferred"],
      regional_permission: [
        "dashboard_view",
        "members_view",
        "members_create",
        "members_edit",
        "members_export",
        "events_view",
        "events_create",
        "events_edit",
        "events_delete",
        "finances_view",
        "finances_create",
        "finances_edit",
        "dcg_view",
        "dcg_create",
        "dcg_edit",
        "reports_view",
        "reports_export",
        "communication_view",
        "communication_create",
        "communication_send",
        "locations_view",
        "locations_create",
        "locations_edit",
        "fundraising_view",
        "fundraising_create",
        "fundraising_edit",
        "settings_view",
        "settings_edit",
      ],
      regional_plan_initiative_priority: ["low", "medium", "high"],
      regional_plan_initiative_status: [
        "not_started",
        "in_progress",
        "done",
        "blocked",
      ],
      regional_plan_period_type: ["quarter", "year", "custom"],
      regional_plan_status: ["draft", "active", "closed"],
      regional_plan_target_category: [
        "growth",
        "discipleship",
        "events",
        "dcg",
        "finance",
      ],
      regional_plan_target_unit: ["count", "currency", "percent"],
      user_role_status: ["pending", "active", "rejected"],
    },
  },
} as const
