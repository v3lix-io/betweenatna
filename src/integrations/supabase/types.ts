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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          ai_mode: string
          ai_unavailable: boolean
          key: string
          manual_maintenance: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_mode?: string
          ai_unavailable?: boolean
          key: string
          manual_maintenance?: boolean
          updated_at?: string
        }
        Update: {
          ai_mode?: string
          ai_unavailable?: boolean
          key?: string
          manual_maintenance?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      game_answers: {
        Row: {
          answer: string
          created_at: string
          id: string
          player_number: number
          room_id: string
          round_number: number
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          player_number: number
          room_id: string
          round_number: number
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          player_number?: number
          room_id?: string
          round_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_answers_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      game_final_results: {
        Row: {
          advice: string
          awards: Json | null
          created_at: string
          final_score: number
          id: string
          room_id: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          advice: string
          awards?: Json | null
          created_at?: string
          final_score: number
          id?: string
          room_id: string
          summary: string
          title: string
        }
        Update: {
          advice?: string
          awards?: Json | null
          created_at?: string
          final_score?: number
          id?: string
          room_id?: string
          summary?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_final_results_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      game_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          player_number: number
          room_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          player_number: number
          room_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          player_number?: number
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_reactions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      game_rooms: {
        Row: {
          created_at: string
          current_question: string | null
          current_question_b: string | null
          current_round: number
          current_surprise: string | null
          difficulty_label: string | null
          game_mode: string
          id: string
          language: string
          last_round_rating: string | null
          phase: string
          player1_name: string
          player2_name: string | null
          previous_questions: Json | null
          question_mood: string | null
          question_type: string | null
          relationship_type: string
          room_code: string
          total_rounds: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_question?: string | null
          current_question_b?: string | null
          current_round?: number
          current_surprise?: string | null
          difficulty_label?: string | null
          game_mode?: string
          id?: string
          language?: string
          last_round_rating?: string | null
          phase?: string
          player1_name?: string
          player2_name?: string | null
          previous_questions?: Json | null
          question_mood?: string | null
          question_type?: string | null
          relationship_type?: string
          room_code: string
          total_rounds?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_question?: string | null
          current_question_b?: string | null
          current_round?: number
          current_surprise?: string | null
          difficulty_label?: string | null
          game_mode?: string
          id?: string
          language?: string
          last_round_rating?: string | null
          phase?: string
          player1_name?: string
          player2_name?: string | null
          previous_questions?: Json | null
          question_mood?: string | null
          question_type?: string | null
          relationship_type?: string
          room_code?: string
          total_rounds?: number
          updated_at?: string
        }
        Relationships: []
      }
      game_round_results: {
        Row: {
          compatibility_score: number
          couple_verdict: string
          created_at: string
          id: string
          player1_scores: NonNullable<Json>
          player2_scores: NonNullable<Json>
          room_id: string
          round_number: number
        }
        ComputedFields: never
        Insert: {
          compatibility_score: number
          couple_verdict: string
          created_at?: string
          id?: string
          player1_scores: NonNullable<Json>
          player2_scores: NonNullable<Json>
          room_id: string
          round_number: number
        }
        Update: {
          compatibility_score?: number
          couple_verdict?: string
          created_at?: string
          id?: string
          player1_scores?: NonNullable<Json>
          player2_scores?: NonNullable<Json>
          room_id?: string
          round_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "game_round_results_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_attempts: {
        Row: {
          attempts: number
          identifier: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          identifier: string
          window_start?: string
        }
        Update: {
          attempts?: number
          identifier?: string
          window_start?: string
        }
        Relationships: []
      }
      memory_players: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          token_hash: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id: string
          token_hash: string
          version?: number
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          token_hash?: string
          version?: number
        }
        Relationships: []
      }
      pair_matches: {
        Row: {
          created_at: string
          match_id: string
          pair_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          match_id: string
          pair_key: string
        }
        Update: {
          created_at?: string
          match_id?: string
          pair_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "pair_matches_pair_key_fkey"
            columns: ["pair_key"]
            isOneToOne: false
            referencedRelation: "pair_stats"
            referencedColumns: ["pair_key"]
          },
        ]
      }
      pair_memories: {
        Row: {
          category: string
          content: NonNullable<Json>
          created_at: string
          id: string
          match_id: string
          pair_key: string
          player_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          content: NonNullable<Json>
          created_at?: string
          id?: string
          match_id: string
          pair_key: string
          player_id?: string | null
        }
        Update: {
          category?: string
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          match_id?: string
          pair_key?: string
          player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pair_memories_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "pair_matches"
            referencedColumns: ["match_id"]
          },
          {
            foreignKeyName: "pair_memories_pair_key_fkey"
            columns: ["pair_key"]
            isOneToOne: false
            referencedRelation: "pair_stats"
            referencedColumns: ["pair_key"]
          },
          {
            foreignKeyName: "pair_memories_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "memory_players"
            referencedColumns: ["id"]
          },
        ]
      }
      pair_stats: {
        Row: {
          last_score: number | null
          last_winner_id: string | null
          matches_count: number
          pair_key: string
          player_a_id: string
          player_b_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          last_score?: number | null
          last_winner_id?: string | null
          matches_count?: number
          pair_key: string
          player_a_id: string
          player_b_id: string
          updated_at?: string
        }
        Update: {
          last_score?: number | null
          last_winner_id?: string | null
          matches_count?: number
          pair_key?: string
          player_a_id?: string
          player_b_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pair_stats_player_a_id_fkey"
            columns: ["player_a_id"]
            isOneToOne: false
            referencedRelation: "memory_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pair_stats_player_b_id_fkey"
            columns: ["player_b_id"]
            isOneToOne: false
            referencedRelation: "memory_players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_profiles: {
        Row: {
          boldness: string | null
          created_at: string
          drama: string | null
          games_played: number | null
          honesty: string | null
          humor: string | null
          id: string
          jealousy: string | null
          last_played_at: string | null
          loyalty: string | null
          player_name: string
          traits: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          boldness?: string | null
          created_at?: string
          drama?: string | null
          games_played?: number | null
          honesty?: string | null
          humor?: string | null
          id?: string
          jealousy?: string | null
          last_played_at?: string | null
          loyalty?: string | null
          player_name: string
          traits?: Json | null
          updated_at?: string
        }
        Update: {
          boldness?: string | null
          created_at?: string
          drama?: string | null
          games_played?: number | null
          honesty?: string | null
          humor?: string | null
          id?: string
          jealousy?: string | null
          last_played_at?: string | null
          loyalty?: string | null
          player_name?: string
          traits?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      room_cheats: {
        Row: {
          player_number: number
          room_id: string
        }
        ComputedFields: never
        Insert: {
          player_number: number
          room_id: string
        }
        Update: {
          player_number?: number
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_cheats_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: true
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_confessions: {
        Row: {
          about_player_id: number
          answer_text: string | null
          author_player_id: number
          callback_text: string | null
          created_at: string
          guess: string | null
          guess_correct: boolean | null
          id: string
          is_fake: boolean
          question_text: string
          revealed: boolean
          room_id: string
          status: string
          used_in_round: number | null
        }
        ComputedFields: never
        Insert: {
          about_player_id: number
          answer_text?: string | null
          author_player_id: number
          callback_text?: string | null
          created_at?: string
          guess?: string | null
          guess_correct?: boolean | null
          id?: string
          is_fake?: boolean
          question_text?: string
          revealed?: boolean
          room_id: string
          status?: string
          used_in_round?: number | null
        }
        Update: {
          about_player_id?: number
          answer_text?: string | null
          author_player_id?: number
          callback_text?: string | null
          created_at?: string
          guess?: string | null
          guess_correct?: boolean | null
          id?: string
          is_fake?: boolean
          question_text?: string
          revealed?: boolean
          room_id?: string
          status?: string
          used_in_round?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "room_confessions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_memory_callbacks: {
        Row: {
          created_at: string
          match_id: string
          memory_id: string
          room_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          match_id: string
          memory_id: string
          room_id: string
        }
        Update: {
          created_at?: string
          match_id?: string
          memory_id?: string
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_memory_callbacks_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "pair_memories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_memory_callbacks_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_memory_members: {
        Row: {
          match_id: string
          player_id: string
          player_number: number
          room_id: string
        }
        ComputedFields: never
        Insert: {
          match_id: string
          player_id: string
          player_number: number
          room_id: string
        }
        Update: {
          match_id?: string
          player_id?: string
          player_number?: number
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_memory_members_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "memory_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_memory_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_objections: {
        Row: {
          created_at: string
          id: string
          objection_text: string | null
          player_number: number
          processing_at: string | null
          reply_text: string | null
          room_id: string
          round_number: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          objection_text?: string | null
          player_number: number
          processing_at?: string | null
          reply_text?: string | null
          room_id: string
          round_number: number
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          objection_text?: string | null
          player_number?: number
          processing_at?: string | null
          reply_text?: string | null
          room_id?: string
          round_number?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_objections_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "game_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      secret_tips: {
        Row: {
          created_at: string
          id: string
          player_number: number
          room_code: string
          tip: string
          used: boolean
          used_round: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          player_number: number
          room_code: string
          tip: string
          used?: boolean
          used_round?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          player_number?: number
          room_code?: string
          tip?: string
          used?: boolean
          used_round?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_old_game_rooms: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      consume_maintenance_attempt: {
        Args: { identifier_input: string }
        Returns: boolean
      }
      memory_claim_callback: {
        Args: {
          p_a: string
          p_b: string
          p_match: string
          p_memory: string
          p_room: string
          p_va: number
          p_vb: number
        }
        Returns: boolean
      }
      memory_enter_room: {
        Args: {
          p_code: string
          p_create: boolean
          p_hash: string
          p_id: string
          p_name: string
          p_relationship?: string
          p_rounds?: number
        }
        Returns: Json
      }
      memory_restart_match: {
        Args: { p_hash: string; p_id: string; p_room: string }
        Returns: boolean
      }
      memory_save_match: {
        Args: {
          p_a: string
          p_b: string
          p_facts: Json
          p_match: string
          p_room: string
          p_score: number
          p_version_a: number
          p_version_b: number
          p_winner: string
        }
        Returns: boolean
      }
      memory_set_enabled: {
        Args: {
          p_enabled: boolean
          p_forget?: boolean
          p_hash: string
          p_id: string
        }
        Returns: boolean
      }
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
