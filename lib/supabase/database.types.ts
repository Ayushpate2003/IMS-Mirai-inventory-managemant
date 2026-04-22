export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          action: string
          entity_type: string
          entity_id: string
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          actor_id?: string | null
          action: string
          entity_type: string
          entity_id: string
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          actor_id?: string | null
          action?: string
          entity_type?: string
          entity_id?: string
          metadata?: Json | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      categories: {
        Row: {
          id: string
          name: string
          description: string | null
          governance_type: Database["public"]["Enums"]["governance_type"]
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          governance_type?: Database["public"]["Enums"]["governance_type"]
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          governance_type?: Database["public"]["Enums"]["governance_type"]
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          id: string
          email: string
          token: string
          role: Database["public"]["Enums"]["user_role"]
          expires_at: string
          used_at: string | null
          sent_by_id: string
          created_at: string
        }
        Insert: {
          id?: string
          email: string
          token: string
          role?: Database["public"]["Enums"]["user_role"]
          expires_at: string
          used_at?: string | null
          sent_by_id: string
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          token?: string
          role?: Database["public"]["Enums"]["user_role"]
          expires_at?: string
          used_at?: string | null
          sent_by_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_sent_by_id_fkey"
            columns: ["sent_by_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      users: {
        Row: {
          id: string
          email: string
          role: Database["public"]["Enums"]["user_role"]
          status: Database["public"]["Enums"]["user_status"]
          last_login_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          role?: Database["public"]["Enums"]["user_role"]
          status?: Database["public"]["Enums"]["user_status"]
          last_login_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          role?: Database["public"]["Enums"]["user_role"]
          status?: Database["public"]["Enums"]["user_status"]
          last_login_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          id: string
          name: string
          sku: string
          description: string | null
          image_url: string | null
          ai_generated: boolean
          quantity: number
          unit: string
          min_threshold: number
          max_threshold: number
          is_deleted: boolean
          category_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          sku: string
          description?: string | null
          image_url?: string | null
          ai_generated?: boolean
          quantity?: number
          unit?: string
          min_threshold?: number
          max_threshold?: number
          is_deleted?: boolean
          category_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          sku?: string
          description?: string | null
          image_url?: string | null
          ai_generated?: boolean
          quantity?: number
          unit?: string
          min_threshold?: number
          max_threshold?: number
          is_deleted?: boolean
          category_id?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            referencedRelation: "categories"
            referencedColumns: ["id"]
          }
        ]
      }
      inventory_requests: {
        Row: {
          id: string
          product_id: string
          user_id: string
          quantity: number
          purpose: string
          status: Database["public"]["Enums"]["request_status"]
          admin_note: string | null
          processed_at: string | null
          processed_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          user_id: string
          quantity: number
          purpose: string
          status?: Database["public"]["Enums"]["request_status"]
          admin_note?: string | null
          processed_at?: string | null
          processed_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          user_id?: string
          quantity?: number
          purpose?: string
          status?: Database["public"]["Enums"]["request_status"]
          admin_note?: string | null
          processed_at?: string | null
          processed_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_requests_product_id_fkey"
            columns: ["product_id"]
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_requests_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_requests_processed_by_fkey"
            columns: ["processed_by"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          id: string
          email: string
          name: string
          role: Database["public"]["Enums"]["user_role"]
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          name?: string
          role?: Database["public"]["Enums"]["user_role"]
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string
          role?: Database["public"]["Enums"]["user_role"]
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      stock_alerts: {
        Row: {
          id: string
          alert_type: Database["public"]["Enums"]["alert_type"]
          product_id: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          alert_type: Database["public"]["Enums"]["alert_type"]
          product_id: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          alert_type?: Database["public"]["Enums"]["alert_type"]
          product_id?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_alerts_product_id_fkey"
            columns: ["product_id"]
            referencedRelation: "products"
            referencedColumns: ["id"]
          }
        ]
      }
      transactions: {
        Row: {
          id: string
          quantity: number
          purpose: string
          note: string | null
          action_type: Database["public"]["Enums"]["transaction_type"]
          product_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          quantity: number
          purpose: string
          note?: string | null
          action_type?: Database["public"]["Enums"]["transaction_type"]
          product_id: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          quantity?: number
          purpose?: string
          note?: string | null
          action_type?: Database["public"]["Enums"]["transaction_type"]
          product_id?: string
          user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_product_id_fkey"
            columns: ["product_id"]
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      alert_type: "low_stock" | "overstock"
      transaction_type: "take" | "admin_add" | "admin_remove" | "return" | "replace"
      governance_type: "none" | "admin_approval"
      request_status: "pending" | "approved" | "rejected"
      user_status: "invited" | "active"
      user_role: "admin" | "user" | "member"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
