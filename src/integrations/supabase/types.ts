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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_controls: {
        Row: {
          chat_locked: boolean
          chat_muted_until: string | null
          reason: string
          suspended: boolean
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_locked?: boolean
          chat_muted_until?: string | null
          reason?: string
          suspended?: boolean
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          chat_locked?: boolean
          chat_muted_until?: string | null
          reason?: string
          suspended?: boolean
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_controls_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_controls_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      account_verification_challenges: {
        Row: {
          challenge: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          kind: string
          origin: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          kind: string
          origin: string
          session_id: string
          user_id: string
        }
        Update: {
          challenge?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          kind?: string
          origin?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_verification_challenges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "account_verification_challenges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      analytics_daily: {
        Row: {
          day: string
          dimension: string
          metric: string
          value: number
        }
        ComputedFields: never
        Insert: {
          day: string
          dimension?: string
          metric: string
          value?: number
        }
        Update: {
          day?: string
          dimension?: string
          metric?: string
          value?: number
        }
        Relationships: []
      }
      analytics_settings: {
        Row: {
          cost_per_design: number
          id: boolean
          monthly_ai_budget: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_per_design?: number
          id?: boolean
          monthly_ai_budget?: number | null
          updated_at?: string
        }
        Update: {
          cost_per_design?: number
          id?: boolean
          monthly_ai_budget?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      app_events: {
        Row: {
          country_code: string | null
          created_at: string
          day: string
          id: number
          ref_id: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          day?: string
          id?: number
          ref_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          country_code?: string | null
          created_at?: string
          day?: string
          id?: number
          ref_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      app_lock_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          success: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          success: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          success?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_lock_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_lock_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_lock_settings: {
        Row: {
          auto_lock_minutes: number
          enabled: boolean
          failed_count: number
          locked_until: string | null
          method: string
          needs_pi_reauth: boolean
          pin_hash: string | null
          pin_length: number | null
          require_admin: boolean
          require_business: boolean
          require_delete: boolean
          require_payments: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_lock_minutes?: number
          enabled?: boolean
          failed_count?: number
          locked_until?: string | null
          method?: string
          needs_pi_reauth?: boolean
          pin_hash?: string | null
          pin_length?: number | null
          require_admin?: boolean
          require_business?: boolean
          require_delete?: boolean
          require_payments?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_lock_minutes?: number
          enabled?: boolean
          failed_count?: number
          locked_until?: string | null
          method?: string
          needs_pi_reauth?: boolean
          pin_hash?: string | null
          pin_length?: number | null
          require_admin?: boolean
          require_business?: boolean
          require_delete?: boolean
          require_payments?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_lock_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_lock_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_lock_unlocks: {
        Row: {
          expires_at: string
          id: string
          session_id: string
          user_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          id?: string
          session_id: string
          user_id: string
          verified_at?: string
        }
        Update: {
          expires_at?: string
          id?: string
          session_id?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_lock_unlocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_lock_unlocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      beauty_flow_permissions: {
        Row: {
          allow_cover: boolean
          allow_music: boolean
          answer: string
          answer_kind: string
          enabled: boolean
          mood: string
          mystery: boolean
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_cover?: boolean
          allow_music?: boolean
          answer?: string
          answer_kind?: string
          enabled?: boolean
          mood?: string
          mystery?: boolean
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_cover?: boolean
          allow_music?: boolean
          answer?: string
          answer_kind?: string
          enabled?: boolean
          mood?: string
          mystery?: boolean
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beauty_flow_permissions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beauty_flow_permissions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beauty_flow_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beauty_flow_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      beauty_mystery_attempts: {
        Row: {
          correct: boolean
          created_at: string
          post_id: string
          resolved: boolean
          suggestion: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          correct: boolean
          created_at?: string
          post_id: string
          resolved?: boolean
          suggestion?: string
          user_id: string
        }
        Update: {
          correct?: boolean
          created_at?: string
          post_id?: string
          resolved?: boolean
          suggestion?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "beauty_mystery_attempts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beauty_mystery_attempts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beauty_mystery_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beauty_mystery_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_claims: {
        Row: {
          contact: string
          created_at: string
          evidence: string
          evidence_kind: string
          id: string
          place_id: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          evidence: string
          evidence_kind?: string
          id?: string
          place_id: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          contact?: string
          created_at?: string
          evidence?: string
          evidence_kind?: string
          id?: string
          place_id?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_claims_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_drafts: {
        Row: {
          data: NonNullable<Json>
          id: string
          place_id: string | null
          step: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          id?: string
          place_id?: string | null
          step?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          place_id?: string | null
          step?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_drafts_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_drafts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_drafts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_insight_events: {
        Row: {
          created_at: string
          day: string
          id: number
          kind: string
          place_id: string
          session_hash: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day?: string
          id?: never
          kind: string
          place_id: string
          session_hash: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          day?: string
          id?: never
          kind?: string
          place_id?: string
          session_hash?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_insight_events_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      business_private_details: {
        Row: {
          licence_number: string
          licence_path: string | null
          place_id: string
          representative_name: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          licence_number?: string
          licence_path?: string | null
          place_id: string
          representative_name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          licence_number?: string
          licence_path?: string | null
          place_id?: string
          representative_name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_private_details_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: true
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_message_reactions: {
        Row: {
          message_id: string
          reaction: string
          reaction_emoji: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_id: string
          reaction: string
          reaction_emoji?: string | null
          user_id: string
        }
        Update: {
          message_id?: string
          reaction?: string
          reaction_emoji?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "country_chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_message_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_message_reports: {
        Row: {
          created_at: string
          id: string
          message_id: string
          reason: string
          report_account: boolean
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          reason: string
          report_account?: boolean
          resolved?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          reason?: string
          report_account?: boolean
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_message_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "country_chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_appeals: {
        Row: {
          checkin_id: string
          created_at: string
          id: string
          reason: string
          resolution: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_id: string
          created_at?: string
          id?: string
          reason: string
          resolution?: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          checkin_id?: string
          created_at?: string
          id?: string
          reason?: string
          resolution?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checkin_appeals_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "place_checkins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_attempts: {
        Row: {
          created_at: string
          nonce: string
          outcome: string
          place_id: string | null
          reference_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          nonce: string
          outcome?: string
          place_id?: string | null
          reference_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          nonce?: string
          outcome?: string
          place_id?: string | null
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      checkin_backup_20261130: {
        Row: {
          backed_up_at: string | null
          rec: Json | null
          src: string | null
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string | null
          rec?: Json | null
          src?: string | null
        }
        Update: {
          backed_up_at?: string | null
          rec?: Json | null
          src?: string | null
        }
        Relationships: []
      }
      comment_reactions: {
        Row: {
          comment_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          reaction: string
          user_id: string
        }
        Update: {
          comment_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reactions_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          body: string
          created_at: string
          id: string
          metric_eligible: boolean
          moderation_decision: string
          moderation_reason: string
          parent_id: string | null
          post_id: string
          reply_mention_user_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          metric_eligible?: boolean
          moderation_decision?: string
          moderation_reason?: string
          parent_id?: string | null
          post_id: string
          reply_mention_user_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          metric_eligible?: boolean
          moderation_decision?: string
          moderation_reason?: string
          parent_id?: string | null
          post_id?: string
          reply_mention_user_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_translation_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          lease_until: string
          model: string
          target_language: string
          translated_text: string | null
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at?: string
          lease_until?: string
          model: string
          target_language: string
          translated_text?: string | null
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          lease_until?: string
          model?: string
          target_language?: string
          translated_text?: string | null
        }
        Relationships: []
      }
      country_chat_messages: {
        Row: {
          body: string
          country: string
          created_at: string
          id: string
          image_path: string | null
          is_test: boolean
          language: string
          reply_to: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          country: string
          created_at?: string
          id?: string
          image_path?: string | null
          is_test?: boolean
          language?: string
          reply_to?: string | null
          status?: string
          user_id: string
        }
        Update: {
          body?: string
          country?: string
          created_at?: string
          id?: string
          image_path?: string | null
          is_test?: boolean
          language?: string
          reply_to?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "country_chat_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "country_chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "country_chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dev_login_attempts: {
        Row: {
          admitted: boolean
          created_at: string
          id: string
          origin_host: string
          outcome: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admitted?: boolean
          created_at?: string
          id?: string
          origin_host: string
          outcome?: string
          user_id?: string | null
        }
        Update: {
          admitted?: boolean
          created_at?: string
          id?: string
          origin_host?: string
          outcome?: string
          user_id?: string | null
        }
        Relationships: []
      }
      device_verification_keys: {
        Row: {
          backed_up: boolean
          counter: number
          created_at: string
          credential_id: string
          device_type: string
          last_verified_at: string | null
          origin: string
          public_key: string
          transports: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backed_up: boolean
          counter?: number
          created_at?: string
          credential_id: string
          device_type: string
          last_verified_at?: string | null
          origin: string
          public_key: string
          transports?: NonNullable<Json>
          user_id: string
        }
        Update: {
          backed_up?: boolean
          counter?: number
          created_at?: string
          credential_id?: string
          device_type?: string
          last_verified_at?: string | null
          origin?: string
          public_key?: string
          transports?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_verification_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_verification_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rate_cache: {
        Row: {
          checked_at: string | null
          fiat: NonNullable<Json>
          fiat_at: string | null
          fiat_dates: NonNullable<Json>
          fiat_error: string
          id: string
          lease_until: string | null
          pi_api_calls: number
          pi_at: string | null
          pi_checked_at: string | null
          pi_error: string
          pi_source: string
          pi_status: string
          pi_usd: number | null
          refresh_seconds: number
          retry_after: string | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          fiat?: NonNullable<Json>
          fiat_at?: string | null
          fiat_dates?: NonNullable<Json>
          fiat_error?: string
          id: string
          lease_until?: string | null
          pi_api_calls?: number
          pi_at?: string | null
          pi_checked_at?: string | null
          pi_error?: string
          pi_source?: string
          pi_status?: string
          pi_usd?: number | null
          refresh_seconds?: number
          retry_after?: string | null
        }
        Update: {
          checked_at?: string | null
          fiat?: NonNullable<Json>
          fiat_at?: string | null
          fiat_dates?: NonNullable<Json>
          fiat_error?: string
          id?: string
          lease_until?: string | null
          pi_api_calls?: number
          pi_at?: string | null
          pi_checked_at?: string | null
          pi_error?: string
          pi_source?: string
          pi_status?: string
          pi_usd?: number | null
          refresh_seconds?: number
          retry_after?: string | null
        }
        Relationships: []
      }
      explorer_checkin_appeals: {
        Row: {
          checkin_id: string
          created_at: string
          id: string
          reason: string
          resolution: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkin_id: string
          created_at?: string
          id?: string
          reason: string
          resolution?: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          checkin_id?: string
          created_at?: string
          id?: string
          reason?: string
          resolution?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "explorer_checkin_appeals_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "explorer_checkins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "explorer_checkin_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "explorer_checkin_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      explorer_checkins: {
        Row: {
          accuracy_m: number
          canonical_key: string
          country_code: string
          created_at: string
          distance_m: number
          id: string
          locality: string
          place_id: string | null
          reference_id: string | null
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          signals: string[]
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m: number
          canonical_key: string
          country_code?: string
          created_at?: string
          distance_m: number
          id?: string
          locality?: string
          place_id?: string | null
          reference_id?: string | null
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signals?: string[]
          status: string
          user_id: string
        }
        Update: {
          accuracy_m?: number
          canonical_key?: string
          country_code?: string
          created_at?: string
          distance_m?: number
          id?: string
          locality?: string
          place_id?: string | null
          reference_id?: string | null
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signals?: string[]
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "explorer_checkins_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "explorer_checkins_reference_id_fkey"
            columns: ["reference_id"]
            isOneToOne: false
            referencedRelation: "reference_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "explorer_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "explorer_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          place_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          place_id: string
          user_id: string
        }
        Update: {
          place_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      flight_agent_profiles: {
        Row: {
          accepts_pi: boolean
          airlines: string[]
          departure_countries: string[]
          destinations: string[]
          place_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepts_pi?: boolean
          airlines?: string[]
          departure_countries?: string[]
          destinations?: string[]
          place_id: string
          updated_at?: string
        }
        Update: {
          accepts_pi?: boolean
          airlines?: string[]
          departure_countries?: string[]
          destinations?: string[]
          place_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "flight_agent_profiles_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: true
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      flight_quote_requests: {
        Row: {
          agent_note: string | null
          agent_place_id: string
          created_at: string
          destination: string
          end_date: string
          flight_option: string
          id: string
          origin: string
          quote_fiat: number | null
          quote_fiat_currency: string | null
          quote_pi: number | null
          start_date: string
          status: string
          travelers: number
          updated_at: string
          user_id: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          agent_note?: string | null
          agent_place_id: string
          created_at?: string
          destination: string
          end_date: string
          flight_option?: string
          id?: string
          origin: string
          quote_fiat?: number | null
          quote_fiat_currency?: string | null
          quote_pi?: number | null
          start_date: string
          status?: string
          travelers: number
          updated_at?: string
          user_id: string
          valid_until?: string | null
        }
        Update: {
          agent_note?: string | null
          agent_place_id?: string
          created_at?: string
          destination?: string
          end_date?: string
          flight_option?: string
          id?: string
          origin?: string
          quote_fiat?: number | null
          quote_fiat_currency?: string | null
          quote_pi?: number | null
          start_date?: string
          status?: string
          travelers?: number
          updated_at?: string
          user_id?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "flight_quote_requests_agent_place_id_fkey"
            columns: ["agent_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      flow_music_tracks: {
        Row: {
          active: boolean
          author: string
          duration: number
          editing_allowed: boolean
          evidence: string
          id: string
          license: string
          license_url: string
          moods: string[]
          path: string
          redistribution_allowed: boolean
          reviewed_by: string | null
          sha256: string
          source_url: string
          sync_allowed: boolean
          title: string
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          author: string
          duration: number
          editing_allowed?: boolean
          evidence: string
          id?: string
          license: string
          license_url: string
          moods: string[]
          path: string
          redistribution_allowed?: boolean
          reviewed_by?: string | null
          sha256: string
          source_url: string
          sync_allowed?: boolean
          title: string
          updated_at?: string
          verified?: boolean
        }
        Update: {
          active?: boolean
          author?: string
          duration?: number
          editing_allowed?: boolean
          evidence?: string
          id?: string
          license?: string
          license_url?: string
          moods?: string[]
          path?: string
          redistribution_allowed?: boolean
          reviewed_by?: string | null
          sha256?: string
          source_url?: string
          sync_allowed?: boolean
          title?: string
          updated_at?: string
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "flow_music_tracks_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flow_music_tracks_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fraud_appeals: {
        Row: {
          case_id: string
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fraud_appeals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: true
            referencedRelation: "fraud_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      fraud_cases: {
        Row: {
          created_at: string
          id: string
          metadata: NonNullable<Json>
          post_id: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          reward_key: string
          reward_type: string
          signals: string[]
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          post_id: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_key: string
          reward_type: string
          signals: string[]
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          post_id?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_key?: string
          reward_type?: string
          signals?: string[]
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fraud_cases_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_cases_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_cases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_cases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      geographic_regions: {
        Row: {
          active: boolean
          id: string
          kind: string
          name: string
          name_vi: string
          parent_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          kind?: string
          name: string
          name_vi: string
          parent_id?: string | null
        }
        Update: {
          active?: boolean
          id?: string
          kind?: string
          name?: string
          name_vi?: string
          parent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "geographic_regions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "geographic_regions"
            referencedColumns: ["id"]
          },
        ]
      }
      journey_ai_cache: {
        Row: {
          created_at: string
          expires_at: string
          input_hash: string
          plan: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          input_hash: string
          plan: NonNullable<Json>
        }
        Update: {
          created_at?: string
          expires_at?: string
          input_hash?: string
          plan?: NonNullable<Json>
        }
        Relationships: []
      }
      journey_ai_usage: {
        Row: {
          day: string
          designs: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          designs?: number
          user_id: string
        }
        Update: {
          day?: string
          designs?: number
          user_id?: string
        }
        Relationships: []
      }
      journey_guide_seen: {
        Row: {
          guide_id: string
          shown_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          guide_id: string
          shown_at?: string
          user_id: string
        }
        Update: {
          guide_id?: string
          shown_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journey_guide_seen_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "travel_references"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journey_guide_seen_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journey_guide_seen_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journeys: {
        Row: {
          activities: NonNullable<Json>
          ai_plan: Json | null
          budget: number | null
          created_at: string
          currency_code: string
          destination_country: string | null
          end_date: string
          id: string
          interests: string[]
          nationality: string | null
          revision: number
          start_date: string
          stops: NonNullable<Json>
          title: string
          travelers: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activities?: NonNullable<Json>
          ai_plan?: Json | null
          budget?: number | null
          created_at?: string
          currency_code: string
          destination_country?: string | null
          end_date: string
          id?: string
          interests?: string[]
          nationality?: string | null
          revision?: number
          start_date: string
          stops?: NonNullable<Json>
          title: string
          travelers: number
          updated_at?: string
          user_id: string
        }
        Update: {
          activities?: NonNullable<Json>
          ai_plan?: Json | null
          budget?: number | null
          created_at?: string
          currency_code?: string
          destination_country?: string | null
          end_date?: string
          id?: string
          interests?: string[]
          nationality?: string | null
          revision?: number
          start_date?: string
          stops?: NonNullable<Json>
          title?: string
          travelers?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journeys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journeys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      likes: {
        Row: {
          created_at: string
          metric_eligible: boolean
          post_id: string
          reaction: string
          reaction_emoji: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          metric_eligible?: boolean
          post_id: string
          reaction?: string
          reaction_emoji?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          metric_eligible?: boolean
          post_id?: string
          reaction?: string
          reaction_emoji?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      location_lookup_cache: {
        Row: {
          cache_key: string
          expires_at: string
          payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          expires_at: string
          payload: NonNullable<Json>
        }
        Update: {
          cache_key?: string
          expires_at?: string
          payload?: NonNullable<Json>
        }
        Relationships: []
      }
      location_lookup_lease: {
        Row: {
          id: string
          next_allowed_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          next_allowed_at?: string
        }
        Update: {
          id?: string
          next_allowed_at?: string
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          ai_calls: number
          authenticity: string
          cache_hits: number
          checked_at: string | null
          created_at: string
          height: number | null
          lease_until: string | null
          media_type: string
          metadata: NonNullable<Json>
          perceptual_hash: unknown
          policy_version: string
          reason: string
          safety: string
          sha256: string
          video_evidence: NonNullable<Json>
          width: number | null
        }
        ComputedFields: never
        Insert: {
          ai_calls?: number
          authenticity?: string
          cache_hits?: number
          checked_at?: string | null
          created_at?: string
          height?: number | null
          lease_until?: string | null
          media_type: string
          metadata?: NonNullable<Json>
          perceptual_hash?: unknown
          policy_version: string
          reason?: string
          safety?: string
          sha256: string
          video_evidence?: NonNullable<Json>
          width?: number | null
        }
        Update: {
          ai_calls?: number
          authenticity?: string
          cache_hits?: number
          checked_at?: string | null
          created_at?: string
          height?: number | null
          lease_until?: string | null
          media_type?: string
          metadata?: NonNullable<Json>
          perceptual_hash?: unknown
          policy_version?: string
          reason?: string
          safety?: string
          sha256?: string
          video_evidence?: NonNullable<Json>
          width?: number | null
        }
        Relationships: []
      }
      media_occurrences: {
        Row: {
          bucket: string
          created_at: string
          decision: string
          duplicate_count: number
          duplicate_kind: string
          entity_id: string
          entity_type: string
          id: string
          path: string
          reason: string
          revision: number
          sha256: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          created_at?: string
          decision?: string
          duplicate_count?: number
          duplicate_kind?: string
          entity_id: string
          entity_type: string
          id?: string
          path: string
          reason?: string
          revision?: number
          sha256: string
          source?: string
          user_id: string
        }
        Update: {
          bucket?: string
          created_at?: string
          decision?: string
          duplicate_count?: number
          duplicate_kind?: string
          entity_id?: string
          entity_type?: string
          id?: string
          path?: string
          reason?: string
          revision?: number
          sha256?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_occurrences_sha256_fkey"
            columns: ["sha256"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["sha256"]
          },
        ]
      }
      media_upload_admissions: {
        Row: {
          bucket: string
          bytes: number
          capture_evidence: Json | null
          created_at: string
          expires_at: string
          id: string
          path: string
          sha256: string | null
          state: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          bytes: number
          capture_evidence?: Json | null
          created_at?: string
          expires_at?: string
          id?: string
          path: string
          sha256?: string | null
          state?: string
          user_id: string
        }
        Update: {
          bucket?: string
          bytes?: number
          capture_evidence?: Json | null
          created_at?: string
          expires_at?: string
          id?: string
          path?: string
          sha256?: string | null
          state?: string
          user_id?: string
        }
        Relationships: []
      }
      media_upload_settings: {
        Row: {
          daily_bytes: number
          daily_processing: number
          id: boolean
          stopped: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          daily_bytes?: number
          daily_processing?: number
          id?: boolean
          stopped?: boolean
          updated_at?: string
        }
        Update: {
          daily_bytes?: number
          daily_processing?: number
          id?: boolean
          stopped?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      member_blocks: {
        Row: {
          blocked_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          blocked_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_blocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_blocks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_language_preferences: {
        Row: {
          auto_translate: boolean
          language_code: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_translate?: boolean
          language_code?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_translate?: boolean
          language_code?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_language_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_language_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_reuse_preferences: {
        Row: {
          allow_cover: boolean
          allow_download: boolean
          allow_flow: boolean
          allow_music: boolean
          audience: string
          comments_policy: string
          discoverable: boolean
          sharing_policy: string
          tagging_policy: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_cover?: boolean
          allow_download?: boolean
          allow_flow?: boolean
          allow_music?: boolean
          audience?: string
          comments_policy?: string
          discoverable?: boolean
          sharing_policy?: string
          tagging_policy?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_cover?: boolean
          allow_download?: boolean
          allow_flow?: boolean
          allow_music?: boolean
          audience?: string
          comments_policy?: string
          discoverable?: boolean
          sharing_policy?: string
          tagging_policy?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      moderation_appeals: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          post_id: string | null
          reason: string
          resolution: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason: string
          resolution?: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason?: string
          resolution?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_appeals_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_appeals_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_appeals_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mystery_removal_backup: {
        Row: {
          backed_up_at: string
          id: string
          record: NonNullable<Json>
          source: string
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string
          id?: string
          record: NonNullable<Json>
          source: string
        }
        Update: {
          backed_up_at?: string
          id?: string
          record?: NonNullable<Json>
          source?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          muted_types: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          muted_types?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          muted_types?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_count: number
          actor_id: string | null
          actor_ids: string[]
          comment_id: string | null
          created_at: string
          emoji: string
          group_key: string
          id: string
          place_id: string | null
          post_id: string | null
          quote_id: string | null
          read_at: string | null
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_count?: number
          actor_id?: string | null
          actor_ids?: string[]
          comment_id?: string | null
          created_at?: string
          emoji?: string
          group_key: string
          id?: string
          place_id?: string | null
          post_id?: string | null
          quote_id?: string | null
          read_at?: string | null
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          actor_count?: number
          actor_id?: string | null
          actor_ids?: string[]
          comment_id?: string | null
          created_at?: string
          emoji?: string
          group_key?: string
          id?: string
          place_id?: string | null
          post_id?: string | null
          quote_id?: string | null
          read_at?: string | null
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "flight_quote_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      official_place_photos: {
        Row: {
          author: string
          country: string
          created_at: string
          id: string
          image_path: string
          lat: number | null
          license: string
          license_url: string
          lon: number | null
          place_en: string
          place_vi: string
          source: string
          wikidata: string | null
        }
        ComputedFields: never
        Insert: {
          author: string
          country: string
          created_at?: string
          id?: string
          image_path: string
          lat?: number | null
          license: string
          license_url?: string
          lon?: number | null
          place_en: string
          place_vi?: string
          source: string
          wikidata?: string | null
        }
        Update: {
          author?: string
          country?: string
          created_at?: string
          id?: string
          image_path?: string
          lat?: number | null
          license?: string
          license_url?: string
          lon?: number | null
          place_en?: string
          place_vi?: string
          source?: string
          wikidata?: string | null
        }
        Relationships: []
      }
      passport_badge_awards: {
        Row: {
          awarded_at: string
          awarded_by: string
          badge_id: string
          evidence: string
          id: string
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string
          awarded_by: string
          badge_id: string
          evidence: string
          id?: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          awarded_at?: string
          awarded_by?: string
          badge_id?: string
          evidence?: string
          id?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "passport_badge_awards_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "passport_badge_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passport_badge_awards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passport_badge_awards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      passport_badge_definitions: {
        Row: {
          active: boolean
          criteria: string
          en: string
          id: string
          min_points: number
          require_business: boolean
          vi: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          criteria?: string
          en: string
          id: string
          min_points?: number
          require_business?: boolean
          vi: string
        }
        Update: {
          active?: boolean
          criteria?: string
          en?: string
          id?: string
          min_points?: number
          require_business?: boolean
          vi?: string
        }
        Relationships: []
      }
      passport_points: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          metadata: NonNullable<Json>
          reason: string
          reward_key: string | null
          reward_type: string
          source_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          reason: string
          reward_key?: string | null
          reward_type?: string
          source_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          reason?: string
          reward_key?: string | null
          reward_type?: string
          source_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "passport_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passport_points_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      passport_ranks: {
        Row: {
          active: boolean
          en: string
          frame: string
          id: string
          min: number
          vi: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          en: string
          frame: string
          id: string
          min: number
          vi: string
        }
        Update: {
          active?: boolean
          en?: string
          frame?: string
          id?: string
          min?: number
          vi?: string
        }
        Relationships: []
      }
      payment_corrections: {
        Row: {
          created_at: string
          id: string
          methods: string[]
          note: string
          place_id: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          methods: string[]
          note: string
          place_id: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          methods?: string[]
          note?: string
          place_id?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_corrections_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_corrections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_corrections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_development_settings: {
        Row: {
          development_origin: string | null
          enabled: boolean
          id: boolean
          network: string
          payments_enabled: boolean
          registered_testnet: boolean
          sdk_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          development_origin?: string | null
          enabled?: boolean
          id?: boolean
          network?: string
          payments_enabled?: boolean
          registered_testnet?: boolean
          sdk_mode?: string
          updated_at?: string
        }
        Update: {
          development_origin?: string | null
          enabled?: boolean
          id?: boolean
          network?: string
          payments_enabled?: boolean
          registered_testnet?: boolean
          sdk_mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      pi_identity_links: {
        Row: {
          network: string
          pi_uid: string
          pi_username: string
          user_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          network?: string
          pi_uid: string
          pi_username: string
          user_id: string
          verified_at?: string
        }
        Update: {
          network?: string
          pi_uid?: string
          pi_username?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pi_identity_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_identity_links_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_orders: {
        Row: {
          amount_pi: number
          created_at: string
          fiat_amount: number | null
          fiat_currency: string | null
          id: string
          item_id: string | null
          item_name: string
          kind: string
          memo: string
          payer_id: string
          payment_id: string | null
          pi_usd: number | null
          place_id: string | null
          quote_expires_at: string
          sandbox: boolean
          status: string
          txid: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_pi: number
          created_at?: string
          fiat_amount?: number | null
          fiat_currency?: string | null
          id?: string
          item_id?: string | null
          item_name?: string
          kind: string
          memo: string
          payer_id: string
          payment_id?: string | null
          pi_usd?: number | null
          place_id?: string | null
          quote_expires_at: string
          sandbox?: boolean
          status?: string
          txid?: string | null
          updated_at?: string
        }
        Update: {
          amount_pi?: number
          created_at?: string
          fiat_amount?: number | null
          fiat_currency?: string | null
          id?: string
          item_id?: string | null
          item_name?: string
          kind?: string
          memo?: string
          payer_id?: string
          payment_id?: string | null
          pi_usd?: number | null
          place_id?: string | null
          quote_expires_at?: string
          sandbox?: boolean
          status?: string
          txid?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pi_orders_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "place_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_orders_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_orders_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pi_orders_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_payment_events: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          id: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          order_id: string
          status: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pi_payment_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "pi_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      pi_price_samples: {
        Row: {
          error: string
          fetched_at: string
          id: string
          price_usd: number | null
          source: string
          source_updated_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          error?: string
          fetched_at?: string
          id?: string
          price_usd?: number | null
          source?: string
          source_updated_at?: string | null
          status: string
        }
        Update: {
          error?: string
          fetched_at?: string
          id?: string
          price_usd?: number | null
          source?: string
          source_updated_at?: string | null
          status?: string
        }
        Relationships: []
      }
      pi_security_events: {
        Row: {
          action: string
          created_at: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      place_categories: {
        Row: {
          active: boolean
          id: string
          name: string
          name_vi: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          name: string
          name_vi: string
          slug: string
          sort_order?: number
        }
        Update: {
          active?: boolean
          id?: string
          name?: string
          name_vi?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      place_checkins: {
        Row: {
          accuracy_m: number
          country_code: string
          created_at: string
          distance_m: number
          id: string
          locality: string
          place_id: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          signals: string[]
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m: number
          country_code?: string
          created_at?: string
          distance_m: number
          id?: string
          locality?: string
          place_id: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signals?: string[]
          status: string
          user_id: string
        }
        Update: {
          accuracy_m?: number
          country_code?: string
          created_at?: string
          distance_m?: number
          id?: string
          locality?: string
          place_id?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signals?: string[]
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "place_checkins_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      place_items: {
        Row: {
          active: boolean
          created_at: string
          currency_code: string
          description: string
          description_vi: string
          id: string
          kind: string
          name: string
          name_vi: string
          place_id: string
          price_amount: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          currency_code?: string
          description?: string
          description_vi?: string
          id?: string
          kind: string
          name: string
          name_vi?: string
          place_id: string
          price_amount?: number | null
          sort_order?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          currency_code?: string
          description?: string
          description_vi?: string
          id?: string
          kind?: string
          name?: string
          name_vi?: string
          place_id?: string
          price_amount?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "place_items_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      place_ratings: {
        Row: {
          created_at: string
          evidence_kind: string
          id: string
          place_id: string
          review_note: string
          reviewed_by: string | null
          revision: number
          stars: number
          status: string
          updated_at: string
          user_id: string
          visit_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence_kind?: string
          id?: string
          place_id: string
          review_note?: string
          reviewed_by?: string | null
          revision?: number
          stars: number
          status?: string
          updated_at?: string
          user_id: string
          visit_date?: string | null
        }
        Update: {
          created_at?: string
          evidence_kind?: string
          id?: string
          place_id?: string
          review_note?: string
          reviewed_by?: string | null
          revision?: number
          stars?: number
          status?: string
          updated_at?: string
          user_id?: string
          visit_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "place_ratings_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "place_ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      places: {
        Row: {
          accepted_cryptocurrencies: string[]
          address: string
          business_status: string
          business_template: string | null
          business_templates: string[]
          category: string
          category_details: NonNullable<Json>
          category_id: string | null
          city: string
          contact: string
          contributor_id: string | null
          coordinate_source: string
          country_code: string
          cover_path: string | null
          created_at: string
          currency_code: string
          deleted_at: string | null
          delivery_links: NonNullable<Json>
          description: string
          description_vi: string
          featured: boolean
          gallery_paths: string[]
          google_maps_url: string
          id: string
          image_key: string
          is_business: boolean
          is_demo: boolean
          is_published: boolean
          is_test: boolean
          latest_experience: string | null
          latitude: number | null
          listing_decision: string
          listing_reason: string
          listing_revision: number
          locality: string
          locality_code: string | null
          location_precision: string | null
          longitude: number | null
          media_review_state: string
          name: string
          name_vi: string
          opening_hours: string
          owner_id: string | null
          payment_methods: string[]
          payment_methods_note: string
          payment_methods_verified: boolean
          price_vnd: number | null
          province: string
          province_code: string | null
          reference_id: string | null
          region_id: string | null
          reliable_rating: number | null
          reliable_rating_count: number
          room_booking_url: string
          season_months: number[]
          serves_beer: boolean
          service_links: NonNullable<Json>
          status_as_of: string | null
          translations: NonNullable<Json>
          updated_at: string
          vegetarian: boolean
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          accepted_cryptocurrencies?: string[]
          address?: string
          business_status?: string
          business_template?: string | null
          business_templates?: string[]
          category: string
          category_details?: NonNullable<Json>
          category_id?: string | null
          city?: string
          contact?: string
          contributor_id?: string | null
          coordinate_source?: string
          country_code?: string
          cover_path?: string | null
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          delivery_links?: NonNullable<Json>
          description?: string
          description_vi?: string
          featured?: boolean
          gallery_paths?: string[]
          google_maps_url?: string
          id?: string
          image_key?: string
          is_business?: boolean
          is_demo?: boolean
          is_published?: boolean
          is_test?: boolean
          latest_experience?: string | null
          latitude?: number | null
          listing_decision?: string
          listing_reason?: string
          listing_revision?: number
          locality?: string
          locality_code?: string | null
          location_precision?: string | null
          longitude?: number | null
          media_review_state?: string
          name: string
          name_vi: string
          opening_hours?: string
          owner_id?: string | null
          payment_methods?: string[]
          payment_methods_note?: string
          payment_methods_verified?: boolean
          price_vnd?: number | null
          province?: string
          province_code?: string | null
          reference_id?: string | null
          region_id?: string | null
          reliable_rating?: number | null
          reliable_rating_count?: number
          room_booking_url?: string
          season_months?: number[]
          serves_beer?: boolean
          service_links?: NonNullable<Json>
          status_as_of?: string | null
          translations?: NonNullable<Json>
          updated_at?: string
          vegetarian?: boolean
          verified?: boolean
        }
        Update: {
          accepted_cryptocurrencies?: string[]
          address?: string
          business_status?: string
          business_template?: string | null
          business_templates?: string[]
          category?: string
          category_details?: NonNullable<Json>
          category_id?: string | null
          city?: string
          contact?: string
          contributor_id?: string | null
          coordinate_source?: string
          country_code?: string
          cover_path?: string | null
          created_at?: string
          currency_code?: string
          deleted_at?: string | null
          delivery_links?: NonNullable<Json>
          description?: string
          description_vi?: string
          featured?: boolean
          gallery_paths?: string[]
          google_maps_url?: string
          id?: string
          image_key?: string
          is_business?: boolean
          is_demo?: boolean
          is_published?: boolean
          is_test?: boolean
          latest_experience?: string | null
          latitude?: number | null
          listing_decision?: string
          listing_reason?: string
          listing_revision?: number
          locality?: string
          locality_code?: string | null
          location_precision?: string | null
          longitude?: number | null
          media_review_state?: string
          name?: string
          name_vi?: string
          opening_hours?: string
          owner_id?: string | null
          payment_methods?: string[]
          payment_methods_note?: string
          payment_methods_verified?: boolean
          price_vnd?: number | null
          province?: string
          province_code?: string | null
          reference_id?: string | null
          region_id?: string | null
          reliable_rating?: number | null
          reliable_rating_count?: number
          room_booking_url?: string
          season_months?: number[]
          serves_beer?: boolean
          service_links?: NonNullable<Json>
          status_as_of?: string | null
          translations?: NonNullable<Json>
          updated_at?: string
          vegetarian?: boolean
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "places_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "place_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_contributor_id_fkey"
            columns: ["contributor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_contributor_id_fkey"
            columns: ["contributor_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_reference_id_fkey"
            columns: ["reference_id"]
            isOneToOne: false
            referencedRelation: "reference_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "places_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "geographic_regions"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_acknowledgements: {
        Row: {
          acknowledged_at: string
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string
          user_id: string
          version: string
        }
        Update: {
          acknowledged_at?: string
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_acknowledgements_version_fkey"
            columns: ["version"]
            isOneToOne: false
            referencedRelation: "policy_versions"
            referencedColumns: ["version"]
          },
        ]
      }
      policy_versions: {
        Row: {
          effective_date: string
          is_draft: boolean
          material: boolean
          summary: string
          version: string
        }
        ComputedFields: never
        Insert: {
          effective_date: string
          is_draft?: boolean
          material?: boolean
          summary: string
          version: string
        }
        Update: {
          effective_date?: string
          is_draft?: boolean
          material?: boolean
          summary?: string
          version?: string
        }
        Relationships: []
      }
      post_location_evidence: {
        Row: {
          captured_at: string | null
          checked_at: string
          country_code: string | null
          latitude: number | null
          locality: string
          longitude: number | null
          post_id: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string | null
          checked_at?: string
          country_code?: string | null
          latitude?: number | null
          locality?: string
          longitude?: number | null
          post_id: string
          source?: string
          user_id: string
        }
        Update: {
          captured_at?: string | null
          checked_at?: string
          country_code?: string | null
          latitude?: number | null
          locality?: string
          longitude?: number | null
          post_id?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_location_evidence_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_location_evidence_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_location_evidence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_location_evidence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_pins: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_pins_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_pins_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_poll_votes: {
        Row: {
          created_at: string
          option_index: number
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_index: number
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_index?: number
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_poll_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_poll_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          address: string
          allow_download: boolean
          attachments: NonNullable<Json>
          audience: string
          body: string
          business_name: string
          comments_policy: string
          created_at: string
          discoverable: boolean
          edited_at: string | null
          feed_published_at: string | null
          feeling: string
          firsthand_confirmed: boolean
          flow_payload: NonNullable<Json>
          food_name: string
          forum_country: string | null
          forum_media_checked: boolean
          gallery_country: string | null
          google_maps_url: string
          gps_consent: boolean
          id: string
          is_draft: boolean
          is_feedback: boolean
          is_flow: boolean
          is_gallery: boolean
          is_share: boolean
          is_simple_moment: boolean
          is_test: boolean
          language: string
          latitude: number | null
          link_url: string | null
          location_visibility: string
          longitude: number | null
          media_path: string | null
          media_review_state: string
          media_type: string | null
          media_visibility: string
          metric_eligible: boolean
          moderation_decision: string
          moderation_reason: string
          original_media_verified: boolean
          photo_provenance: NonNullable<Json>
          place_id: string | null
          poll: Json | null
          price_vnd: number | null
          privacy_version: number
          rating: number | null
          reshare_of: string | null
          review_items: NonNullable<Json>
          revision: number
          reward_eligible: boolean
          sharing_policy: string
          status: string
          suggested_place: string
          tagging_policy: string
          user_id: string
          verified_visit: boolean
          visit_date: string | null
          beauty_photo_identity: boolean | null
          safe_flow_media: boolean | null
          video_post_checked: boolean | null
        }
        ComputedFields:
          | "beauty_photo_identity"
          | "safe_flow_media"
          | "video_post_checked"
        Insert: {
          address?: string
          allow_download?: boolean
          attachments?: NonNullable<Json>
          audience?: string
          body: string
          business_name?: string
          comments_policy?: string
          created_at?: string
          discoverable?: boolean
          edited_at?: string | null
          feed_published_at?: string | null
          feeling?: string
          firsthand_confirmed?: boolean
          flow_payload?: NonNullable<Json>
          food_name?: string
          forum_country?: string | null
          forum_media_checked?: boolean
          gallery_country?: string | null
          google_maps_url?: string
          gps_consent?: boolean
          id?: string
          is_draft?: boolean
          is_feedback?: boolean
          is_flow?: boolean
          is_gallery?: boolean
          is_share?: boolean
          is_simple_moment?: boolean
          is_test?: boolean
          language?: string
          latitude?: number | null
          link_url?: string | null
          location_visibility?: string
          longitude?: number | null
          media_path?: string | null
          media_review_state?: string
          media_type?: string | null
          media_visibility?: string
          metric_eligible?: boolean
          moderation_decision?: string
          moderation_reason?: string
          original_media_verified?: boolean
          photo_provenance?: NonNullable<Json>
          place_id?: string | null
          poll?: Json | null
          price_vnd?: number | null
          privacy_version?: number
          rating?: number | null
          reshare_of?: string | null
          review_items?: NonNullable<Json>
          revision?: number
          reward_eligible?: boolean
          sharing_policy?: string
          status?: string
          suggested_place?: string
          tagging_policy?: string
          user_id: string
          verified_visit?: boolean
          visit_date?: string | null
        }
        Update: {
          address?: string
          allow_download?: boolean
          attachments?: NonNullable<Json>
          audience?: string
          body?: string
          business_name?: string
          comments_policy?: string
          created_at?: string
          discoverable?: boolean
          edited_at?: string | null
          feed_published_at?: string | null
          feeling?: string
          firsthand_confirmed?: boolean
          flow_payload?: NonNullable<Json>
          food_name?: string
          forum_country?: string | null
          forum_media_checked?: boolean
          gallery_country?: string | null
          google_maps_url?: string
          gps_consent?: boolean
          id?: string
          is_draft?: boolean
          is_feedback?: boolean
          is_flow?: boolean
          is_gallery?: boolean
          is_share?: boolean
          is_simple_moment?: boolean
          is_test?: boolean
          language?: string
          latitude?: number | null
          link_url?: string | null
          location_visibility?: string
          longitude?: number | null
          media_path?: string | null
          media_review_state?: string
          media_type?: string | null
          media_visibility?: string
          metric_eligible?: boolean
          moderation_decision?: string
          moderation_reason?: string
          original_media_verified?: boolean
          photo_provenance?: NonNullable<Json>
          place_id?: string | null
          poll?: Json | null
          price_vnd?: number | null
          privacy_version?: number
          rating?: number | null
          reshare_of?: string | null
          review_items?: NonNullable<Json>
          revision?: number
          reward_eligible?: boolean
          sharing_policy?: string
          status?: string
          suggested_place?: string
          tagging_policy?: string
          user_id?: string
          verified_visit?: boolean
          visit_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_reshare_of_fkey"
            columns: ["reshare_of"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_reshare_of_fkey"
            columns: ["reshare_of"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      preview_test_accounts: {
        Row: {
          enabled: boolean
          is_test: boolean
          lease_token: string | null
          lease_until: string | null
          login_username: string | null
          slot: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          is_test?: boolean
          lease_token?: string | null
          lease_until?: string | null
          login_username?: string | null
          slot: number
          user_id?: string | null
        }
        Update: {
          enabled?: boolean
          is_test?: boolean
          lease_token?: string | null
          lease_until?: string | null
          login_username?: string | null
          slot?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "preview_test_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "preview_test_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      preview_test_login_attempts: {
        Row: {
          admitted: boolean
          created_at: string
          id: string
          login_key: string
          origin_host: string
          outcome: string
        }
        ComputedFields: never
        Insert: {
          admitted?: boolean
          created_at?: string
          id?: string
          login_key: string
          origin_host: string
          outcome?: string
        }
        Update: {
          admitted?: boolean
          created_at?: string
          id?: string
          login_key?: string
          origin_host?: string
          outcome?: string
        }
        Relationships: []
      }
      preview_test_sessions: {
        Row: {
          expires_at: string
          origin: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          origin: string
          session_id: string
          user_id: string
        }
        Update: {
          expires_at?: string
          origin?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "preview_test_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "preview_test_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_type: string
          avatar_path: string | null
          bio: string
          country: string
          country_code: string | null
          cover_path: string | null
          handle: string
          id: string
          is_private: boolean
          is_test: boolean
          language: string
          onboarding_completed_at: string | null
          onboarding_consent_at: string | null
          onboarding_required: boolean
          pi_username: string | null
          public_handle: string
          username: string
        }
        ComputedFields: never
        Insert: {
          account_type?: string
          avatar_path?: string | null
          bio?: string
          country?: string
          country_code?: string | null
          cover_path?: string | null
          handle?: string
          id: string
          is_private?: boolean
          is_test?: boolean
          language?: string
          onboarding_completed_at?: string | null
          onboarding_consent_at?: string | null
          onboarding_required?: boolean
          pi_username?: string | null
          public_handle?: never
          username?: string
        }
        Update: {
          account_type?: string
          avatar_path?: string | null
          bio?: string
          country?: string
          country_code?: string | null
          cover_path?: string | null
          handle?: string
          id?: string
          is_private?: boolean
          is_test?: boolean
          language?: string
          onboarding_completed_at?: string | null
          onboarding_consent_at?: string | null
          onboarding_required?: boolean
          pi_username?: string | null
          public_handle?: never
          username?: string
        }
        Relationships: []
      }
      redemption_requests: {
        Row: {
          created_at: string
          id: string
          points: number
          points_per_pi: number
          reason: string
          reference_pi: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points: number
          points_per_pi: number
          reason?: string
          reference_pi: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          points_per_pi?: number
          reason?: string
          reference_pi?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "redemption_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "redemption_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_places: {
        Row: {
          active: boolean
          canonical_ref: string | null
          country_code: string
          id: string
          kind: string
          latitude: number
          license: string
          locality: string
          longitude: number
          name: string
          name_en: string
          source: string
          source_url: string
          verified_at: string
          wikidata: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          canonical_ref?: string | null
          country_code?: string
          id: string
          kind?: string
          latitude: number
          license: string
          locality?: string
          longitude: number
          name: string
          name_en?: string
          source: string
          source_url: string
          verified_at?: string
          wikidata?: string
        }
        Update: {
          active?: boolean
          canonical_ref?: string | null
          country_code?: string
          id?: string
          kind?: string
          latitude?: number
          license?: string
          locality?: string
          longitude?: number
          name?: string
          name_en?: string
          source?: string
          source_url?: string
          verified_at?: string
          wikidata?: string
        }
        Relationships: [
          {
            foreignKeyName: "reference_places_canonical_ref_fkey"
            columns: ["canonical_ref"]
            isOneToOne: false
            referencedRelation: "reference_places"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_sync_cells: {
        Row: {
          cell: string
          checked_at: string | null
          expires_at: string | null
          lease_until: string | null
          osm_rows: number
          status: string
          wikidata_rows: number
        }
        ComputedFields: never
        Insert: {
          cell: string
          checked_at?: string | null
          expires_at?: string | null
          lease_until?: string | null
          osm_rows?: number
          status?: string
          wikidata_rows?: number
        }
        Update: {
          cell?: string
          checked_at?: string | null
          expires_at?: string | null
          lease_until?: string | null
          osm_rows?: number
          status?: string
          wikidata_rows?: number
        }
        Relationships: []
      }
      reference_sync_providers: {
        Row: {
          daily_requests: number
          id: string
          last_request_at: string | null
          request_day: string
        }
        ComputedFields: never
        Insert: {
          daily_requests?: number
          id: string
          last_request_at?: string | null
          request_day?: string
        }
        Update: {
          daily_requests?: number
          id?: string
          last_request_at?: string | null
          request_day?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          post_id: string
          reason: string
          resolved: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id: string
          reason: string
          resolved?: boolean
          user_id: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string
          reason?: string
          resolved?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_budget_entries: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          planned_pi: number
          previous_pi: number
          reason: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          planned_pi: number
          previous_pi: number
          reason: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          planned_pi?: number
          previous_pi?: number
          reason?: string
        }
        Relationships: []
      }
      reward_settings: {
        Row: {
          id: string
          payouts_enabled: boolean
          planned_budget_pi: number
          points_per_pi: number
          posting_points: number
          redemption_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          payouts_enabled?: boolean
          planned_budget_pi?: number
          points_per_pi?: number
          posting_points?: number
          redemption_enabled?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          payouts_enabled?: boolean
          planned_budget_pi?: number
          points_per_pi?: number
          posting_points?: number
          redemption_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      reward_share_claims: {
        Row: {
          created_at: string
          evidence_url: string
          id: string
          note: string
          post_id: string
          review_note: string
          reviewed_at: string | null
          reviewed_by: string | null
          revision: number
          status: string
          user_id: string
          verification_evidence: NonNullable<Json>
          verification_token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence_url: string
          id?: string
          note?: string
          post_id: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision: number
          status?: string
          user_id: string
          verification_evidence?: NonNullable<Json>
          verification_token?: string
        }
        Update: {
          created_at?: string
          evidence_url?: string
          id?: string
          note?: string
          post_id?: string
          review_note?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision?: number
          status?: string
          user_id?: string
          verification_evidence?: NonNullable<Json>
          verification_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_share_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_share_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_posts: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_notification_history: {
        Row: {
          alert_ids: string[]
          created_at: string
          id: string
          notification_day: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_ids: string[]
          created_at?: string
          id?: string
          notification_day?: string
          status?: string
          user_id: string
        }
        Update: {
          alert_ids?: string[]
          created_at?: string
          id?: string
          notification_day?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_notification_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_notification_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_references: {
        Row: {
          active: boolean
          body: string
          city: string
          country_code: string
          expires_at: string
          id: string
          kind: string
          latitude: number | null
          locality: string
          longitude: number | null
          name: string
          phone: string
          place_id: string | null
          review_note: string
          revision: number
          source_url: string
          translations: NonNullable<Json>
          verified_at: string
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string
          city?: string
          country_code: string
          expires_at: string
          id?: string
          kind: string
          latitude?: number | null
          locality?: string
          longitude?: number | null
          name: string
          phone?: string
          place_id?: string | null
          review_note: string
          revision?: number
          source_url: string
          translations?: NonNullable<Json>
          verified_at: string
          verified_by?: string | null
        }
        Update: {
          active?: boolean
          body?: string
          city?: string
          country_code?: string
          expires_at?: string
          id?: string
          kind?: string
          latitude?: number | null
          locality?: string
          longitude?: number | null
          name?: string
          phone?: string
          place_id?: string | null
          review_note?: string
          revision?: number
          source_url?: string
          translations?: NonNullable<Json>
          verified_at?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "travel_references_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_references_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_references_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_safety_alerts: {
        Row: {
          active: boolean
          area: NonNullable<Json>
          area_label: string
          expires_at: string
          external_key: string
          id: string
          kind: string
          revision: number
          severity: string
          source_id: string
          source_name: string
          source_time: string
          source_url: string
          starts_at: string
          summary: string
          title: string
          translations: NonNullable<Json>
          verification: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          area: NonNullable<Json>
          area_label: string
          expires_at: string
          external_key: string
          id?: string
          kind: string
          revision?: number
          severity: string
          source_id: string
          source_name: string
          source_time: string
          source_url: string
          starts_at: string
          summary: string
          title: string
          translations?: NonNullable<Json>
          verification: string
          verified_at?: string
        }
        Update: {
          active?: boolean
          area?: NonNullable<Json>
          area_label?: string
          expires_at?: string
          external_key?: string
          id?: string
          kind?: string
          revision?: number
          severity?: string
          source_id?: string
          source_name?: string
          source_time?: string
          source_url?: string
          starts_at?: string
          summary?: string
          title?: string
          translations?: NonNullable<Json>
          verification?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_safety_alerts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "travel_safety_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_safety_preferences: {
        Row: {
          gps_checked_at: string | null
          gps_expires_at: string | null
          include_trips: boolean
          language: string
          latitude: number | null
          longitude: number | null
          push_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          gps_checked_at?: string | null
          gps_expires_at?: string | null
          include_trips?: boolean
          language?: string
          latitude?: number | null
          longitude?: number | null
          push_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          gps_checked_at?: string | null
          gps_expires_at?: string | null
          include_trips?: boolean
          language?: string
          latitude?: number | null
          longitude?: number | null
          push_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_safety_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_safety_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_safety_sources: {
        Row: {
          active: boolean
          adapter: string
          contact: string
          daily_requests: number
          host: string
          id: string
          last_attempt_at: string | null
          last_error: string | null
          last_success_at: string | null
          lease_until: string | null
          license: string
          name: string
          next_check_at: string
          provider_cost: number
          request_day: string
          requests: number
          revision: number
          source_url: string
          status: string
          terms_accepted_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          adapter?: string
          contact?: string
          daily_requests?: number
          host: string
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          lease_until?: string | null
          license: string
          name: string
          next_check_at?: string
          provider_cost?: number
          request_day?: string
          requests?: number
          revision?: number
          source_url: string
          status?: string
          terms_accepted_at?: string | null
        }
        Update: {
          active?: boolean
          adapter?: string
          contact?: string
          daily_requests?: number
          host?: string
          id?: string
          last_attempt_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          lease_until?: string | null
          license?: string
          name?: string
          next_check_at?: string
          provider_cost?: number
          request_day?: string
          requests?: number
          revision?: number
          source_url?: string
          status?: string
          terms_accepted_at?: string | null
        }
        Relationships: []
      }
      travel_weather_cache: {
        Row: {
          cache_key: string
          checked_at: string | null
          error: string | null
          expires_at: string | null
          lease_until: string | null
          next_attempt_at: string
          payload: Json | null
          source_time: string | null
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          checked_at?: string | null
          error?: string | null
          expires_at?: string | null
          lease_until?: string | null
          next_attempt_at?: string
          payload?: Json | null
          source_time?: string | null
        }
        Update: {
          cache_key?: string
          checked_at?: string | null
          error?: string | null
          expires_at?: string | null
          lease_until?: string | null
          next_attempt_at?: string
          payload?: Json | null
          source_time?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      real_analytics_profiles: {
        Row: {
          account_type: string | null
          avatar_path: string | null
          bio: string | null
          country: string | null
          country_code: string | null
          cover_path: string | null
          handle: string | null
          id: string | null
          is_private: boolean | null
          is_test: boolean | null
          language: string | null
          onboarding_completed_at: string | null
          onboarding_required: boolean | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          account_type?: string | null
          avatar_path?: string | null
          bio?: string | null
          country?: string | null
          country_code?: string | null
          cover_path?: string | null
          handle?: string | null
          id?: string | null
          is_private?: boolean | null
          is_test?: boolean | null
          language?: string | null
          onboarding_completed_at?: string | null
          onboarding_required?: boolean | null
          username?: string | null
        }
        Update: {
          account_type?: string | null
          avatar_path?: string | null
          bio?: string | null
          country?: string | null
          country_code?: string | null
          cover_path?: string | null
          handle?: string | null
          id?: string | null
          is_private?: boolean | null
          is_test?: boolean | null
          language?: string | null
          onboarding_completed_at?: string | null
          onboarding_required?: boolean | null
          username?: string | null
        }
        Relationships: []
      }
      real_statistics_posts: {
        Row: {
          address: string | null
          allow_download: boolean | null
          attachments: Json | null
          audience: string | null
          body: string | null
          business_name: string | null
          comments_policy: string | null
          created_at: string | null
          discoverable: boolean | null
          feed_published_at: string | null
          feeling: string | null
          firsthand_confirmed: boolean | null
          flow_payload: Json | null
          food_name: string | null
          forum_country: string | null
          forum_media_checked: boolean | null
          gallery_country: string | null
          google_maps_url: string | null
          gps_consent: boolean | null
          id: string | null
          is_draft: boolean | null
          is_feedback: boolean | null
          is_flow: boolean | null
          is_gallery: boolean | null
          is_share: boolean | null
          is_simple_moment: boolean | null
          is_test: boolean | null
          language: string | null
          latitude: number | null
          link_url: string | null
          location_visibility: string | null
          longitude: number | null
          media_path: string | null
          media_review_state: string | null
          media_type: string | null
          media_visibility: string | null
          metric_eligible: boolean | null
          moderation_decision: string | null
          moderation_reason: string | null
          original_media_verified: boolean | null
          photo_provenance: Json | null
          place_id: string | null
          poll: Json | null
          price_vnd: number | null
          privacy_version: number | null
          rating: number | null
          reshare_of: string | null
          review_items: Json | null
          revision: number | null
          reward_eligible: boolean | null
          sharing_policy: string | null
          status: string | null
          suggested_place: string | null
          tagging_policy: string | null
          user_id: string | null
          verified_visit: boolean | null
          visit_date: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          allow_download?: boolean | null
          attachments?: Json | null
          audience?: string | null
          body?: string | null
          business_name?: string | null
          comments_policy?: string | null
          created_at?: string | null
          discoverable?: boolean | null
          feed_published_at?: string | null
          feeling?: string | null
          firsthand_confirmed?: boolean | null
          flow_payload?: Json | null
          food_name?: string | null
          forum_country?: string | null
          forum_media_checked?: boolean | null
          gallery_country?: string | null
          google_maps_url?: string | null
          gps_consent?: boolean | null
          id?: string | null
          is_draft?: boolean | null
          is_feedback?: boolean | null
          is_flow?: boolean | null
          is_gallery?: boolean | null
          is_share?: boolean | null
          is_simple_moment?: boolean | null
          is_test?: boolean | null
          language?: string | null
          latitude?: number | null
          link_url?: string | null
          location_visibility?: string | null
          longitude?: number | null
          media_path?: string | null
          media_review_state?: string | null
          media_type?: string | null
          media_visibility?: string | null
          metric_eligible?: boolean | null
          moderation_decision?: string | null
          moderation_reason?: string | null
          original_media_verified?: boolean | null
          photo_provenance?: Json | null
          place_id?: string | null
          poll?: Json | null
          price_vnd?: number | null
          privacy_version?: number | null
          rating?: number | null
          reshare_of?: string | null
          review_items?: Json | null
          revision?: number | null
          reward_eligible?: boolean | null
          sharing_policy?: string | null
          status?: string | null
          suggested_place?: string | null
          tagging_policy?: string | null
          user_id?: string | null
          verified_visit?: boolean | null
          visit_date?: string | null
        }
        Update: {
          address?: string | null
          allow_download?: boolean | null
          attachments?: Json | null
          audience?: string | null
          body?: string | null
          business_name?: string | null
          comments_policy?: string | null
          created_at?: string | null
          discoverable?: boolean | null
          feed_published_at?: string | null
          feeling?: string | null
          firsthand_confirmed?: boolean | null
          flow_payload?: Json | null
          food_name?: string | null
          forum_country?: string | null
          forum_media_checked?: boolean | null
          gallery_country?: string | null
          google_maps_url?: string | null
          gps_consent?: boolean | null
          id?: string | null
          is_draft?: boolean | null
          is_feedback?: boolean | null
          is_flow?: boolean | null
          is_gallery?: boolean | null
          is_share?: boolean | null
          is_simple_moment?: boolean | null
          is_test?: boolean | null
          language?: string | null
          latitude?: number | null
          link_url?: string | null
          location_visibility?: string | null
          longitude?: number | null
          media_path?: string | null
          media_review_state?: string | null
          media_type?: string | null
          media_visibility?: string | null
          metric_eligible?: boolean | null
          moderation_decision?: string | null
          moderation_reason?: string | null
          original_media_verified?: boolean | null
          photo_provenance?: Json | null
          place_id?: string | null
          poll?: Json | null
          price_vnd?: number | null
          privacy_version?: number | null
          rating?: number | null
          reshare_of?: string | null
          review_items?: Json | null
          revision?: number | null
          reward_eligible?: boolean | null
          sharing_policy?: string | null
          status?: string | null
          suggested_place?: string | null
          tagging_policy?: string | null
          user_id?: string | null
          verified_visit?: boolean | null
          visit_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_reshare_of_fkey"
            columns: ["reshare_of"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_reshare_of_fkey"
            columns: ["reshare_of"]
            isOneToOne: false
            referencedRelation: "real_statistics_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "real_analytics_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      account_active_touch: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      account_is_active: { Args: Record<PropertyKey, never>; Returns: boolean }
      account_is_test: { Args: { _user: string }; Returns: boolean }
      account_reward_excluded: { Args: { _user: string }; Returns: boolean }
      acknowledge_policy: { Args: { _version: string }; Returns: boolean }
      active_travel_source: { Args: { _id: string }; Returns: boolean }
      admin_members: {
        Args: { _filter?: string; _offset?: number; _search?: string }
        Returns: Json
      }
      answer_beauty_mystery: {
        Args: { _answer: string; _post: string }
        Returns: boolean
      }
      appeal_explorer_checkin: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      appeal_fraud_case: {
        Args: { _id: string; _reason: string }
        Returns: boolean
      }
      appeal_place_checkin: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      append_interaction_reward: {
        Args: {
          _key: string
          _metadata: Json
          _post: string
          _type: string
          _user: string
        }
        Returns: boolean
      }
      audit_travel_safety_refresh: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      award_passport_badge: {
        Args: {
          _badge: string
          _reason: string
          _revoke: boolean
          _user: string
        }
        Returns: boolean
      }
      beauty_photo_identity: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      chat_links_allowed: { Args: Record<PropertyKey, never>; Returns: boolean }
      chat_member_allowed: { Args: { _user: string }; Returns: boolean }
      chat_message_visible: { Args: { _message: string }; Returns: boolean }
      claim_culture_guide: { Args: { _id: string }; Returns: boolean }
      claim_knowledge_work: {
        Args: { _key: string; _seconds?: number; _token: string }
        Returns: boolean
      }
      claim_location_lookup: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_rate_refresh: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_reference_cell: { Args: { _cell: string }; Returns: boolean }
      claim_reference_provider: { Args: { _id: string }; Returns: boolean }
      claim_travel_climate: {
        Args: { _key: string; _source: string }
        Returns: boolean
      }
      claim_travel_source: { Args: { _id: string }; Returns: boolean }
      claim_travel_weather: {
        Args: { _key: string; _source: string }
        Returns: boolean
      }
      community_feed: {
        Args: { _limit?: number; _mode: string; _offset?: number }
        Returns: {
          post_id: string
        }[]
      }
      community_feed_eligible: {
        Args: {
          _mode: string
          _viewer: string
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      community_feed_page: {
        Args: {
          _before?: string
          _limit?: number
          _mode: string
          _offset?: number
        }
        Returns: {
          post_id: string
        }[]
      }
      community_feed_updates: {
        Args: { _mode: string; _since: string }
        Returns: number
      }
      complete_member_onboarding: {
        Args: {
          _accepted: boolean
          _country: string
          _language: string
          _name: string
        }
        Returns: Json
      }
      configure_media_uploads: {
        Args: {
          _bytes: number
          _processing: number
          _reason: string
          _stopped: boolean
        }
        Returns: boolean
      }
      configure_passport_badge: {
        Args: { _badge: Json; _reason: string }
        Returns: boolean
      }
      configure_passport_ranks: {
        Args: { _ranks: Json; _reason: string }
        Returns: boolean
      }
      configure_pi_development: {
        Args: { _enabled: boolean; _origin: string }
        Returns: boolean
      }
      configure_rewards: {
        Args: {
          _budget: number
          _posting: number
          _rate: number
          _reason: string
        }
        Returns: boolean
      }
      consume_account_verification_challenge: {
        Args: {
          _id: string
          _kind: string
          _origin: string
          _session: string
          _user: string
        }
        Returns: {
          challenge: string
        }[]
      }
      contains_external_link: { Args: { _text: string }; Returns: boolean }
      country_gallery_post_ids: {
        Args: { _country: string; _page?: number }
        Returns: {
          post_id: string
        }[]
      }
      current_mekong_session_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      delete_journey: {
        Args: { _id: string; _revision: number }
        Returns: boolean
      }
      edit_post_inline: {
        Args: {
          _audience: string
          _body: string
          _country: string
          _feeling: string
          _locality: string
          _media: Json
          _place: string
          _poll: Json
          _post: string
          _revision: number
          _visibility: string
        }
        Returns: {
          id: string
          revision: number
        }[]
      }
      explore_global_places: {
        Args: { _filters: Json }
        Returns: {
          accepted_cryptocurrencies: string[]
          address: string
          business_status: string
          business_template: string | null
          business_templates: string[]
          category: string
          category_details: NonNullable<Json>
          category_id: string | null
          city: string
          contact: string
          contributor_id: string | null
          coordinate_source: string
          country_code: string
          cover_path: string | null
          created_at: string
          currency_code: string
          deleted_at: string | null
          delivery_links: NonNullable<Json>
          description: string
          description_vi: string
          featured: boolean
          gallery_paths: string[]
          google_maps_url: string
          id: string
          image_key: string
          is_business: boolean
          is_demo: boolean
          is_published: boolean
          is_test: boolean
          latest_experience: string | null
          latitude: number | null
          listing_decision: string
          listing_reason: string
          listing_revision: number
          locality: string
          locality_code: string | null
          location_precision: string | null
          longitude: number | null
          media_review_state: string
          name: string
          name_vi: string
          opening_hours: string
          owner_id: string | null
          payment_methods: string[]
          payment_methods_note: string
          payment_methods_verified: boolean
          price_vnd: number | null
          province: string
          province_code: string | null
          reference_id: string | null
          region_id: string | null
          reliable_rating: number | null
          reliable_rating_count: number
          room_booking_url: string
          season_months: number[]
          serves_beer: boolean
          service_links: NonNullable<Json>
          status_as_of: string | null
          translations: NonNullable<Json>
          updated_at: string
          vegetarian: boolean
          verified: boolean
        }[]
        SetofOptions: {
          from: "*"
          to: "places"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      explore_localities: {
        Args: { _city: string; _country: string; _region: string }
        Returns: Json
      }
      feedback_payload_valid: {
        Args: { _items: Json; _media: Json }
        Returns: boolean
      }
      finalize_ai_moderation: {
        Args: {
          _decision: string
          _id: string
          _kind: string
          _reason: string
          _user_id: string
        }
        Returns: boolean
      }
      finalize_connect_place: {
        Args: {
          _decision: string
          _id: string
          _reason: string
          _revision: number
          _user: string
        }
        Returns: boolean
      }
      finalize_device_verification: {
        Args: {
          _action: string
          _key: Json
          _previous_counter?: number
          _user: string
        }
        Returns: boolean
      }
      finalize_feedback_revision: {
        Args: {
          _decision: string
          _id: string
          _reason: string
          _revision: number
          _user_id: string
        }
        Returns: boolean
      }
      finalize_media_evidence:
        | {
            Args: {
              _actor: string
              _approve: boolean
              _id: string
              _note: string
              _original: boolean
              _visit: boolean
            }
            Returns: boolean
          }
        | {
            Args: {
              _actor: string
              _approve: boolean
              _id: string
              _note: string
              _original: boolean
              _revision: number
              _visit: boolean
            }
            Returns: boolean
          }
        | {
            Args: {
              _actor: string
              _approve: boolean
              _id: string
              _note: string
              _original: boolean
              _revision: number
              _visit: boolean
              _visit_evidence: string
            }
            Returns: boolean
          }
      finalize_public_share: {
        Args: { _did: string; _id: string; _uri: string; _user: string }
        Returns: boolean
      }
      find_media_duplicates: {
        Args: { _entity: string; _ph: unknown; _sha: string }
        Returns: {
          duplicate_count: number
          duplicate_kind: string
        }[]
      }
      founder_analytics_business: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      founder_analytics_content: { Args: { _days: number }; Returns: Json }
      founder_analytics_overview: { Args: { _days: number }; Returns: Json }
      founder_analytics_system: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      founder_analytics_travel: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      founder_analytics_users: { Args: { _days: number }; Returns: Json }
      founder_guard: { Args: Record<PropertyKey, never>; Returns: undefined }
      founder_set_ai_budget: {
        Args: { _budget: number; _cost: number }
        Returns: undefined
      }
      founder_travel_references: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          body: string
          city: string
          country_code: string
          expires_at: string
          id: string
          kind: string
          latitude: number | null
          locality: string
          longitude: number | null
          name: string
          phone: string
          place_id: string | null
          review_note: string
          revision: number
          source_url: string
          translations: NonNullable<Json>
          verified_at: string
          verified_by: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "travel_references"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      founder_travel_safety_alerts: {
        Args: { _page?: number }
        Returns: {
          active: boolean
          area: NonNullable<Json>
          area_label: string
          expires_at: string
          external_key: string
          id: string
          kind: string
          revision: number
          severity: string
          source_id: string
          source_name: string
          source_time: string
          source_url: string
          starts_at: string
          summary: string
          title: string
          translations: NonNullable<Json>
          verification: string
          verified_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "travel_safety_alerts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      founder_user_detail: { Args: { _user: string }; Returns: Json }
      founder_user_search: { Args: { _q: string }; Returns: Json }
      fraud_signals: {
        Args: { _metadata: Json; _post: string; _type: string; _user: string }
        Returns: string[]
      }
      get_business_insight: {
        Args: { _days?: number; _place: string }
        Returns: Json
      }
      global_place_key: { Args: { _text: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hide_chat_message: { Args: { _message: string }; Returns: boolean }
      is_founder: { Args: Record<PropertyKey, never>; Returns: boolean }
      link_place_reference: {
        Args: { _place: string; _ref: string }
        Returns: undefined
      }
      link_verified_pi_identity: {
        Args: { _uid: string; _user: string; _username: string }
        Returns: boolean
      }
      log_app_event: {
        Args: { _country?: string; _ref?: string; _type: string; _user: string }
        Returns: undefined
      }
      manage_member: {
        Args: {
          _action: string
          _profile?: Json
          _reason: string
          _user_id: string
        }
        Returns: boolean
      }
      manages_business: { Args: { _place: string }; Returns: boolean }
      media_usage_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      moderate_chat_account: {
        Args: {
          _locked: boolean
          _minutes: number
          _reason: string
          _user: string
        }
        Returns: boolean
      }
      my_passport: { Args: Record<PropertyKey, never>; Returns: Json }
      my_reward_eligibility: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      my_reward_visibility: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      normalize_place_name: { Args: { _text: string }; Returns: string }
      notify_mentions: {
        Args: { _actor: string; _comment: string; _post: string; _text: string }
        Returns: undefined
      }
      owned_profile_media_paths: {
        Args: { _refs: Json }
        Returns: {
          path: string
        }[]
      }
      owner_catalog_change: {
        Args: { _action: string; _user: string; _values: Json }
        Returns: Json
      }
      owner_create_test_business: {
        Args: { _category: string; _template: string }
        Returns: string
      }
      owner_delete_test_businesses: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      owner_review_business: {
        Args: { _approve: boolean; _place: string; _reason: string }
        Returns: string
      }
      owns_verified_place: { Args: { _place: string }; Returns: boolean }
      passport_identities: { Args: { _users: string[] }; Returns: Json }
      place_canonical_key: { Args: { _place: string }; Returns: string }
      place_duplicates: {
        Args: {
          _address: string
          _exclude?: string
          _lat?: number
          _lng?: number
          _name: string
        }
        Returns: {
          address: string
          city: string
          id: string
          name: string
        }[]
      }
      place_duplicates_global: {
        Args: {
          _address: string
          _city: string
          _country: string
          _exclude?: string
          _lat?: number
          _lng?: number
          _name: string
        }
        Returns: {
          address: string
          city: string
          id: string
          name: string
        }[]
      }
      place_review_summary: { Args: { _place: string }; Returns: Json }
      poll_results: { Args: { _post: string }; Returns: Json }
      preview_test_author_visible: { Args: { _user: string }; Returns: boolean }
      preview_test_profile_ids: { Args: { _ids: string[] }; Returns: string[] }
      preview_test_session_allowed: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      privacy_blocked: { Args: { _a: string; _b: string }; Returns: boolean }
      privacy_flow_readable: {
        Args: {
          _viewer?: string
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      privacy_follower: {
        Args: { _owner: string; _viewer: string }
        Returns: boolean
      }
      privacy_post_action: {
        Args: { _action: string; _post: string; _viewer?: string }
        Returns: boolean
      }
      privacy_post_readable: {
        Args: {
          _viewer?: string
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      privacy_tag_allowed: {
        Args: { _actor: string; _owner: string }
        Returns: boolean
      }
      profile_country_iso: { Args: { _value: string }; Returns: string }
      public_beauty_flow: {
        Args: Record<PropertyKey, never>
        Returns: {
          allow_music: boolean
          answer_kind: string
          enabled: boolean
          mood: string
          mystery: boolean
          post_id: string
        }[]
      }
      public_beauty_mystery_ranking: {
        Args: { _page?: number }
        Returns: {
          post_id: string
          score: number
          total: number
        }[]
      }
      public_beauty_ranking: {
        Args: { _page?: number }
        Returns: {
          post_id: string
          score: number
          total: number
        }[]
      }
      public_country_photo_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          country_code: string
          photo_count: number
        }[]
      }
      public_download_permission: { Args: { _post: string }; Returns: boolean }
      public_eligible_beauty_ids: {
        Args: { _ids: string[] }
        Returns: {
          post_id: string
        }[]
      }
      public_flow_candidates: {
        Args: {
          _latitude?: number
          _longitude?: number
          _page?: number
          _post?: string
        }
        Returns: {
          post_id: string
        }[]
      }
      public_flow_music: {
        Args: Record<PropertyKey, never>
        Returns: {
          author: string
          duration: number
          id: string
          license: string
          license_url: string
          moods: string[]
          source_url: string
          title: string
        }[]
      }
      public_flow_post_ids: {
        Args: { _page?: number }
        Returns: {
          post_id: string
        }[]
      }
      public_home_cover_candidates: {
        Args: { _city?: string; _country: string; _locality?: string }
        Returns: {
          author: string
          author_id: string
          entity_id: string
          kind: string
          label: string
          path: string
          score: number
          tier: number
        }[]
      }
      public_home_covers: {
        Args: { _city?: string; _country: string; _locality?: string }
        Returns: {
          author: string
          author_id: string
          entity_id: string
          kind: string
          label: string
          path: string
          score: number
        }[]
      }
      public_identity_badges: {
        Args: { _ids: string[] }
        Returns: {
          businesses: Json
          explorer: number
          kind: string
          user_id: string
        }[]
      }
      public_travel_safety_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          adapter: string
          last_success_at: string
          name: string
          next_check_at: string
          status: string
        }[]
      }
      public_world_forum_posts: {
        Args: { _country: string; _page?: number; _post?: string }
        Returns: {
          post_id: string
          total: number
        }[]
      }
      public_world_photo_posts: {
        Args: { _country: string; _page?: number }
        Returns: {
          post_id: string
          total: number
        }[]
      }
      push_notification: {
        Args: {
          _actor: string
          _comment: string
          _emoji: string
          _group: string
          _place: string
          _post: string
          _quote: string
          _recipient: string
          _type: string
        }
        Returns: undefined
      }
      reaction_emoji: { Args: { _r: string }; Returns: string }
      read_chat_room: {
        Args: { _after?: string; _before?: string; _room: string }
        Returns: {
          body: string
          country: string
          created_at: string
          id: string
          image_path: string | null
          is_test: boolean
          language: string
          reply_to: string | null
          status: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "country_chat_messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      recent_account_login: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      record_business_event: {
        Args: {
          _kind: string
          _place: string
          _session_hash: string
          _user?: string
        }
        Returns: boolean
      }
      record_explorer_checkin: {
        Args: {
          _accuracy: number
          _captured_at: string
          _lat: number
          _lng: number
          _nonce: string
          _place: string
          _ref: string
        }
        Returns: Json
      }
      record_media_cache_hit: { Args: { _sha: string }; Returns: undefined }
      record_place_checkin: {
        Args: {
          _accuracy: number
          _captured_at: string
          _lat: number
          _lng: number
          _nonce: string
          _place: string
        }
        Returns: Json
      }
      record_post_media_review: {
        Args: { _id: string; _revision: number; _state: string; _user: string }
        Returns: boolean
      }
      record_share: {
        Args: { _post: string; _profile: string }
        Returns: boolean
      }
      reference_canonical_id: { Args: { _ref: string }; Returns: string }
      refresh_place_rating: { Args: { _place: string }; Returns: undefined }
      release_journey_ai_design: { Args: { _user: string }; Returns: undefined }
      remerge_checkin_identities: {
        Args: { _ids: string[] }
        Returns: undefined
      }
      reply_flight_quote: {
        Args: {
          _currency: string
          _fiat: number
          _id: string
          _note: string
          _pi: number
          _valid_until: string
        }
        Returns: boolean
      }
      request_flight_quote: {
        Args: {
          _agent: string
          _destination: string
          _end: string
          _option: string
          _origin: string
          _start: string
          _travelers: number
        }
        Returns: string
      }
      request_redemption: { Args: { _points: number }; Returns: string }
      reserve_content_translation: {
        Args: { _key: string; _model: string; _target: string }
        Returns: boolean
      }
      reserve_dev_login: {
        Args: { _host: string; _permitted: boolean }
        Returns: {
          admitted: boolean
          attempt_id: string
        }[]
      }
      reserve_journey_ai_design: {
        Args: { _limit: number; _user: string }
        Returns: boolean
      }
      reserve_media_upload: {
        Args: { _bucket: string; _bytes: number; _path: string; _user: string }
        Returns: string
      }
      reserve_test_password_login: {
        Args: { _host: string; _key: string; _permitted: boolean }
        Returns: {
          admitted: boolean
          attempt_id: string
        }[]
      }
      reserve_travel_notification: {
        Args: { _alerts: string[]; _user: string }
        Returns: string
      }
      reset_preview_test_content: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      resolve_chat_report: { Args: { _report: string }; Returns: boolean }
      respond_flight_quote: {
        Args: { _accept: boolean; _id: string }
        Returns: boolean
      }
      review_business_claim:
        | {
            Args: { _approve: boolean; _id: string; _note: string }
            Returns: boolean
          }
        | {
            Args: {
              _approve: boolean
              _evidence_kind: string
              _id: string
              _note: string
            }
            Returns: boolean
          }
      review_chat_report: {
        Args: { _report: string; _restore: boolean }
        Returns: boolean
      }
      review_explorer_checkin: {
        Args: { _id: string; _note: string; _status: string }
        Returns: undefined
      }
      review_fraud_case: {
        Args: { _actor: string; _clear: boolean; _id: string; _reason: string }
        Returns: boolean
      }
      review_media_evidence: {
        Args: {
          _approve: boolean
          _id: string
          _note: string
          _original: boolean
          _visit: boolean
        }
        Returns: boolean
      }
      review_place_checkin: {
        Args: { _id: string; _note: string; _status: string }
        Returns: undefined
      }
      review_quick_rating: {
        Args: {
          _approve: boolean
          _evidence: string
          _id: string
          _note: string
          _revision: number
        }
        Returns: boolean
      }
      review_reward_share: {
        Args: { _approve: boolean; _id: string; _reason: string }
        Returns: boolean
      }
      reward_recipient_eligible: { Args: { _user: string }; Returns: boolean }
      reward_reference: { Args: Record<PropertyKey, never>; Returns: Json }
      reward_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      rollup_analytics_daily: { Args: { _day?: string }; Returns: undefined }
      safe_flow_media: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      save_beauty_flow_permission: { Args: { _values: Json }; Returns: boolean }
      save_business_payment_methods: {
        Args: { _methods: string[]; _note: string; _place: string }
        Returns: boolean
      }
      save_connect_place: {
        Args: { _user: string; _values: Json }
        Returns: Json
      }
      save_flow_music: {
        Args: { _duration: number; _sha: string; _values: Json }
        Returns: string
      }
      save_journey: { Args: { _values: Json }; Returns: string }
      save_language_preferences: {
        Args: { _automatic: boolean; _language: string }
        Returns: boolean
      }
      save_quick_rating: {
        Args: { _date?: string; _place: string; _stars: number }
        Returns: string
      }
      save_simple_moment: {
        Args: { _location?: Json; _user: string; _values: Json }
        Returns: {
          post_id: string
          post_revision: number
        }[]
      }
      save_travel_reference: { Args: { _values: Json }; Returns: string }
      save_travel_safety_alert: {
        Args: { _evidence: string; _values: Json }
        Returns: string
      }
      save_travel_safety_preferences: {
        Args: {
          _consent?: boolean
          _include_trips?: boolean
          _language?: string
          _latitude?: number
          _longitude?: number
        }
        Returns: boolean
      }
      save_travel_safety_source: { Args: { _values: Json }; Returns: string }
      set_my_media_controls: {
        Args: { _download: boolean; _post: string; _visibility: string }
        Returns: boolean
      }
      set_reward_like: {
        Args: { _liked: boolean; _post: string }
        Returns: boolean
      }
      submit_reward_share: {
        Args: { _note: string; _post: string; _url: string }
        Returns: string
      }
      valid_public_photo_records: {
        Args: Record<PropertyKey, never>
        Returns: {
          country_code: string
          path: string
          post_id: string
          sha256: string
        }[]
      }
      validate_flow_payload: { Args: { v: Json }; Returns: boolean }
      video_post_checked: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      visible_chat_ids: { Args: { _ids: string[] }; Returns: string[] }
      vote_poll: { Args: { _option: number; _post: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user" | "owner"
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
      app_role: ["admin", "user", "owner"],
    },
  },
} as const
