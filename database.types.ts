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
    PostgrestVersion: '12.2.12 (cd3cf9e)'
  }
  public: {
    Tables: {
      categories: {
        Row: {
          id: number
          name: string | null
        }
        Insert: {
          id?: number
          name?: string | null
        }
        Update: {
          id?: number
          name?: string | null
        }
        Relationships: []
      }
      household_invites: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          expires_at: string
          household_id: string
          id: string
          revoked_at: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          household_id: string
          id?: string
          revoked_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          household_id?: string
          id?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'household_invites_household_id_fkey'
            columns: ['household_id']
            isOneToOne: false
            referencedRelation: 'households'
            referencedColumns: ['id']
          },
        ]
      }
      household_join_attempts: {
        Row: {
          attempted_at: string
          id: number
          user_id: string
        }
        Insert: {
          attempted_at?: string
          id?: number
          user_id: string
        }
        Update: {
          attempted_at?: string
          id?: number
          user_id?: string
        }
        Relationships: []
      }
      household_members: {
        Row: {
          household_id: string
          joined_at: string
          role: Database['public']['Enums']['HouseholdRole']
          user_id: string
        }
        Insert: {
          household_id: string
          joined_at?: string
          role?: Database['public']['Enums']['HouseholdRole']
          user_id: string
        }
        Update: {
          household_id?: string
          joined_at?: string
          role?: Database['public']['Enums']['HouseholdRole']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'household_members_household_id_fkey'
            columns: ['household_id']
            isOneToOne: false
            referencedRelation: 'households'
            referencedColumns: ['id']
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      ingredients: {
        Row: {
          id: number
          name: string
        }
        Insert: {
          id?: number
          name: string
        }
        Update: {
          id?: number
          name?: string
        }
        Relationships: []
      }
      ingredients_recipes: {
        Row: {
          ingredient_id: number
          quantity: string
          recipe_id: number
          unit: Database['public']['Enums']['IngredientUnit'] | null
        }
        Insert: {
          ingredient_id: number
          quantity: string
          recipe_id: number
          unit?: Database['public']['Enums']['IngredientUnit'] | null
        }
        Update: {
          ingredient_id?: number
          quantity?: string
          recipe_id?: number
          unit?: Database['public']['Enums']['IngredientUnit'] | null
        }
        Relationships: [
          {
            foreignKeyName: 'ingredients_recipes_ingredient_id_fkey'
            columns: ['ingredient_id']
            isOneToOne: false
            referencedRelation: 'ingredients'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'ingredients_recipes_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      planning: {
        Row: {
          household_id: string
          date: string
          id: number
          note: string | null
          recipe_id: number | null
          type: number
          user_id: string
        }
        Insert: {
          household_id?: string
          date: string
          id?: number
          note?: string | null
          recipe_id?: number | null
          type: number
          user_id: string
        }
        Update: {
          household_id?: string
          date?: string
          id?: number
          note?: string | null
          recipe_id?: number | null
          type?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'planning_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      recipes: {
        Row: {
          household_id: string
          category_id: number | null
          content: string | null
          created_at: string
          description: string | null
          has_image: boolean
          image_path: string | null
          id: number
          meal_type: Database['public']['Enums']['MealType'] | null
          name: string
          nb_persons: number
          owner_id: string | null
        }
        Insert: {
          household_id?: string
          category_id?: number | null
          content?: string | null
          created_at?: string
          description?: string | null
          has_image?: boolean
          image_path?: string | null
          id?: number
          meal_type?: Database['public']['Enums']['MealType'] | null
          name: string
          nb_persons: number
          owner_id?: string | null
        }
        Update: {
          household_id?: string
          category_id?: number | null
          content?: string | null
          created_at?: string
          description?: string | null
          has_image?: boolean
          image_path?: string | null
          id?: number
          meal_type?: Database['public']['Enums']['MealType'] | null
          name?: string
          nb_persons?: number
          owner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'recipes_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      shopping_list: {
        Row: {
          completed_at: string | null
          household_id: string
          created_at: string
          id: number
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          household_id?: string
          created_at?: string
          id?: number
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          household_id?: string
          created_at?: string
          id?: number
          user_id?: string | null
        }
        Relationships: []
      }
      shopping_list_meal: {
        Row: {
          created_at: string
          date: string | null
          id: number
          note: string | null
          recipe_id: number | null
          recipe_name: string | null
          shopping_list_id: number
          type: number | null
        }
        Insert: {
          created_at?: string
          date?: string | null
          id?: number
          note?: string | null
          recipe_id?: number | null
          recipe_name?: string | null
          shopping_list_id: number
          type?: number | null
        }
        Update: {
          created_at?: string
          date?: string | null
          id?: number
          note?: string | null
          recipe_id?: number | null
          recipe_name?: string | null
          shopping_list_id?: number
          type?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'shopping_list_meal_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'shopping_list_meal_shopping_list_id_fkey'
            columns: ['shopping_list_id']
            isOneToOne: false
            referencedRelation: 'shopping_list'
            referencedColumns: ['id']
          },
        ]
      }
      shopping_list_recipe: {
        Row: {
          checked: boolean
          created_at: string
          id: number
          ingredient_id: number | null
          ingredient_name: string | null
          quantity: string | null
          shopping_list_id: number
          unit: string | null
        }
        Insert: {
          checked?: boolean
          created_at?: string
          id?: number
          ingredient_id?: number | null
          ingredient_name?: string | null
          quantity?: string | null
          shopping_list_id: number
          unit?: string | null
        }
        Update: {
          checked?: boolean
          created_at?: string
          id?: number
          ingredient_id?: number | null
          ingredient_name?: string | null
          quantity?: string | null
          shopping_list_id?: number
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'shopping_list_recipe_ingredient_id_fkey'
            columns: ['ingredient_id']
            isOneToOne: false
            referencedRelation: 'ingredients'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'shopping_list_recipe_shopping_list_id_fkey'
            columns: ['shopping_list_id']
            isOneToOne: false
            referencedRelation: 'shopping_list'
            referencedColumns: ['id']
          },
        ]
      }
      steps_recipes: {
        Row: {
          created_at: string
          id: number
          recipe_id: number
          step: string
        }
        Insert: {
          created_at?: string
          id?: number
          recipe_id: number
          step: string
        }
        Update: {
          created_at?: string
          id?: number
          recipe_id?: number
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: 'steps_recipes_recipe_id_fkey'
            columns: ['recipe_id']
            isOneToOne: false
            referencedRelation: 'recipes'
            referencedColumns: ['id']
          },
        ]
      }
      unit_conversions: {
        Row: {
          factor: number
          from_unit: string
          id: number
          ingredient_id: number | null
          to_unit: string
        }
        Insert: {
          factor: number
          from_unit: string
          id?: number
          ingredient_id?: number | null
          to_unit: string
        }
        Update: {
          factor?: number
          from_unit?: string
          id?: number
          ingredient_id?: number | null
          to_unit?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_recipes_to_shopping_list: {
        Args: { p_recipe_ids: number[]; p_shopping_list_id: number }
        Returns: undefined
      }
      can_access_recipe: {
        Args: { p_recipe_id: number }
        Returns: boolean
      }
      can_plan_recipe: {
        Args: { p_household_id: string; p_recipe_id: number }
        Returns: boolean
      }
      create_household_invite: {
        Args: never
        Returns: {
          code: string
          expires_at: string
        }[]
      }
      current_household_id: { Args: never; Returns: string }
      generate_and_insert_shopping_list: {
        Args: { p_dates: string[]; p_household_id: string }
        Returns: number
      }
      get_favorite_recipes: {
        Args: never
        Returns: {
          category_id: number
          category_name: string
          data: string
          id: number
          nb_persons: number
          recipe_name: string
        }[]
      }
      household_member_profiles: {
        Args: never
        Returns: {
          email: string
          joined_at: string
          role: Database['public']['Enums']['HouseholdRole']
          user_id: string
        }[]
      }
      is_household_member: {
        Args: { p_household_id: string }
        Returns: boolean
      }
      join_household: {
        Args: { p_code: string }
        Returns: {
          household_id: string | null
          status: string
        }[]
      }
      leave_household: { Args: never; Returns: string }
      preview_household_invite: {
        Args: { p_code: string }
        Returns: {
          household_name: string | null
          member_count: number | null
          member_labels: string[] | null
          status: string
        }[]
      }
      recipe_id_from_image_path: { Args: { p_name: string }; Returns: number }
      rename_household: { Args: { p_name: string }; Returns: undefined }
      revoke_household_invite: { Args: never; Returns: undefined }
    }
    Enums: {
      HouseholdRole: 'owner' | 'member'
      IngredientUnit:
        | 'cl'
        | 'kg'
        | 'g'
        | 'c.a.s'
        | 'c.a.c'
        | 'l'
        | 'ml'
        | 'sachet'
      MealType: 'lunch' | 'dinner' | 'both'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      HouseholdRole: ['owner', 'member'],
      IngredientUnit: ['cl', 'kg', 'g', 'c.a.s', 'c.a.c', 'l', 'ml', 'sachet'],
      MealType: ['lunch', 'dinner', 'both'],
    },
  },
} as const
