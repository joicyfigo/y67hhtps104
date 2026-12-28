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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      drivers: {
        Row: {
          active: boolean
          external_id: string
          full_name: string
          id: string
          number: number | null
          price: number
          season_points: number
          series_id: string
          short_code: string
          team_color: string
          team_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          external_id: string
          full_name: string
          id?: string
          number?: number | null
          price?: number
          season_points?: number
          series_id: string
          short_code: string
          team_color?: string
          team_name?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          external_id?: string
          full_name?: string
          id?: string
          number?: number | null
          price?: number
          season_points?: number
          series_id?: string
          short_code?: string
          team_color?: string
          team_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "drivers_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          circuit: string
          country_code: string
          country_name: string
          ends_at: string
          external_id: string
          id: string
          name: string
          season: number
          series_id: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          circuit?: string
          country_code?: string
          country_name?: string
          ends_at: string
          external_id: string
          id?: string
          name: string
          season: number
          series_id: string
          starts_at: string
        }
        Update: {
          circuit?: string
          country_code?: string
          country_name?: string
          ends_at?: string
          external_id?: string
          id?: string
          name?: string
          season?: number
          series_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      league_members: {
        Row: {
          captain_driver_id: string | null
          captain_since: string | null
          constructor_id: string | null
          constructor_since: string | null
          created_at: string
          id: string
          league_id: string
          team_color: string
          team_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          captain_driver_id?: string | null
          captain_since?: string | null
          constructor_id?: string | null
          constructor_since?: string | null
          created_at?: string
          id?: string
          league_id: string
          team_color?: string
          team_name: string
          user_id: string
        }
        Update: {
          captain_driver_id?: string | null
          captain_since?: string | null
          constructor_id?: string | null
          constructor_since?: string | null
          created_at?: string
          id?: string
          league_id?: string
          team_color?: string
          team_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_members_captain_driver_id_fkey"
            columns: ["captain_driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_constructor_id_fkey"
            columns: ["constructor_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          owner_id: string
          series_id: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          owner_id: string
          series_id?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          series_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leagues_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      member_scores: {
        Row: {
          created_at: string
          driver_id: string
          id: string
          is_captain: boolean
          member_id: string
          points: number
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          id?: string
          is_captain?: boolean
          member_id: string
          points: number
          session_id: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          id?: string
          is_captain?: boolean
          member_id?: string
          points?: number
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_scores_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_scores_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_scores_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      member_team_scores: {
        Row: {
          created_at: string
          id: string
          member_id: string
          points: number
          session_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          points: number
          session_id: string
          team_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          points?: number
          session_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_team_scores_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_team_scores_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_team_scores_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      news_items: {
        Row: {
          category: string
          guid: string
          id: string
          image_url: string | null
          published_at: string
          source: string
          summary: string
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          guid: string
          id?: string
          image_url?: string | null
          published_at: string
          source: string
          summary?: string
          title: string
          url: string
        }
        Update: {
          category?: string
          guid?: string
          id?: string
          image_url?: string | null
          published_at?: string
          source?: string
          summary?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      roster_entries: {
        Row: {
          bought_at: string
          driver_id: string
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          bought_at?: string
          driver_id: string
          id?: string
          member_id: string
        }
        Update: {
          bought_at?: string
          driver_id?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roster_entries_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roster_entries_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "league_members"
            referencedColumns: ["id"]
          },
        ]
      }
      series: {
        Row: {
          id: string
          name: string
          short_name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
          short_name: string
          sort_order?: number
        }
        Update: {
          id?: string
          name?: string
          short_name?: string
          sort_order?: number
        }
        Relationships: []
      }
      session_results: {
        Row: {
          classified: boolean
          driver_id: string
          fantasy_points: number
          id: string
          position: number | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          classified?: boolean
          driver_id: string
          fantasy_points?: number
          id?: string
          position?: number | null
          session_id: string
        }
        Update: {
          classified?: boolean
          driver_id?: string
          fantasy_points?: number
          id?: string
          position?: number | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_results_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_results_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          event_id: string
          external_id: string
          has_results: boolean
          id: string
          kind: string
          name: string
          scored_at: string | null
          series_id: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          external_id: string
          has_results?: boolean
          id?: string
          kind: string
          name: string
          scored_at?: string | null
          series_id: string
          starts_at: string
        }
        Update: {
          event_id?: string
          external_id?: string
          has_results?: boolean
          id?: string
          kind?: string
          name?: string
          scored_at?: string | null
          series_id?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_state: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      teams: {
        Row: {
          active: boolean
          color: string
          id: string
          name: string
          price: number
          season_points: number
          series_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          color?: string
          id?: string
          name: string
          price?: number
          season_points?: number
          series_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          color?: string
          id?: string
          name?: string
          price?: number
          season_points?: number
          series_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "series"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_league: {
        Args: {
          p_name: string
          p_series_id: string
          p_team_color: string
          p_team_name: string
        }
        Returns: string
      }
      join_league: {
        Args: { p_code: string; p_team_color: string; p_team_name: string }
        Returns: string
      }
      league_standings: {
        Args: { p_league_id: string }
        Returns: {
          display_name: string
          driver_count: number
          has_team: boolean
          last_points: number
          member_id: string
          team_color: string
          team_name: string
          total_points: number
          user_id: string
        }[]
      }
      leave_league: { Args: { p_league_id: string }; Returns: undefined }
      recompute_prices: { Args: { p_series_id: string }; Returns: undefined }
      save_lineup: {
        Args: {
          p_captain_id: string
          p_driver_ids: string[]
          p_member_id: string
          p_team_id: string
        }
        Returns: undefined
      }
      score_session: { Args: { p_session_id: string }; Returns: number }
      user_league_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
