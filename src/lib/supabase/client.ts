import { createBrowserClient } from "@supabase/ssr";

type Database = {
  public: {
    Tables: {
      user_states: {
        Row: {
          user_id: string;
          state_json: unknown;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          state_json: unknown;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          state_json?: unknown;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

let client: ReturnType<typeof createBrowserClient<Database>> | null = null;

export function createClient() {
  if (typeof window === "undefined") return null;
  if (client) return client;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  client = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  return client;
}