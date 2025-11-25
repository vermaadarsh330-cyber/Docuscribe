import React, { useCallback, useState } from 'react';
import { UploadCloud, FileType, X } from 'lucide-react';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  selectedFile: File | null;
  onClear: () => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect, selectedFile, onClear }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  }, [onFileSelect]);

  if (selectedFile) {
    return (
      <div className="w-full p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between animate-fade-in">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="bg-blue-100 p-2 rounded-lg text-blue-600 flex-shrink-0">
            <FileType className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{selectedFile.name}</p>
            <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        </div>
        <button 
          onClick={onClear}
          className="p-2 hover:bg-blue-100 rounded-full text-gray-500 hover:text-red-500 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        w-full h-48 rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all duration-300
        ${isDragging ? 'border-blue-500 bg-blue-50 scale-[1.02]' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50 bg-white'}
      `}
    >
      <input
        type="file"
        id="fileInput"
        className="hidden"
        accept="image/*,application/pdf"
        onChange={handleFileInput}
      />
      <label htmlFor="fileInput" className="flex flex-col items-center cursor-pointer w-full h-full justify-center">
        <div className={`p-4 rounded-full mb-3 ${isDragging ? 'bg-blue-200 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
          <UploadCloud className="w-8 h-8" />
        </div>
        <p className="text-gray-700 font-medium text-center">
          Click to upload or drag & drop
        </p>
        <p className="text-gray-400 text-sm mt-1">
          Images (JPG, PNG) or PDF Documents
        </p>
      </label>
    </div>
  );
};
