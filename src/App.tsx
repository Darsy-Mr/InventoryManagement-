import { useState, useEffect, useRef } from 'react';
import { Search, Plus, Upload, Download, Filter, Package } from 'lucide-react';
import ProductTable from './components/ProductTable';
import AddProductModal from './components/AddProductModal';
import InventoryHistorySidebar from './components/InventoryHistorySidebar';
import { Product } from './lib/supabase';
import { productService } from './services/productService';
import { parseCSV, downloadCSV } from './utils/csvParser';

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isHistorySidebarOpen, setIsHistorySidebarOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, [searchQuery, selectedCategory]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const { data } = await productService.getAllProducts(
        undefined,
        undefined,
        'name',
        'asc',
        selectedCategory || undefined,
        searchQuery || undefined
      );
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const cats = await productService.getUniqueCategories();
      setCategories(cats);
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const handleExport = async () => {
    try {
      const csvContent = await productService.exportProducts();
      downloadCSV(csvContent, `products_${new Date().toISOString().split('T')[0]}.csv`);
    } catch (error) {
      console.error('Error exporting products:', error);
      alert('Failed to export products');
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsedProducts = parseCSV(text);

      if (parsedProducts.length === 0) {
        alert('No valid products found in CSV file');
        return;
      }

      const result = await productService.importProducts(parsedProducts);

      alert(
        `Import complete!\nAdded: ${result.added}\nSkipped (duplicates): ${result.skipped}${
          result.errors.length > 0 ? `\nErrors: ${result.errors.length}` : ''
        }`
      );

      loadProducts();
      loadCategories();
    } catch (error) {
      console.error('Error importing products:', error);
      alert('Failed to import products');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleViewHistory = (product: Product) => {
    setSelectedProduct(product);
    setIsHistorySidebarOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Package size={32} className="text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Inventory Management</h1>
          </div>
          <p className="text-gray-600">Manage your product inventory with ease</p>
        </div>

        <div className="mb-6 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:flex-initial sm:w-80">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div className="relative flex-1 sm:flex-initial sm:w-48">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white appearance-none cursor-pointer"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Plus size={20} />
              Add Product
            </button>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Upload size={20} />
              <span className="sm:inline">Import CSV</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleImport}
              className="hidden"
            />

            <button
              onClick={handleExport}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Download size={20} />
              <span className="sm:inline">Export CSV</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-500">Loading products...</p>
          </div>
        ) : (
          <ProductTable
            products={products}
            onProductUpdate={loadProducts}
            onViewHistory={handleViewHistory}
          />
        )}
      </div>

      <AddProductModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          loadProducts();
          loadCategories();
        }}
      />

      <InventoryHistorySidebar
        product={selectedProduct}
        isOpen={isHistorySidebarOpen}
        onClose={() => {
          setIsHistorySidebarOpen(false);
          setSelectedProduct(null);
        }}
      />
    </div>
  );
}

export default App;
