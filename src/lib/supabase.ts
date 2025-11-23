import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Product {
  id: string;
  name: string;
  unit: string | null;
  category: string | null;
  brand: string | null;
  stock: number;
  status: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
}

export interface InventoryHistory {
  id: string;
  product_id: string;
  old_quantity: number;
  new_quantity: number;
  change_date: string;
  user_info: string | null;
  created_at: string;
}
