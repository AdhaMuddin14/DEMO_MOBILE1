export type Database = {
  public: {
    Tables: {
      library_tasks: {
        Row: {
          id: number;
          created_at: string;
          user_id: string;
          task_title: string;
          reward_points: number;
          status: "pending" | "completed";
        };
        Insert: {
          id?: number;
          created_at?: string;
          user_id?: string;
          task_title: string;
          reward_points?: number;
          status?: "pending" | "completed";
        };
        Update: {
          id?: number;
          created_at?: string;
          user_id?: string;
          task_title?: string;
          reward_points?: number;
          status?: "pending" | "completed";
        };
        Relationships: [];
      };
      book_attachments: {
        Row: {
          id: string;
          user_id: string;
          document_name: string | null;
          document_path: string | null;
          document_mime_type: string | null;
          document_size: number | null;
          cover_path: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          document_name?: string | null;
          document_path?: string | null;
          document_mime_type?: string | null;
          document_size?: number | null;
          cover_path?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          document_name?: string | null;
          document_path?: string | null;
          document_mime_type?: string | null;
          document_size?: number | null;
          cover_path?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
