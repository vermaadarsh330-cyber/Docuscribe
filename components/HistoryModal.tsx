import React from 'react';
import { HistoryItem } from '../types';
import { X, Clock, Trash2, ArrowRight } from 'lucide-react';
import { Button } from './Button';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onLoad: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  history,
  onLoad,
  onDelete,
  onClear,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden animate-slide-up">
        
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-2 text-gray-800">
            <Clock className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold">History</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-gray-200 rounded-full transition-colors text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No history yet.</p>
              <p className="text-xs mt-1">Processed documents will appear here.</p>
            </div>
          ) : (
            history.map((item) => (
              <div 
                key={item.id} 
                className="group bg-white border border-gray-200 hover:border-blue-300 rounded-xl p-3 transition-all shadow-sm hover:shadow-md"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-800 text-sm truncate max-w-[200px] sm:max-w-[250px]">
                      {item.filename}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {new Date(item.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                    {item.targetLanguage}
                  </span>
                </div>
                
                <p className="text-xs text-gray-500 line-clamp-2 mb-3 bg-gray-50 p-2 rounded-md italic">
                  "{item.text}"
                </p>

                <div className="flex gap-2 justify-end">
                  <button 
                    onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Button 
                    variant="primary" 
                    onClick={() => { onLoad(item); onClose(); }}
                    className="py-1 px-3 text-xs h-8"
                  >
                    Load <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {history.length > 0 && (
          <div className="p-3 border-t border-gray-100 bg-gray-50 flex justify-between">
            <button 
              onClick={onClear}
              className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
            >
              Clear All History
            </button>
            <div className="text-xs text-gray-400 flex items-center">
              Stored locally on device
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
