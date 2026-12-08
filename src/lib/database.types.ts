// Types for the Supabase database, in the shape `supabase gen types typescript` produces.
// Written by hand to match supabase/migrations/0001_patients.sql.
// Once your Supabase project exists, regenerate with: npm run db:types

export type Database = {
  public: {
    Tables: {
      patients: {
        Row: {
          id: string;
          first_name: string;
          middle_name: string | null;
          last_name: string;
          date_of_birth: string; // YYYY-MM-DD
          status: Database["public"]["Enums"]["patient_status"];
          street1: string;
          street2: string | null;
          city: string;
          state: string;
          zip: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          first_name: string;
          middle_name?: string | null;
          last_name: string;
          date_of_birth: string;
          status?: Database["public"]["Enums"]["patient_status"];
          street1: string;
          street2?: string | null;
          city: string;
          state: string;
          zip: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string;
          middle_name?: string | null;
          last_name?: string;
          date_of_birth?: string;
          status?: Database["public"]["Enums"]["patient_status"];
          street1?: string;
          street2?: string | null;
          city?: string;
          state?: string;
          zip?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      patient_status: "INQUIRY" | "ONBOARDING" | "ACTIVE" | "CHURNED";
    };
    CompositeTypes: { [_ in never]: never };
  };
};
