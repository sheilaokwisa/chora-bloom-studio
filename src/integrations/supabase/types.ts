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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          detail: string | null
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          detail?: string | null
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          detail?: string | null
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          admin_notes: string | null
          child_age: string | null
          created_at: string
          email: string
          event_id: string | null
          id: string
          inbox_status: string
          message: string | null
          parent_name: string
          participants: number | null
          phone: string
          preferred_date: string | null
          program_slug: string | null
          read_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          child_age?: string | null
          created_at?: string
          email: string
          event_id?: string | null
          id?: string
          inbox_status?: string
          message?: string | null
          parent_name: string
          participants?: number | null
          phone: string
          preferred_date?: string | null
          program_slug?: string | null
          read_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          child_age?: string | null
          created_at?: string
          email?: string
          event_id?: string | null
          id?: string
          inbox_status?: string
          message?: string | null
          parent_name?: string
          participants?: number | null
          phone?: string
          preferred_date?: string | null
          program_slug?: string | null
          read_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_records: {
        Row: {
          creator_id: string
          decided_at: string
          granted: boolean
          guardian_id: string
          id: string
          purpose: string
          terms_version: string
        }
        ComputedFields: never
        Insert: {
          creator_id: string
          decided_at?: string
          granted: boolean
          guardian_id: string
          id?: string
          purpose: string
          terms_version?: string
        }
        Update: {
          creator_id?: string
          decided_at?: string
          granted?: boolean
          guardian_id?: string
          id?: string
          purpose?: string
          terms_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
          read_at: string | null
          status: string
          subject: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          read_at?: string | null
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
          read_at?: string | null
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      creator_profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          guardian_id: string
          id: string
          interests: string | null
          moderation_note: string | null
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          guardian_id: string
          id?: string
          interests?: string | null
          moderation_note?: string | null
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          guardian_id?: string
          id?: string
          interests?: string | null
          moderation_note?: string | null
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          capacity: number | null
          cover_url: string | null
          created_at: string
          description: string
          ends_at: string | null
          featured: boolean
          id: string
          location: string | null
          price_text: string | null
          published: boolean
          slug: string
          starts_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          cover_url?: string | null
          created_at?: string
          description: string
          ends_at?: string | null
          featured?: boolean
          id?: string
          location?: string | null
          price_text?: string | null
          published?: boolean
          slug: string
          starts_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          capacity?: number | null
          cover_url?: string | null
          created_at?: string
          description?: string
          ends_at?: string | null
          featured?: boolean
          id?: string
          location?: string | null
          price_text?: string | null
          published?: boolean
          slug?: string
          starts_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          category: string
          created_at: string
          id: string
          published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          category?: string
          created_at?: string
          id?: string
          published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          id?: string
          published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      gallery_images: {
        Row: {
          caption: string | null
          category: string
          created_at: string
          height: number | null
          id: string
          published: boolean
          sort_order: number
          title: string | null
          updated_at: string
          url: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          category?: string
          created_at?: string
          height?: number | null
          id?: string
          published?: boolean
          sort_order?: number
          title?: string | null
          updated_at?: string
          url: string
          width?: number | null
        }
        Update: {
          caption?: string | null
          category?: string
          created_at?: string
          height?: number | null
          id?: string
          published?: boolean
          sort_order?: number
          title?: string | null
          updated_at?: string
          url?: string
          width?: number | null
        }
        Relationships: []
      }
      learning_classes: {
        Row: {
          created_at: string
          ends_on: string | null
          facilitator_id: string
          id: string
          name: string
          program_slug: string | null
          school_id: string
          starts_on: string | null
          status: string
          term_label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on?: string | null
          facilitator_id: string
          id?: string
          name: string
          program_slug?: string | null
          school_id: string
          starts_on?: string | null
          status?: string
          term_label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          facilitator_id?: string
          id?: string
          name?: string
          program_slug?: string | null
          school_id?: string
          starts_on?: string | null
          status?: string
          term_label?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_classes_facilitator_id_fkey"
            columns: ["facilitator_id"]
            isOneToOne: false
            referencedRelation: "learning_facilitators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_classes_program_slug_fkey"
            columns: ["program_slug"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "learning_classes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "learning_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_enrollments: {
        Row: {
          class_id: string
          enrolled_at: string
          id: string
          learner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          enrolled_at?: string
          id?: string
          learner_id: string
          status?: string
        }
        Update: {
          class_id?: string
          enrolled_at?: string
          id?: string
          learner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "learning_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_enrollments_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_facilitators: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      learning_guardian_consents: {
        Row: {
          decided_at: string
          granted: boolean
          id: string
          learner_guardian_id: string
          purpose: string
          recorded_by: string | null
          terms_version: string
        }
        ComputedFields: never
        Insert: {
          decided_at?: string
          granted: boolean
          id?: string
          learner_guardian_id: string
          purpose: string
          recorded_by?: string | null
          terms_version: string
        }
        Update: {
          decided_at?: string
          granted?: boolean
          id?: string
          learner_guardian_id?: string
          purpose?: string
          recorded_by?: string | null
          terms_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_guardian_consents_learner_guardian_id_fkey"
            columns: ["learner_guardian_id"]
            isOneToOne: false
            referencedRelation: "learning_learner_guardians"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_guardians: {
        Row: {
          auth_user_id: string | null
          created_at: string
          email: string | null
          guardian_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          email?: string | null
          guardian_name: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          email?: string | null
          guardian_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      learning_learner_guardians: {
        Row: {
          created_at: string
          guardian_id: string
          id: string
          is_primary_contact: boolean
          learner_id: string
          relationship: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guardian_id: string
          id?: string
          is_primary_contact?: boolean
          learner_id: string
          relationship: string
        }
        Update: {
          created_at?: string
          guardian_id?: string
          id?: string
          is_primary_contact?: boolean
          learner_id?: string
          relationship?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_learner_guardians_guardian_id_fkey"
            columns: ["guardian_id"]
            isOneToOne: false
            referencedRelation: "learning_guardians"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_learner_guardians_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_learners: {
        Row: {
          auth_user_id: string
          created_at: string
          display_name: string
          id: string
          learner_code: string
          school_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          created_at?: string
          display_name: string
          id?: string
          learner_code: string
          school_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          auth_user_id?: string
          created_at?: string
          display_name?: string
          id?: string
          learner_code?: string
          school_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_learners_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "learning_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_lesson_approval_history: {
        Row: {
          acted_by: string | null
          action: string
          created_at: string
          id: string
          lesson_id: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          acted_by?: string | null
          action: string
          created_at?: string
          id?: string
          lesson_id: string
          notes?: string | null
        }
        Update: {
          acted_by?: string | null
          action?: string
          created_at?: string
          id?: string
          lesson_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_lesson_approval_history_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_lessons: {
        Row: {
          approval_status: string
          class_id: string | null
          content: string | null
          created_at: string
          created_by: string | null
          id: string
          module_id: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sort_order: number
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          class_id?: string | null
          content?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          module_id: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sort_order?: number
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approval_status?: string
          class_id?: string | null
          content?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          module_id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sort_order?: number
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_lessons_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "learning_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_module_access: {
        Row: {
          access_status: string
          admin_notes: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          learner_id: string
          module_id: string
          payment_id: string | null
          revoked_at: string | null
          revoked_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_status?: string
          admin_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          learner_id: string
          module_id: string
          payment_id?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          updated_at?: string
        }
        Update: {
          access_status?: string
          admin_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          learner_id?: string
          module_id?: string
          payment_id?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_module_access_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_module_access_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_module_access_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "learning_module_payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_module_access_payment_match_fkey"
            columns: ["payment_id", "learner_id", "module_id"]
            isOneToOne: false
            referencedRelation: "learning_module_payments"
            referencedColumns: ["id", "learner_id", "module_id"]
          },
        ]
      }
      learning_module_access_history: {
        Row: {
          access_id: string
          changed_at: string
          changed_by: string | null
          event_type: string
          id: string
          new_record: Json | null
          old_record: Json | null
        }
        ComputedFields: never
        Insert: {
          access_id: string
          changed_at?: string
          changed_by?: string | null
          event_type: string
          id?: string
          new_record?: Json | null
          old_record?: Json | null
        }
        Update: {
          access_id?: string
          changed_at?: string
          changed_by?: string | null
          event_type?: string
          id?: string
          new_record?: Json | null
          old_record?: Json | null
        }
        Relationships: []
      }
      learning_module_payment_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          event_type: string
          id: string
          new_record: Json | null
          old_record: Json | null
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          event_type: string
          id?: string
          new_record?: Json | null
          old_record?: Json | null
          payment_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          event_type?: string
          id?: string
          new_record?: Json | null
          old_record?: Json | null
          payment_id?: string
        }
        Relationships: []
      }
      learning_module_payments: {
        Row: {
          admin_notes: string | null
          amount: number
          created_at: string
          currency: string
          id: string
          learner_id: string
          module_id: string
          payment_date: string | null
          payment_method: string
          payment_reference: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          updated_at: string
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          amount: number
          created_at?: string
          currency?: string
          id?: string
          learner_id: string
          module_id: string
          payment_date?: string | null
          payment_method: string
          payment_reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
          verification_status?: string
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          learner_id?: string
          module_id?: string
          payment_date?: string | null
          payment_method?: string
          payment_reference?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          updated_at?: string
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_module_payments_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_module_payments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_module_tutor_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string
          id: string
          module_id: string
          tutor_user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string
          id?: string
          module_id: string
          tutor_user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string
          id?: string
          module_id?: string
          tutor_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_module_tutor_assignments_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_modules: {
        Row: {
          created_at: string
          description: string | null
          id: string
          program_slug: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          program_slug: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          program_slug?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_modules_program_slug_fkey"
            columns: ["program_slug"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["slug"]
          },
        ]
      }
      learning_portfolio_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          learner_id: string
          storage_key: string | null
          submission_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          learner_id: string
          storage_key?: string | null
          submission_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          learner_id?: string
          storage_key?: string | null
          submission_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_portfolio_items_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_portfolio_items_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "learning_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_progress: {
        Row: {
          facilitator_notes: string | null
          id: string
          learner_id: string
          lesson_id: string
          progress_state: string
          recorded_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          facilitator_notes?: string | null
          id?: string
          learner_id: string
          lesson_id: string
          progress_state?: string
          recorded_by?: string | null
          updated_at?: string
        }
        Update: {
          facilitator_notes?: string | null
          id?: string
          learner_id?: string
          lesson_id?: string
          progress_state?: string
          recorded_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_progress_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_progress_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "learning_facilitators"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_resources: {
        Row: {
          created_at: string
          external_url: string | null
          id: string
          lesson_id: string | null
          media_type: string
          module_id: string | null
          sort_order: number
          storage_key: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_url?: string | null
          id?: string
          lesson_id?: string | null
          media_type: string
          module_id?: string | null
          sort_order?: number
          storage_key?: string | null
          title: string
        }
        Update: {
          created_at?: string
          external_url?: string | null
          id?: string
          lesson_id?: string | null
          media_type?: string
          module_id?: string | null
          sort_order?: number
          storage_key?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_resources_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_resources_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_roles: {
        Row: {
          assigned_at: string
          assigned_by: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      learning_schools: {
        Row: {
          created_at: string
          id: string
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      learning_submissions: {
        Row: {
          body_text: string | null
          created_at: string
          facilitator_feedback: string | null
          id: string
          learner_id: string
          lesson_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          storage_key: string | null
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_text?: string | null
          created_at?: string
          facilitator_feedback?: string | null
          id?: string
          learner_id: string
          lesson_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          storage_key?: string | null
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          body_text?: string | null
          created_at?: string
          facilitator_feedback?: string | null
          id?: string
          learner_id?: string
          lesson_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          storage_key?: string | null
          submitted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_submissions_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "learning_learners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_submissions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "learning_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "learning_facilitators"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          sort_order: number
          status: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
          status?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          status?: string
        }
        Relationships: []
      }
      marketplace_orders: {
        Row: {
          buyer_contact: string
          buyer_name: string
          commission_kes: number
          commission_rate: number
          created_at: string
          creator_id: string | null
          creator_share_kes: number
          delivery_details: string | null
          delivery_preference: string | null
          id: string
          order_ref: string
          payment_status: string
          product_id: string | null
          product_title: string
          quantity: number
          settlement_status: string
          status: string
          total_kes: number
          unit_price_kes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_contact: string
          buyer_name: string
          commission_kes: number
          commission_rate?: number
          created_at?: string
          creator_id?: string | null
          creator_share_kes: number
          delivery_details?: string | null
          delivery_preference?: string | null
          id?: string
          order_ref: string
          payment_status?: string
          product_id?: string | null
          product_title: string
          quantity?: number
          settlement_status?: string
          status?: string
          total_kes: number
          unit_price_kes: number
          updated_at?: string
        }
        Update: {
          buyer_contact?: string
          buyer_name?: string
          commission_kes?: number
          commission_rate?: number
          created_at?: string
          creator_id?: string | null
          creator_share_kes?: number
          delivery_details?: string | null
          delivery_preference?: string | null
          id?: string
          order_ref?: string
          payment_status?: string
          product_id?: string | null
          product_title?: string
          quantity?: number
          settlement_status?: string
          status?: string
          total_kes?: number
          unit_price_kes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_orders_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "marketplace_products"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_products: {
        Row: {
          approved_at: string | null
          category_id: string | null
          cover_url: string | null
          created_at: string
          creator_id: string
          description: string | null
          id: string
          price_kes: number
          product_type: string
          rejection_reason: string | null
          slug: string
          status: string
          stock: number
          story: string | null
          submitted_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          category_id?: string | null
          cover_url?: string | null
          created_at?: string
          creator_id: string
          description?: string | null
          id?: string
          price_kes?: number
          product_type?: string
          rejection_reason?: string | null
          slug: string
          status?: string
          stock?: number
          story?: string | null
          submitted_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          category_id?: string | null
          cover_url?: string | null
          created_at?: string
          creator_id?: string
          description?: string | null
          id?: string
          price_kes?: number
          product_type?: string
          rejection_reason?: string | null
          slug?: string
          status?: string
          stock?: number
          story?: string | null
          submitted_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "marketplace_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_products_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_settings: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          read_at: string | null
          status: string
          subscribed_at: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          read_at?: string | null
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Update: {
          email?: string
          id?: string
          read_at?: string | null
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          id: string
          note: string | null
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          order_id: string
          status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "marketplace_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      programs: {
        Row: {
          color: string
          created_at: string
          cta: string
          description: string
          features: string[]
          icon: string
          id: string
          published: boolean
          short: string
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          cta?: string
          description: string
          features?: string[]
          icon?: string
          id?: string
          published?: boolean
          short: string
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          cta?: string
          description?: string
          features?: string[]
          icon?: string
          id?: string
          published?: boolean
          short?: string
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_categories: {
        Row: {
          coming_soon_message: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          slug: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coming_soon_message?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          coming_soon_message?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          subtotal: number
          unit_price: number
          variant_id: string | null
          variant_label: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          subtotal: number
          unit_price: number
          variant_id?: string | null
          variant_label?: string | null
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          subtotal?: number
          unit_price?: number
          variant_id?: string | null
          variant_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shop_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shop_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "shop_product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_orders: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string
          id: string
          notes: string | null
          order_number: string
          order_status: string
          payment_method: string
          payment_reference: string | null
          payment_status: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          id?: string
          notes?: string | null
          order_number: string
          order_status?: string
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          id?: string
          notes?: string | null
          order_number?: string
          order_status?: string
          payment_method?: string
          payment_reference?: string | null
          payment_status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      shop_product_variants: {
        Row: {
          created_at: string
          id: string
          price_adjustment: number
          product_id: string
          stock_quantity: number
          variant_name: string
          variant_value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          price_adjustment?: number
          product_id: string
          stock_quantity?: number
          variant_name: string
          variant_value: string
        }
        Update: {
          created_at?: string
          id?: string
          price_adjustment?: number
          product_id?: string
          stock_quantity?: number
          variant_name?: string
          variant_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "shop_products"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_products: {
        Row: {
          availability_status: string
          category_id: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          is_original: boolean
          name: string
          price: number | null
          slug: string
          stock_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability_status?: string
          category_id: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_original?: boolean
          name: string
          price?: number | null
          slug: string
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          availability_status?: string
          category_id?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_original?: boolean
          name?: string
          price?: number | null
          slug?: string
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "shop_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          avatar_url: string | null
          created_at: string
          featured: boolean
          id: string
          name: string
          published: boolean
          quote: string
          rating: number
          role: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          featured?: boolean
          id?: string
          name: string
          published?: boolean
          quote: string
          rating?: number
          role?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          featured?: boolean
          id?: string
          name?: string
          published?: boolean
          quote?: string
          rating?: number
          role?: string | null
          sort_order?: number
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
        ComputedFields: never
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
    }
    Views: {
      admin_inbox: {
        Row: {
          created_at: string | null
          sender_email: string | null
          sender_name: string | null
          sender_phone: string | null
          source_id: string | null
          status: string | null
          summary: string | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_link_learning_guardian: {
        Args: {
          p_guardian_id: string
          p_is_primary_contact?: boolean
          p_learner_id: string
          p_relationship: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      learning_can_manage_object: { Args: { _path: string }; Returns: boolean }
      learning_can_read_lesson: {
        Args: { _lesson_id: string }
        Returns: boolean
      }
      learning_can_read_object: { Args: { _path: string }; Returns: boolean }
      learning_can_upload_object: { Args: { _path: string }; Returns: boolean }
      learning_current_learner_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      learning_facilitator_can_access_learner: {
        Args: { _learner_id: string }
        Returns: boolean
      }
      learning_facilitator_can_access_lesson: {
        Args: { _learner_id: string; _lesson_id: string }
        Returns: boolean
      }
      learning_has_role: { Args: { _role: string }; Returns: boolean }
      learning_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      learning_is_class_facilitator: {
        Args: { _class_id: string }
        Returns: boolean
      }
      learning_is_enrolled_in_class: {
        Args: { _class_id: string }
        Returns: boolean
      }
      learning_list_registered_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          user_id: string
        }[]
      }
      learning_try_uuid: { Args: { _value: string }; Returns: string }
      review_learning_lesson: {
        Args: { _decision: string; _lesson_id: string; _notes?: string }
        Returns: undefined
      }
      submit_learning_lesson_for_review: {
        Args: { _lesson_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "editor" | "viewer"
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
      app_role: ["admin", "editor", "viewer"],
    },
  },
} as const
