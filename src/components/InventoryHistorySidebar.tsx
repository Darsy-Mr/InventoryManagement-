import { useEffect, useState } from 'react';
import { X, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import { Product, InventoryHistory } from '../lib/supabase';
import { productService } from '../services/productService';

interface InventoryHistorySidebarProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function InventoryHistorySidebar({ product, isOpen, onClose }: InventoryHistorySidebarProps) {
  const [history, setHistory] = useState<InventoryHistory[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (product && isOpen) {
      loadHistory();
    }
  }, [product, isOpen]);

  const loadHistory = async () => {
    if (!product) return;

    try {
      setLoading(true);
      const data = await productService.getInventoryHistory(product.id);
      setHistory(data);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose}></div>

      <div className="relative bg-white w-full max-w-md h-full shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b bg-gray-50">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Inventory History</h2>
            {product && <p className="text-sm text-gray-600 mt-1">{product.name}</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-gray-500">Loading history...</div>
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Clock size={48} className="text-gray-300 mb-4" />
              <p className="text-gray-500">No inventory changes recorded yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((record) => {
                const change = record.new_quantity - record.old_quantity;
                const isIncrease = change > 0;

                return (
                  <div key={record.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {isIncrease ? (
                          <TrendingUp size={20} className="text-green-600" />
                        ) : (
                          <TrendingDown size={20} className="text-red-600" />
                        )}
                        <span
                          className={`text-sm font-semibold ${
                            isIncrease ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {isIncrease ? '+' : ''}
                          {change} units
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">{formatDate(record.change_date)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Previous:</span>
                        <span className="ml-2 font-medium text-gray-900">{record.old_quantity}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">New:</span>
                        <span className="ml-2 font-medium text-gray-900">{record.new_quantity}</span>
                      </div>
                    </div>

                    {record.user_info && (
                      <div className="mt-2 text-xs text-gray-500">
                        Updated by: {record.user_info}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
