export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      ai_messages: {
        Row: {
          content: string;
          created_at: string | null;
          id: string;
          role: string;
          sender_name: string | null;
          session_id: string;
          tokens_used: number | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string | null;
          id?: string;
          role: string;
          sender_name?: string | null;
          session_id: string;
          tokens_used?: number | null;
        };
        Update: {
          content?: string;
          created_at?: string | null;
          id?: string;
          role?: string;
          sender_name?: string | null;
          session_id?: string;
          tokens_used?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_messages_session_id_fkey';
            columns: ['session_id'];
            isOneToOne: false;
            referencedRelation: 'ai_sessions';
            referencedColumns: ['id'];
          },
        ];
      };
      ai_sessions: {
        Row: {
          context_id: string | null;
          context_type: string;
          created_at: string | null;
          id: string;
          is_shared: boolean | null;
          title: string;
          updated_at: string | null;
          user_id: string;
          user_name: string;
        };
        ComputedFields: never;
        Insert: {
          context_id?: string | null;
          context_type?: string;
          created_at?: string | null;
          id?: string;
          is_shared?: boolean | null;
          title?: string;
          updated_at?: string | null;
          user_id: string;
          user_name: string;
        };
        Update: {
          context_id?: string | null;
          context_type?: string;
          created_at?: string | null;
          id?: string;
          is_shared?: boolean | null;
          title?: string;
          updated_at?: string | null;
          user_id?: string;
          user_name?: string;
        };
        Relationships: [];
      };
      ai_usage: {
        Row: {
          action: string;
          context_id: string | null;
          context_type: string | null;
          created_at: string | null;
          id: string;
          model: string | null;
          tokens_input: number | null;
          tokens_output: number | null;
          user_id: string;
          user_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          context_id?: string | null;
          context_type?: string | null;
          created_at?: string | null;
          id?: string;
          model?: string | null;
          tokens_input?: number | null;
          tokens_output?: number | null;
          user_id: string;
          user_name: string;
        };
        Update: {
          action?: string;
          context_id?: string | null;
          context_type?: string | null;
          created_at?: string | null;
          id?: string;
          model?: string | null;
          tokens_input?: number | null;
          tokens_output?: number | null;
          user_id?: string;
          user_name?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          created_at: string | null;
          details: string | null;
          entity_id: string | null;
          entity_type: string | null;
          id: string;
          user_id: string | null;
          user_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string | null;
          details?: string | null;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          user_id?: string | null;
          user_name?: string | null;
        };
        Update: {
          action?: string;
          created_at?: string | null;
          details?: string | null;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          user_id?: string | null;
          user_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_log_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      comunicados: {
        Row: {
          body: string | null;
          created_at: string | null;
          created_by: string | null;
          created_by_name: string | null;
          id: string;
          is_pinned: boolean | null;
          title: string;
          type: string | null;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          id?: string;
          is_pinned?: boolean | null;
          title: string;
          type?: string | null;
        };
        Update: {
          body?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          id?: string;
          is_pinned?: boolean | null;
          title?: string;
          type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'announcements_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      event_members: {
        Row: {
          assigned_at: string | null;
          completed: boolean | null;
          completed_at: string | null;
          completed_by_name: string | null;
          event_id: string | null;
          id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          assigned_at?: string | null;
          completed?: boolean | null;
          completed_at?: string | null;
          completed_by_name?: string | null;
          event_id?: string | null;
          id?: string;
          user_id?: string | null;
        };
        Update: {
          assigned_at?: string | null;
          completed?: boolean | null;
          completed_at?: string | null;
          completed_by_name?: string | null;
          event_id?: string | null;
          id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'event_members_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'event_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      events: {
        Row: {
          created_at: string | null;
          created_by: string | null;
          created_by_name: string | null;
          custom_color: string | null;
          custom_emoji: string | null;
          description: string | null;
          end_time: string | null;
          event_date: string;
          event_type: string | null;
          id: string;
          location: string | null;
          notify_1day: boolean | null;
          notify_1week: boolean | null;
          priority: string | null;
          recurrence_end_date: string | null;
          recurrence_type: string | null;
          start_time: string | null;
          status: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          custom_color?: string | null;
          custom_emoji?: string | null;
          description?: string | null;
          end_time?: string | null;
          event_date: string;
          event_type?: string | null;
          id?: string;
          location?: string | null;
          notify_1day?: boolean | null;
          notify_1week?: boolean | null;
          priority?: string | null;
          recurrence_end_date?: string | null;
          recurrence_type?: string | null;
          start_time?: string | null;
          status?: string | null;
          title: string;
        };
        Update: {
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          custom_color?: string | null;
          custom_emoji?: string | null;
          description?: string | null;
          end_time?: string | null;
          event_date?: string;
          event_type?: string | null;
          id?: string;
          location?: string | null;
          notify_1day?: boolean | null;
          notify_1week?: boolean | null;
          priority?: string | null;
          recurrence_end_date?: string | null;
          recurrence_type?: string | null;
          start_time?: string | null;
          status?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'events_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      hour_logs: {
        Row: {
          auto_estimated: boolean | null;
          created_at: string;
          description: string | null;
          hours: number;
          id: string;
          log_date: string;
          project_id: string | null;
          source: string;
          source_id: string | null;
          user_id: string;
          user_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          auto_estimated?: boolean | null;
          created_at?: string;
          description?: string | null;
          hours?: number;
          id?: string;
          log_date?: string;
          project_id?: string | null;
          source?: string;
          source_id?: string | null;
          user_id: string;
          user_name?: string | null;
        };
        Update: {
          auto_estimated?: boolean | null;
          created_at?: string;
          description?: string | null;
          hours?: number;
          id?: string;
          log_date?: string;
          project_id?: string | null;
          source?: string;
          source_id?: string | null;
          user_id?: string;
          user_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'hour_logs_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      inventory_items: {
        Row: {
          available_quantity: number | null;
          borrowed_at: string | null;
          borrowed_by: string | null;
          category: string | null;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          id: string;
          location: string | null;
          missing: boolean | null;
          missing_note: string | null;
          name: string;
          photo_url: string | null;
          quantity: number | null;
          state: string | null;
          total_quantity: number | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          available_quantity?: number | null;
          borrowed_at?: string | null;
          borrowed_by?: string | null;
          category?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          location?: string | null;
          missing?: boolean | null;
          missing_note?: string | null;
          name: string;
          photo_url?: string | null;
          quantity?: number | null;
          state?: string | null;
          total_quantity?: number | null;
          updated_at?: string | null;
        };
        Update: {
          available_quantity?: number | null;
          borrowed_at?: string | null;
          borrowed_by?: string | null;
          category?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          location?: string | null;
          missing?: boolean | null;
          missing_note?: string | null;
          name?: string;
          photo_url?: string | null;
          quantity?: number | null;
          state?: string | null;
          total_quantity?: number | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      inventory_loans: {
        Row: {
          action: string;
          created_at: string;
          id: string;
          item_id: string;
          notes: string | null;
          user_id: string;
          user_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string;
          id?: string;
          item_id: string;
          notes?: string | null;
          user_id: string;
          user_name?: string | null;
        };
        Update: {
          action?: string;
          created_at?: string;
          id?: string;
          item_id?: string;
          notes?: string | null;
          user_id?: string;
          user_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_loans_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'inventory_items';
            referencedColumns: ['id'];
          },
        ];
      };
      project_activities: {
        Row: {
          activity_date: string;
          activity_type: string;
          content: string | null;
          created_at: string;
          hours_spent: number | null;
          id: string;
          participant_users: Json | null;
          photos: string[] | null;
          pinned: boolean | null;
          project_id: string;
          tags: string[] | null;
          title: string;
          updated_at: string | null;
          user_id: string;
          user_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          activity_date?: string;
          activity_type?: string;
          content?: string | null;
          created_at?: string;
          hours_spent?: number | null;
          id?: string;
          participant_users?: Json | null;
          photos?: string[] | null;
          pinned?: boolean | null;
          project_id: string;
          tags?: string[] | null;
          title: string;
          updated_at?: string | null;
          user_id: string;
          user_name?: string | null;
        };
        Update: {
          activity_date?: string;
          activity_type?: string;
          content?: string | null;
          created_at?: string;
          hours_spent?: number | null;
          id?: string;
          participant_users?: Json | null;
          photos?: string[] | null;
          pinned?: boolean | null;
          project_id?: string;
          tags?: string[] | null;
          title?: string;
          updated_at?: string | null;
          user_id?: string;
          user_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'project_activities_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      project_ai_reports: {
        Row: {
          content: string;
          created_at: string | null;
          created_by: string;
          created_by_name: string;
          id: string;
          is_bookmarked: boolean | null;
          level: string | null;
          project_id: string;
          report_type: string;
          title: string;
          tokens_used: number | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string | null;
          created_by: string;
          created_by_name: string;
          id?: string;
          is_bookmarked?: boolean | null;
          level?: string | null;
          project_id: string;
          report_type?: string;
          title: string;
          tokens_used?: number | null;
        };
        Update: {
          content?: string;
          created_at?: string | null;
          created_by?: string;
          created_by_name?: string;
          id?: string;
          is_bookmarked?: boolean | null;
          level?: string | null;
          project_id?: string;
          report_type?: string;
          title?: string;
          tokens_used?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'project_ai_reports_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      project_comments: {
        Row: {
          content: string;
          created_at: string | null;
          id: string;
          project_id: string | null;
          user_id: string | null;
          user_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string | null;
          id?: string;
          project_id?: string | null;
          user_id?: string | null;
          user_name?: string | null;
        };
        Update: {
          content?: string;
          created_at?: string | null;
          id?: string;
          project_id?: string | null;
          user_id?: string | null;
          user_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'project_comments_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_comments_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      project_files: {
        Row: {
          created_at: string | null;
          file_type: string | null;
          file_url: string;
          id: string;
          name: string;
          project_id: string | null;
          uploaded_by: string | null;
          uploaded_by_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          file_type?: string | null;
          file_url: string;
          id?: string;
          name: string;
          project_id?: string | null;
          uploaded_by?: string | null;
          uploaded_by_name?: string | null;
        };
        Update: {
          created_at?: string | null;
          file_type?: string | null;
          file_url?: string;
          id?: string;
          name?: string;
          project_id?: string | null;
          uploaded_by?: string | null;
          uploaded_by_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'project_files_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_files_uploaded_by_fkey';
            columns: ['uploaded_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      project_members: {
        Row: {
          hours_logged: number | null;
          id: string;
          joined_at: string | null;
          project_id: string | null;
          role: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          hours_logged?: number | null;
          id?: string;
          joined_at?: string | null;
          project_id?: string | null;
          role?: string | null;
          user_id?: string | null;
        };
        Update: {
          hours_logged?: number | null;
          id?: string;
          joined_at?: string | null;
          project_id?: string | null;
          role?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'project_members_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      project_reports: {
        Row: {
          content: string;
          created_at: string | null;
          created_by: string | null;
          created_by_name: string | null;
          id: string;
          is_ai_generated: boolean | null;
          project_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          id?: string;
          is_ai_generated?: boolean | null;
          project_id?: string | null;
        };
        Update: {
          content?: string;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          id?: string;
          is_ai_generated?: boolean | null;
          project_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'project_reports_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_reports_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      project_tasks: {
        Row: {
          actual_hours: number | null;
          assigned_cargo: string | null;
          assigned_to: string | null;
          assigned_to_name: string | null;
          assigned_users: Json | null;
          checklist: Json | null;
          created_at: string | null;
          description: string | null;
          due_date: string | null;
          estimated_hours: number | null;
          id: string;
          priority: string | null;
          project_id: string | null;
          status: string | null;
          task_type: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          actual_hours?: number | null;
          assigned_cargo?: string | null;
          assigned_to?: string | null;
          assigned_to_name?: string | null;
          assigned_users?: Json | null;
          checklist?: Json | null;
          created_at?: string | null;
          description?: string | null;
          due_date?: string | null;
          estimated_hours?: number | null;
          id?: string;
          priority?: string | null;
          project_id?: string | null;
          status?: string | null;
          task_type?: string | null;
          title: string;
        };
        Update: {
          actual_hours?: number | null;
          assigned_cargo?: string | null;
          assigned_to?: string | null;
          assigned_to_name?: string | null;
          assigned_users?: Json | null;
          checklist?: Json | null;
          created_at?: string | null;
          description?: string | null;
          due_date?: string | null;
          estimated_hours?: number | null;
          id?: string;
          priority?: string | null;
          project_id?: string | null;
          status?: string | null;
          task_type?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'project_tasks_assigned_to_fkey';
            columns: ['assigned_to'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_tasks_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      projects: {
        Row: {
          actual_hours: number | null;
          cover_color: string | null;
          created_at: string | null;
          created_by: string | null;
          created_by_name: string | null;
          description: string | null;
          end_date: string | null;
          estimated_hours: number | null;
          id: string;
          priority: string | null;
          reviewer_id: string | null;
          reviewer_name: string | null;
          start_date: string | null;
          status: string | null;
          title: string;
          type: string | null;
        };
        ComputedFields: never;
        Insert: {
          actual_hours?: number | null;
          cover_color?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          description?: string | null;
          end_date?: string | null;
          estimated_hours?: number | null;
          id?: string;
          priority?: string | null;
          reviewer_id?: string | null;
          reviewer_name?: string | null;
          start_date?: string | null;
          status?: string | null;
          title: string;
          type?: string | null;
        };
        Update: {
          actual_hours?: number | null;
          cover_color?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          description?: string | null;
          end_date?: string | null;
          estimated_hours?: number | null;
          id?: string;
          priority?: string | null;
          reviewer_id?: string | null;
          reviewer_name?: string | null;
          start_date?: string | null;
          status?: string | null;
          title?: string;
          type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'projects_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string | null;
          endpoint: string;
          id: string;
          p256dh: string;
          user_agent: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string | null;
          endpoint: string;
          id?: string;
          p256dh: string;
          user_agent?: string | null;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string | null;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          user_agent?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      team_members: {
        Row: {
          id: string;
          joined_at: string | null;
          sub_role: string | null;
          sub_role_description: string | null;
          team_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          joined_at?: string | null;
          sub_role?: string | null;
          sub_role_description?: string | null;
          team_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          id?: string;
          joined_at?: string | null;
          sub_role?: string | null;
          sub_role_description?: string | null;
          team_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'team_members_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      team_roles: {
        Row: {
          color: string | null;
          created_at: string | null;
          created_by: string | null;
          created_by_name: string | null;
          description: string | null;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          color?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          created_by_name?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      teams: {
        Row: {
          color: string | null;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          color?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'teams_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      users: {
        Row: {
          avatar_url: string | null;
          created_at: string | null;
          email: string | null;
          id: string;
          joined_project_at: string | null;
          name: string | null;
          notif_email: boolean | null;
          notif_push: boolean | null;
          role: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string | null;
          email?: string | null;
          id: string;
          joined_project_at?: string | null;
          name?: string | null;
          notif_email?: boolean | null;
          notif_push?: boolean | null;
          role?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string | null;
          email?: string | null;
          id?: string;
          joined_project_at?: string | null;
          name?: string | null;
          notif_email?: boolean | null;
          notif_push?: boolean | null;
          role?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_role: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
