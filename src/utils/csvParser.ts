import { Product } from '../lib/supabase';

export const parseCSV = (csvText: string): Omit<Product, 'id' | 'created_at' | 'updated_at'>[] => {
  const lines = csvText.split('\n').filter((line) => line.trim());

  if (lines.length === 0) {
    throw new Error('CSV file is empty');
  }

  const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, '').toLowerCase());
  const products: Omit<Product, 'id' | 'created_at' | 'updated_at'>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim().replace(/"/g, ''));

    const product: any = {
      name: '',
      unit: null,
      category: null,
      brand: null,
      stock: 0,
      status: null,
      image: null,
    };

    headers.forEach((header, index) => {
      const value = values[index] || '';

      if (header === 'name') {
        product.name = value;
      } else if (header === 'stock') {
        product.stock = parseInt(value) || 0;
      } else if (header in product) {
        product[header] = value || null;
      }
    });

    if (product.name) {
      product.status = product.stock === 0 ? 'Out of Stock' : 'In Stock';
      products.push(product);
    }
  }

  return products;
};

export const downloadCSV = (csvContent: string, filename: string = 'products.csv') => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};
