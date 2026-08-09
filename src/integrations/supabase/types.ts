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
      announcements: {
        Row: {
          created_at: string
          id: string
          message: string
          olympiad_slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          olympiad_slug: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          olympiad_slug?: string
        }
        Relationships: []
      }
      daily_messages: {
        Row: {
          body: string | null
          category: string | null
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          is_auto: boolean
          link_label: string | null
          link_url: string | null
          olympiad_slug: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          body?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_auto?: boolean
          link_label?: string | null
          link_url?: string | null
          olympiad_slug?: string | null
          starts_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_auto?: boolean
          link_label?: string | null
          link_url?: string | null
          olympiad_slug?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      learning_activities: {
        Row: {
          created_at: string
          description: string | null
          id: string
          kind: string
          order_index: number
          payload: Json
          title: string
          unit_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          kind: string
          order_index?: number
          payload?: Json
          title: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          order_index?: number
          payload?: Json
          title?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_activities_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "learning_units"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_exercises: {
        Row: {
          activity_id: string
          answer: Json | null
          created_at: string
          id: string
          order_index: number
          payload: Json
          points: number
          prompt: string
          type: string
          updated_at: string
        }
        Insert: {
          activity_id: string
          answer?: Json | null
          created_at?: string
          id?: string
          order_index?: number
          payload?: Json
          points?: number
          prompt: string
          type: string
          updated_at?: string
        }
        Update: {
          activity_id?: string
          answer?: Json | null
          created_at?: string
          id?: string
          order_index?: number
          payload?: Json
          points?: number
          prompt?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_exercises_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "learning_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_progress: {
        Row: {
          activity_id: string
          completed_at: string | null
          created_at: string
          id: string
          score: number
          status: string
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          activity_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          score?: number
          status?: string
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          activity_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          score?: number
          status?: string
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "learning_progress_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "learning_activities"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_units: {
        Row: {
          area: string
          created_at: string
          description: string | null
          grade: string
          id: string
          order_index: number
          title: string
          updated_at: string
        }
        Insert: {
          area: string
          created_at?: string
          description?: string | null
          grade: string
          id?: string
          order_index?: number
          title: string
          updated_at?: string
        }
        Update: {
          area?: string
          created_at?: string
          description?: string | null
          grade?: string
          id?: string
          order_index?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      materials: {
        Row: {
          created_at: string
          description: string | null
          id: string
          kind: string
          olympiad_slug: string
          title: string
          url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          olympiad_slug: string
          title: string
          url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: string
          olympiad_slug?: string
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      olympiad_events_db: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          label: string | null
          slug: string
          sort: number
          start_date: string
          type: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          label?: string | null
          slug: string
          sort?: number
          start_date: string
          type: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          label?: string | null
          slug?: string
          sort?: number
          start_date?: string
          type?: string
        }
        Relationships: []
      }
      olympiad_overrides: {
        Row: {
          data: Json
          deleted: boolean
          slug: string
          updated_at: string
        }
        Insert: {
          data?: Json
          deleted?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          data?: Json
          deleted?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cidade: string | null
          created_at: string
          display_name: string | null
          email: string | null
          estado: string | null
          id: string
          school_id: string | null
          updated_at: string
          user_type: string | null
          username: string | null
        }
        Insert: {
          cidade?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          estado?: string | null
          id: string
          school_id?: string | null
          updated_at?: string
          user_type?: string | null
          username?: string | null
        }
        Update: {
          cidade?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          estado?: string | null
          id?: string
          school_id?: string | null
          updated_at?: string
          user_type?: string | null
          username?: string | null
        }
        Relationships: []
      }
      school_achievements: {
        Row: {
          created_at: string
          created_by: string
          id: string
          medal: string
          notes: string | null
          olympiad_slug: string
          school_id: string
          student_id: string | null
          student_name: string | null
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          medal: string
          notes?: string | null
          olympiad_slug: string
          school_id: string
          student_id?: string | null
          student_name?: string | null
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          medal?: string
          notes?: string | null
          olympiad_slug?: string
          school_id?: string
          student_id?: string | null
          student_name?: string | null
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "school_achievements_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string
          id: string
          olympiad_slug: string | null
          school_id: string
          title: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by: string
          id?: string
          olympiad_slug?: string | null
          school_id: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          id?: string
          olympiad_slug?: string | null
          school_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_announcements_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_olympiad_participation: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          olympiad_slug: string
          participants_count: number
          school_id: string
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          olympiad_slug: string
          participants_count?: number
          school_id: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          olympiad_slug?: string
          participants_count?: number
          school_id?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "school_olympiad_participation_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_settings: {
        Row: {
          created_at: string
          id: string
          inscrita: boolean
          olympiad_id: string
          school_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          inscrita?: boolean
          olympiad_id: string
          school_id: string
        }
        Update: {
          created_at?: string
          id?: string
          inscrita?: boolean
          olympiad_id?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_settings_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      school_settings_prefs: {
        Row: {
          compact_density: boolean
          created_at: string
          hidden_olympiads: Json
          hide_fee_values: boolean
          olympiad_color_overrides: Json
          school_id: string
          theme_overrides: Json
          updated_at: string
        }
        Insert: {
          compact_density?: boolean
          created_at?: string
          hidden_olympiads?: Json
          hide_fee_values?: boolean
          olympiad_color_overrides?: Json
          school_id: string
          theme_overrides?: Json
          updated_at?: string
        }
        Update: {
          compact_density?: boolean
          created_at?: string
          hidden_olympiads?: Json
          hide_fee_values?: boolean
          olympiad_color_overrides?: Json
          school_id?: string
          theme_overrides?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "school_settings_prefs_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: true
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          audience_levels: string[]
          city: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          state: string | null
        }
        Insert: {
          audience_levels?: string[]
          city?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          state?: string | null
        }
        Update: {
          audience_levels?: string[]
          city?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          state?: string | null
        }
        Relationships: []
      }
      user_gamification: {
        Row: {
          created_at: string
          last_active_date: string | null
          level: number
          streak_days: number
          updated_at: string
          user_id: string
          weekly_goal: number
          xp: number
        }
        Insert: {
          created_at?: string
          last_active_date?: string | null
          level?: number
          streak_days?: number
          updated_at?: string
          user_id: string
          weekly_goal?: number
          xp?: number
        }
        Update: {
          created_at?: string
          last_active_date?: string | null
          level?: number
          streak_days?: number
          updated_at?: string
          user_id?: string
          weekly_goal?: number
          xp?: number
        }
        Relationships: []
      }
      user_olympiads: {
        Row: {
          created_at: string
          data: Json
          id: string
          owner_id: string
          school_id: string | null
          scope: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          data?: Json
          id?: string
          owner_id: string
          school_id?: string | null
          scope?: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: Json
          id?: string
          owner_id?: string
          school_id?: string | null
          scope?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_olympiads_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          compact_density: boolean
          created_at: string
          enrolled: Json
          hidden_olympiads: Json
          hide_fee_values: boolean
          notes: Json
          olympiad_color_overrides: Json
          soon_thresholds: Json
          status_override: Json
          theme: string | null
          theme_overrides: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          compact_density?: boolean
          created_at?: string
          enrolled?: Json
          hidden_olympiads?: Json
          hide_fee_values?: boolean
          notes?: Json
          olympiad_color_overrides?: Json
          soon_thresholds?: Json
          status_override?: Json
          theme?: string | null
          theme_overrides?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          compact_density?: boolean
          created_at?: string
          enrolled?: Json
          hidden_olympiads?: Json
          hide_fee_values?: boolean
          notes?: Json
          olympiad_color_overrides?: Json
          soon_thresholds?: Json
          status_override?: Json
          theme?: string | null
          theme_overrides?: Json
          updated_at?: string
          user_id?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      email_for_username: { Args: { _username: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_school_owner: {
        Args: { _school_id: string; _user_id: string }
        Returns: boolean
      }
      user_school_id: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "escola" | "professor" | "aluno" | "user"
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
      app_role: ["admin", "escola", "professor", "aluno", "user"],
    },
  },
} as const
