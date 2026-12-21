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
          boks_id: number | null
          boks_vrsta: string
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
          boks_id?: number | null
          boks_vrsta?: never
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
          boks_id?: number | null
          boks_vrsta?: never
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
            foreignKeyName: "konji_boks_fkey"
            columns: ["boks_id", "boks_vrsta"]
            isOneToOne: false
            referencedRelation: "objekti"
            referencedColumns: ["id", "vrsta"]
          },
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
          konj_id: number | null
          objekt_id: number
          stevilo_konj: number
          termin_id: number | null
          zacetek: string
        }
        ComputedFields: never
        Insert: {
          dnevni_nacrt_id: number
          id?: never
          konec: string
          konj_id?: number | null
          objekt_id: number
          stevilo_konj?: number
          termin_id?: number | null
          zacetek: string
        }
        Update: {
          dnevni_nacrt_id?: number
          id?: never
          konec?: string
          konj_id?: number | null
          objekt_id?: number
          stevilo_konj?: number
          termin_id?: number | null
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
            foreignKeyName: "napovedi_uporabe_konj_id_fkey"
            columns: ["konj_id"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "napovedi_uporabe_objekt_id_fkey"
            columns: ["objekt_id"]
            isOneToOne: false
            referencedRelation: "objekti"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "napovedi_uporabe_termin_id_fkey"
            columns: ["termin_id"]
            isOneToOne: false
            referencedRelation: "organizirani_termini"
            referencedColumns: ["id"]
          },
        ]
      }
      objekti: {
        Row: {
          casovni: boolean
          geometrija: Json | null
          id: number
          ime: string
          kapaciteta: number
          oznaka: string | null
          pozicija_x: number | null
          pozicija_y: number | null
          vrsta: string
        }
        ComputedFields: never
        Insert: {
          casovni?: boolean
          geometrija?: Json | null
          id?: never
          ime: string
          kapaciteta: number
          oznaka?: string | null
          pozicija_x?: number | null
          pozicija_y?: number | null
          vrsta: string
        }
        Update: {
          casovni?: boolean
          geometrija?: Json | null
          id?: never
          ime?: string
          kapaciteta?: number
          oznaka?: string | null
          pozicija_x?: number | null
          pozicija_y?: number | null
          vrsta?: string
        }
        Relationships: []
      }
      opravila: {
        Row: {
          datum: string
          id: number
          konj_id: number
          navodila: string
          opomba_lastnika: string | null
          opomba_ob: string | null
          opravil_id: string | null
          opravljeno_ob: string | null
          predvideni_cas: string
          preklical_id: string | null
          preklicano_ob: string | null
          status: string
          ustvaril_id: string
          vrsta: string
          zahtevek_id: number | null
        }
        ComputedFields: never
        Insert: {
          datum: string
          id?: never
          konj_id: number
          navodila: string
          opomba_lastnika?: string | null
          opomba_ob?: string | null
          opravil_id?: string | null
          opravljeno_ob?: string | null
          predvideni_cas: string
          preklical_id?: string | null
          preklicano_ob?: string | null
          status?: string
          ustvaril_id: string
          vrsta: string
          zahtevek_id?: number | null
        }
        Update: {
          datum?: string
          id?: never
          konj_id?: number
          navodila?: string
          opomba_lastnika?: string | null
          opomba_ob?: string | null
          opravil_id?: string | null
          opravljeno_ob?: string | null
          predvideni_cas?: string
          preklical_id?: string | null
          preklicano_ob?: string | null
          status?: string
          ustvaril_id?: string
          vrsta?: string
          zahtevek_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "opravila_konj_id_fkey"
            columns: ["konj_id"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opravila_opravil_id_fkey"
            columns: ["opravil_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opravila_preklical_id_fkey"
            columns: ["preklical_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opravila_ustvaril_id_fkey"
            columns: ["ustvaril_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opravila_zahtevek_id_fkey"
            columns: ["zahtevek_id"]
            isOneToOne: true
            referencedRelation: "zahtevki_opravil"
            referencedColumns: ["id"]
          },
        ]
      }
      organizirani_termini: {
        Row: {
          clan_id: string | null
          datum: string
          ekskluzivno: boolean
          id: number
          konec: string
          konj_id: number | null
          objekt_id: number
          revizija: string
          stevilo_konj: number | null
          stevilo_udelezencev: number | null
          trener_id: string
          vrsta: string
          zacetek: string
        }
        ComputedFields: never
        Insert: {
          clan_id?: string | null
          datum: string
          ekskluzivno?: boolean
          id?: never
          konec: string
          konj_id?: number | null
          objekt_id: number
          revizija?: string
          stevilo_konj?: number | null
          stevilo_udelezencev?: number | null
          trener_id: string
          vrsta: string
          zacetek: string
        }
        Update: {
          clan_id?: string | null
          datum?: string
          ekskluzivno?: boolean
          id?: never
          konec?: string
          konj_id?: number | null
          objekt_id?: number
          revizija?: string
          stevilo_konj?: number | null
          stevilo_udelezencev?: number | null
          trener_id?: string
          vrsta?: string
          zacetek?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizirani_termini_clan_id_fkey"
            columns: ["clan_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organizirani_termini_konj_id_fkey"
            columns: ["konj_id"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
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
      prestavitve: {
        Row: {
          avtor: string
          clan: string
          id: number
          ime: string
          izbira_clana: string | null
          izbira_trenerja: string | null
          izvirnik: NonNullable<Json>
          konec: string
          moznosti: string[]
          opis: string
          razlog: string | null
          stanje: string
          termin: number
          trener: string
          ustvarjeno: string
          zacetek: string
        }
        ComputedFields: never
        Insert: {
          avtor: string
          clan: string
          id?: never
          ime: string
          izbira_clana?: string | null
          izbira_trenerja?: string | null
          izvirnik: NonNullable<Json>
          konec: string
          moznosti: string[]
          opis: string
          razlog?: string | null
          stanje?: string
          termin: number
          trener: string
          ustvarjeno?: string
          zacetek: string
        }
        Update: {
          avtor?: string
          clan?: string
          id?: never
          ime?: string
          izbira_clana?: string | null
          izbira_trenerja?: string | null
          izvirnik?: NonNullable<Json>
          konec?: string
          moznosti?: string[]
          opis?: string
          razlog?: string | null
          stanje?: string
          termin?: number
          trener?: string
          ustvarjeno?: string
          zacetek?: string
        }
        Relationships: []
      }
      prijave_sole: {
        Row: {
          clan_id: string
          dodeljen: number | null
          druga: number | null
          id: number
          lastni: boolean
          obdobje: unknown
          odjava: string | null
          prijava: string
          prva: number | null
          prvotni_termin: number
          termin_id: number | null
        }
        ComputedFields: never
        Insert: {
          clan_id: string
          dodeljen?: number | null
          druga?: number | null
          id?: never
          lastni?: boolean
          obdobje?: unknown
          odjava?: string | null
          prijava?: string
          prva?: number | null
          prvotni_termin: number
          termin_id?: number | null
        }
        Update: {
          clan_id?: string
          dodeljen?: number | null
          druga?: number | null
          id?: never
          lastni?: boolean
          obdobje?: unknown
          odjava?: string | null
          prijava?: string
          prva?: number | null
          prvotni_termin?: number
          termin_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "prijave_sole_clan_id_fkey"
            columns: ["clan_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prijave_sole_dodeljen_fkey"
            columns: ["dodeljen"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prijave_sole_druga_fkey"
            columns: ["druga"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prijave_sole_prva_fkey"
            columns: ["prva"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prijave_sole_termin_id_fkey"
            columns: ["termin_id"]
            isOneToOne: false
            referencedRelation: "organizirani_termini"
            referencedColumns: ["id"]
          },
        ]
      }
      prisotnost_signal: {
        Row: {
          id: string
          kanal: string
          verzija: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          kanal: string
          verzija?: string
        }
        Update: {
          id?: string
          kanal?: string
          verzija?: string
        }
        Relationships: []
      }
      prisotnosti: {
        Row: {
          id: string
          odhod: string | null
          prihod: string
          uporabnik_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          odhod?: string | null
          prihod?: string
          uporabnik_id: string
        }
        Update: {
          id?: string
          odhod?: string | null
          prihod?: string
          uporabnik_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prisotnosti_uporabnik_id_fkey"
            columns: ["uporabnik_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
        ]
      }
      tloris_signal: {
        Row: {
          id: boolean
          verzija: number
        }
        ComputedFields: never
        Insert: {
          id: boolean
          verzija: number
        }
        Update: {
          id?: boolean
          verzija?: number
        }
        Relationships: []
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
      zahtevki_opravil: {
        Row: {
          datum: string
          id: number
          konj_id: number
          navodila: string
          odloceno_ob: string | null
          odlocil_id: string | null
          predlagatelj_id: string
          predvideni_cas: string
          status: string
          ustvarjeno_ob: string
          vrsta: string
        }
        ComputedFields: never
        Insert: {
          datum: string
          id?: never
          konj_id: number
          navodila: string
          odloceno_ob?: string | null
          odlocil_id?: string | null
          predlagatelj_id: string
          predvideni_cas: string
          status?: string
          ustvarjeno_ob?: string
          vrsta: string
        }
        Update: {
          datum?: string
          id?: never
          konj_id?: number
          navodila?: string
          odloceno_ob?: string | null
          odlocil_id?: string | null
          predlagatelj_id?: string
          predvideni_cas?: string
          status?: string
          ustvarjeno_ob?: string
          vrsta?: string
        }
        Relationships: [
          {
            foreignKeyName: "zahtevki_opravil_konj_id_fkey"
            columns: ["konj_id"]
            isOneToOne: false
            referencedRelation: "konji"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zahtevki_opravil_odlocil_id_fkey"
            columns: ["odlocil_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zahtevki_opravil_predlagatelj_id_fkey"
            columns: ["predlagatelj_id"]
            isOneToOne: false
            referencedRelation: "uporabniki"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      pregled_prestavitev: {
        Row: Omit<Database["public"]["Tables"]["prestavitve"]["Row"], "izvirnik">
        Relationships: []
      }
    }
    Functions: {
      a09_izbira: {
        Args: Record<PropertyKey, never>
        Returns: (
          | { clan: string; ime: string; konj: null; naziv: null }
          | { clan: string | null; ime: null; konj: number; naziv: string }
        )[]
      }
      a09_odgovor: {
        Args: { dejanje: string; izbira?: string; zid: number }
        Returns: undefined
      }
      a09_pravocasno: {
        Args: { zacetek: string; zdaj: string }
        Returns: boolean
      }
      a09_predlagaj: {
        Args: {
          preveri?: boolean
          razlog: string
          rev: string
          termini: string[]
          tid: number
        }
        Returns: undefined
      }
      a09_premakni: {
        Args: {
          a: string
          t: Omit<
            Database["public"]["Tables"]["organizirani_termini"]["Row"],
            Database["public"]["Tables"]["organizirani_termini"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      a09_preveri: {
        Args: {
          a: string
          t: Omit<
            Database["public"]["Tables"]["organizirani_termini"]["Row"],
            Database["public"]["Tables"]["organizirani_termini"]["ComputedFields"]
          >
        }
        Returns: undefined
      }
      a09_urnik: {
        Args: Record<PropertyKey, never>
        Returns: {
          konec: string
          lahko: boolean
          objekt: number
          opis: string
          rev: string
          termin: number
          zacetek: string
        }[]
      }
      boks_dodeljen: { Args: { p_boks_id: number }; Returns: boolean }
      dodeli_boks: {
        Args: { p_boks_id?: number; p_konj_id: number }
        Returns: undefined
      }
      imena_pri_opravilih: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          ime: string
        }[]
      }
      oddaj_zahtevek: {
        Args: {
          p_datum: string
          p_konj_id: number
          p_navodila: string
          p_predvideni_cas: string
          p_vrsta: string
        }
        Returns: number
      }
      odloci_o_zahtevku: {
        Args: { p_potrdi: boolean; p_zahtevek_id: number }
        Returns: undefined
      }
      oznaci_prisotnost: {
        Args: { p_prihod: boolean; p_verzija: string }
        Returns: undefined
      }
      pregled_prisotnosti: {
        Args: Record<PropertyKey, never>
        Returns: {
          aktiven: boolean
          id: string
          ime: string
          verzija: string
          vidno: boolean
        }[]
      }
      pregled_prisotnosti_v2: {
        Args: Record<PropertyKey, never>
        Returns: {
          aktiven: boolean
          id: string
          ime: string
          skupaj: number
          verzija: string
          vidno: boolean
        }[]
      }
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
      pregled_zasedenosti_v2: {
        Args: { p_datum: string; p_osnutek?: Json }
        Returns: {
          geometrija: Json
          id: number
          ime: string
          intervali: Json
          kapaciteta: number
          pozicija_x: number
          pozicija_y: number
          vrsta: string
        }[]
      }
      preklici_opravilo: { Args: { p_opravilo_id: number }; Returns: undefined }
      rezervacije_objektov: {
        Args: { p_datum: string }
        Returns: {
          ime: string
          konec: string
          objekt_id: number
          vrsta: string
          zacetek: string
        }[]
      }
      shrani_obisk: {
        Args: { p_datum: string; p_obisk: Json }
        Returns: undefined
      }
      shrani_opombo_lastnika: {
        Args: { p_opomba: string; p_opravilo_id: number }
        Returns: undefined
      }
      sola_dodeli: {
        Args: { konj: number | null; prejsnji: number | null; vpis: number }
        Returns: undefined
      }
      sola_konji: {
        Args: Record<PropertyKey, never>
        Returns: {
          fotografija: string | null
          id: number
          ime: string
        }[]
      }
      sola_seznam: {
        Args: { d: string }
        Returns: {
          lastni: boolean
          clan: string
          dodeljen: number | null
          druga: string | null
          druga_id: number | null
          fotografija: string | null
          konj: string | null
          prva: string | null
          prva_id: number | null
          termin: number
          vpis: number
          zacetek: string
          zasedeni: number[]
        }[]
      }
      razpisani_termini: {
        Args: Record<PropertyKey, never>
        Returns: (Omit<Database["public"]["Functions"]["sola_termini"]["Returns"][number], "mesta"> & {
          mesta: number | null
          vrsta: "trening" | "jahalna_sola"
          lastni: boolean
        })[]
      }
      sola_termini: {
        Args: Record<PropertyKey, never>
        Returns: {
          dodeljen: number | null
          druga: number | null
          fotografija: string | null
          id: number
          konec: string
          konj: string | null
          mesta: number
          moja: number | null
          objekt: string
          prijavljeni: number
          prva: number | null
          trener: string
          zacetek: string
          zelja1: string | null
          zelja2: string | null
        }[]
      }
      sola_vpis: {
        Args: {
          nacin?: string
          lasten?: number
          a: number | null
          b: number | null
          dejanje: string
          potrdi: boolean
          termin: number
          vpis: number | null
        }
        Returns: undefined
      }
      trenerji_terminov: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          ime: string
        }[]
      }
      uredi_opravilo: {
        Args: {
          p_datum: string
          p_navodila: string
          p_opravilo_id: number
          p_predvideni_cas: string
          p_vrsta: string
        }
        Returns: undefined
      }
      ustvari_opravilo: {
        Args: {
          p_datum: string
          p_konj_id: number
          p_navodila: string
          p_predvideni_cas: string
          p_vrsta: string
        }
        Returns: number
      }
      vrh_objekta: { Args: { p_objekt_id: number }; Returns: number }
      zakljuci_opravilo: { Args: { p_opravilo_id: number }; Returns: undefined }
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
