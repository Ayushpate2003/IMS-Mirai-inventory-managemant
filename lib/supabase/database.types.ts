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
      categories: {
        Row: {
          id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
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
      user_role: "admin" | "user" | "member"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
