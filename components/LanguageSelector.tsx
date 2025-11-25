import React from 'react';
import { Language } from '../types';
import { Languages } from 'lucide-react';

interface LanguageSelectorProps {
  selected: Language;
  onChange: (lang: Language) => void;
  label: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ selected, onChange, label }) => {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-gray-700 flex items-center gap-1">
        <Languages className="w-4 h-4" />
        {label}
      </label>
      <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
        <button
          onClick={() => onChange(Language.ENGLISH)}
          className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all ${
            selected === Language.ENGLISH
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
          }`}
        >
          English
        </button>
        <button
          onClick={() => onChange(Language.HINDI)}
          className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all ${
            selected === Language.HINDI
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
          }`}
        >
          Hindi / हिंदी
        </button>
      </div>
    </div>
  );
};
