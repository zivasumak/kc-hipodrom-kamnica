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
      dnevni_nacrti: {
        Row: {
          datum: string
          id: number
          predvideni_odhod: string
          predvideni_prihod: string
          uporabnik_id: string
        }
        ComputedFields: never
        Insert: {
          datum: string
          id?: never
          predvideni_odhod: string
          predvideni_prihod: string
          uporabnik_id: string
        }
        Update: {
          datum?: string
          id?: never
          predvideni_odhod?: string
          predvideni_prihod?: string
          uporabnik_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dnevni_nacrti_uporabnik_id_fkey"
            columns: ["uporabnik_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
        ]
      }
      konji: {
        Row: {
          boks: number | null
          fotografija: string | null
          id: number
          ime: string
          kompatibilnost: string | null
          lastnik_id: string | null
          letnica_rojstva: number | null
          navodila_izpust: string | null
          navodila_sprehajalka: string | null
          opombe: string | null
          pasma: string | null
          posebna_nega: string | null
          prehrana: string | null
        }
        ComputedFields: never
        Insert: {
          boks?: number | null
          fotografija?: string | null
          id?: never
          ime: string
          kompatibilnost?: string | null
          lastnik_id?: string | null
          letnica_rojstva?: number | null
          navodila_izpust?: string | null
          navodila_sprehajalka?: string | null
          opombe?: string | null
          pasma?: string | null
          posebna_nega?: string | null
          prehrana?: string | null
        }
        Update: {
          boks?: number | null
          fotografija?: string | null
          id?: never
          ime?: string
          kompatibilnost?: string | null
          lastnik_id?: string | null
          letnica_rojstva?: number | null
          navodila_izpust?: string | null
          navodila_sprehajalka?: string | null
          opombe?: string | null
          pasma?: string | null
          posebna_nega?: string | null
          prehrana?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "konji_lastnik_id_fkey"
            columns: ["lastnik_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
        ]
      }
      napovedi_uporabe: {
        Row: {
          dnevni_nacrt_id: number
          id: number
          konec: string
          objekt_id: number
          zacetek: string
        }
        ComputedFields: never
        Insert: {
          dnevni_nacrt_id: number
          id?: never
          konec: string
          objekt_id: number
          zacetek: string
        }
        Update: {
          dnevni_nacrt_id?: number
          id?: never
          konec?: string
          objekt_id?: number
          zacetek?: string
        }
        Relationships: [
          {
            foreignKeyName: "napovedi_uporabe_dnevni_nacrt_id_fkey"
            columns: ["dnevni_nacrt_id"]
            isOneToOne: false
            referencedRelation: "dnevni_nacrti"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "napovedi_uporabe_objekt_id_fkey"
            columns: ["objekt_id"]
            isOneToOne: false
            referencedRelation: "objekti"
            referencedColumns: ["id"]
          },
        ]
      }
      objekti: {
        Row: {
          id: number
          ime: string
          kapaciteta: number
          pozicija_x: number | null
          pozicija_y: number | null
          vrsta: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          ime: string
          kapaciteta: number
          pozicija_x?: number | null
          pozicija_y?: number | null
          vrsta: string
        }
        Update: {
          id?: never
          ime?: string
          kapaciteta?: number
          pozicija_x?: number | null
          pozicija_y?: number | null
          vrsta?: string
        }
        Relationships: []
      }
      organizirani_termini: {
        Row: {
          datum: string
          ekskluzivno: boolean
          id: number
          konec: string
          objekt_id: number
          stevilo_udelezencev: number | null
          trener_id: string
          vrsta: string
          zacetek: string
        }
        ComputedFields: never
        Insert: {
          datum: string
          ekskluzivno?: boolean
          id?: never
          konec: string
          objekt_id: number
          stevilo_udelezencev?: number | null
          trener_id: string
          vrsta: string
          zacetek: string
        }
        Update: {
          datum?: string
          ekskluzivno?: boolean
          id?: never
          konec?: string
          objekt_id?: number
          stevilo_udelezencev?: number | null
          trener_id?: string
          vrsta?: string
          zacetek?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizirani_termini_objekt_id_fkey"
            columns: ["objekt_id"]
            isOneToOne: false
            referencedRelation: "objekti"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizirani_termini_trener_id_fkey"
            columns: ["trener_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
        ]
      }
      uporabniki: {
        Row: {
          id: string
          ime: string
          vidna_prisotnost: boolean
          vloga: string
        }
        ComputedFields: never
        Insert: {
          id: string
          ime?: string
          vidna_prisotnost?: boolean
          vloga?: string
        }
        Update: {
          id?: string
          ime?: string
          vidna_prisotnost?: boolean
          vloga?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      pregled_zasedenosti: {
        Args: { p_datum: string }
        Returns: {
          kapaciteta: number
          konec: string
          napovedano: number
          neznano_stevilo: boolean
          objekt_id: number
          presezena_kapaciteta: boolean
          rezervirano_za: string
          zacetek: string
        }[]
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
    Enums: {},
  },
} as const
