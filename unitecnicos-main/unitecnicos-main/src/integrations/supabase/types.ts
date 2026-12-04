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
      audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
          user_id?: string
        }
        Relationships: []
      }
      boletins: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_name: string | null
          file_name: string | null
          file_url: string
          id: string
          manufacturer: string
          model: string
          notes: string | null
          title: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          file_name?: string | null
          file_url: string
          id?: string
          manufacturer: string
          model: string
          notes?: string | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          file_name?: string | null
          file_url?: string
          id?: string
          manufacturer?: string
          model?: string
          notes?: string | null
          title?: string
        }
        Relationships: []
      }
      drivers: {
        Row: {
          created_at: string
          created_by: string | null
          driver_file_path: string | null
          id: string
          manufacturer_id: string
          name: string
          notes: string
          url: string
          version: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          driver_file_path?: string | null
          id?: string
          manufacturer_id: string
          name: string
          notes?: string
          url?: string
          version?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          driver_file_path?: string | null
          id?: string
          manufacturer_id?: string
          name?: string
          notes?: string
          url?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "drivers_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      licenses: {
        Row: {
          company_name: string
          created_at: string
          end_date: string
          id: string
          monthly_value: number
          notes: string
          plan_name: string
          start_date: string
          status: string
          user_id: string
        }
        Insert: {
          company_name?: string
          created_at?: string
          end_date: string
          id?: string
          monthly_value?: number
          notes?: string
          plan_name?: string
          start_date?: string
          status?: string
          user_id: string
        }
        Update: {
          company_name?: string
          created_at?: string
          end_date?: string
          id?: string
          monthly_value?: number
          notes?: string
          plan_name?: string
          start_date?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      manuals: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          manufacturer_id: string
          name: string
          notes: string
          url: string
          version: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          manufacturer_id: string
          name: string
          notes?: string
          url?: string
          version?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          manufacturer_id?: string
          name?: string
          notes?: string
          url?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "manuals_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      manufacturers: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      print_tests: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          file_path: string
          id: string
          manufacturer_id: string | null
          name: string
          notes: string
        }
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          file_path?: string
          id?: string
          manufacturer_id?: string | null
          name: string
          notes?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          file_path?: string
          id?: string
          manufacturer_id?: string | null
          name?: string
          notes?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_tests_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      printer_models: {
        Row: {
          created_at: string
          id: string
          manufacturer_id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          manufacturer_id: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          manufacturer_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "printer_models_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          approved: boolean
          company_name: string
          created_at: string
          document_number: string
          document_type: string
          email: string
          full_name: string
          id: string
        }
        Insert: {
          approved?: boolean
          company_name?: string
          created_at?: string
          document_number?: string
          document_type?: string
          email?: string
          full_name?: string
          id: string
        }
        Update: {
          approved?: boolean
          company_name?: string
          created_at?: string
          document_number?: string
          document_type?: string
          email?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      resets: {
        Row: {
          created_at: string
          created_by: string | null
          file_url: string
          id: string
          instructions: string
          manufacturer_id: string
          model_name: string
          notes: string
          reset_type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          file_url?: string
          id?: string
          instructions?: string
          manufacturer_id: string
          model_name: string
          notes?: string
          reset_type?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_url?: string
          id?: string
          instructions?: string
          manufacturer_id?: string
          model_name?: string
          notes?: string
          reset_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "resets_manufacturer_id_fkey"
            columns: ["manufacturer_id"]
            isOneToOne: false
            referencedRelation: "manufacturers"
            referencedColumns: ["id"]
          },
        ]
      }
      service_records: {
        Row: {
          active: boolean
          created_at: string
          date: string
          equipment_type: string
          id: string
          manufacturer_name: string
          model_name: string
          notes: string
          photos: string[] | null
          problem: string
          solution: string
          user_id: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          date?: string
          equipment_type?: string
          id?: string
          manufacturer_name: string
          model_name: string
          notes?: string
          photos?: string[] | null
          problem?: string
          solution?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          date?: string
          equipment_type?: string
          id?: string
          manufacturer_name?: string
          model_name?: string
          notes?: string
          photos?: string[] | null
          problem?: string
          solution?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          id: string
          is_online: boolean
          last_seen_at: string
          user_id: string
        }
        Insert: {
          id?: string
          is_online?: boolean
          last_seen_at?: string
          user_id: string
        }
        Update: {
          id?: string
          is_online?: boolean
          last_seen_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      user_stats: {
        Row: {
          created_at: string
          id: string
          login_count: number
          total_online_minutes: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          login_count?: number
          total_online_minutes?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          login_count?: number
          total_online_minutes?: number
          user_id?: string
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
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
