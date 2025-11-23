import { supabase, Product, InventoryHistory } from '../lib/supabase';

export const productService = {
  async getAllProducts(
    page?: number,
    limit?: number,
    sortBy?: string,
    sortOrder?: 'asc' | 'desc',
    category?: string,
    searchQuery?: string
  ) {
    let query = supabase.from('products').select('*', { count: 'exact' });

    if (category) {
      query = query.eq('category', category);
    }

    if (searchQuery) {
      query = query.ilike('name', `%${searchQuery}%`);
    }

    if (sortBy) {
      query = query.order(sortBy, { ascending: sortOrder === 'asc' });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    if (page && limit) {
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);
    }

    const { data, error, count } = await query;

    if (error) throw error;

    return { data: data as Product[], count };
  },

  async getProductById(id: string) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data as Product | null;
  },

  async createProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) {
    const status = product.stock === 0 ? 'Out of Stock' : 'In Stock';

    const { data, error } = await supabase
      .from('products')
      .insert([{ ...product, status, updated_at: new Date().toISOString() }])
      .select()
      .single();

    if (error) throw error;
    return data as Product;
  },

  async updateProduct(id: string, updates: Partial<Product>) {
    const oldProduct = await this.getProductById(id);

    if (!oldProduct) {
      throw new Error('Product not found');
    }

    if (updates.stock !== undefined) {
      updates.status = updates.stock === 0 ? 'Out of Stock' : 'In Stock';
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (updates.stock !== undefined && updates.stock !== oldProduct.stock) {
      await this.addInventoryHistory({
        product_id: id,
        old_quantity: oldProduct.stock,
        new_quantity: updates.stock,
        change_date: new Date().toISOString(),
        user_info: 'System User',
      });
    }

    return data as Product;
  },

  async deleteProduct(id: string) {
    const { error } = await supabase.from('products').delete().eq('id', id);

    if (error) throw error;
  },

  async addInventoryHistory(history: Omit<InventoryHistory, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('inventory_history')
      .insert([history])
      .select()
      .single();

    if (error) throw error;
    return data as InventoryHistory;
  },

  async getInventoryHistory(productId: string) {
    const { data, error } = await supabase
      .from('inventory_history')
      .select('*')
      .eq('product_id', productId)
      .order('change_date', { ascending: false });

    if (error) throw error;
    return data as InventoryHistory[];
  },

  async getUniqueCategories() {
    const { data, error } = await supabase
      .from('products')
      .select('category')
      .not('category', 'is', null);

    if (error) throw error;

    const categories = [...new Set(data.map((item) => item.category))].filter(Boolean);
    return categories as string[];
  },

  async importProducts(products: Omit<Product, 'id' | 'created_at' | 'updated_at'>[]) {
    const results = {
      added: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const product of products) {
      try {
        const existing = await supabase
          .from('products')
          .select('id')
          .eq('name', product.name)
          .maybeSingle();

        if (existing.data) {
          results.skipped++;
          continue;
        }

        await this.createProduct(product);
        results.added++;
      } catch (error) {
        results.errors.push(`Failed to import ${product.name}: ${error}`);
      }
    }

    return results;
  },

  async exportProducts() {
    const { data, error } = await supabase.from('products').select('*');

    if (error) throw error;

    const headers = ['Name', 'Unit', 'Category', 'Brand', 'Stock', 'Status'];
    const csvRows = [headers.join(',')];

    data.forEach((product: Product) => {
      const row = [
        product.name,
        product.unit || '',
        product.category || '',
        product.brand || '',
        product.stock.toString(),
        product.status || '',
      ].map((field) => `"${field}"`);
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  },
};
