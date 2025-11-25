import React, { useState, useEffect } from 'react';
import { FileUploader } from './components/FileUploader';
import { LanguageSelector } from './components/LanguageSelector';
import { Button } from './components/Button';
import { HistoryModal } from './components/HistoryModal';
import { Language, ProcessingState, HandwritingStyle, InkColor, HistoryItem } from './types';
import { analyzeAndTranslateDocument, generateHandwrittenImage, editHandwrittenImage } from './services/geminiService';
import { fileToBase64, getMimeType } from './utils/fileHelpers';
import { generateWordDocument } from './utils/docGenerator';
import { generatePdf } from './utils/pdfGenerator';
import { FileText, Download, Sparkles, AlertCircle, PenTool, Image as ImageIcon, Wand2, MonitorDown, History } from 'lucide-react';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [targetLang, setTargetLang] = useState<Language>(Language.ENGLISH);
  const [resultText, setResultText] = useState<string>("");
  const [status, setStatus] = useState<ProcessingState['status']>('idle');
  const [errorMessage, setErrorMessage] = useState<string>("");
  
  // Handwriting states
  const [handwritingStatus, setHandwritingStatus] = useState<ProcessingState['status']>('idle');
  const [handwritingImage, setHandwritingImage] = useState<string | null>(null);
  const [handwritingStyle, setHandwritingStyle] = useState<HandwritingStyle>('Casual');
  const [inkColor, setInkColor] = useState<InkColor>('Blue');

  // Editing states
  const [editPrompt, setEditPrompt] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // History states
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // PWA Install state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    // Load history from local storage
    const savedHistory = localStorage.getItem('docuscribe_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const saveToHistory = (text: string, filename: string, lang: Language) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      filename,
      timestamp: new Date().toISOString(),
      text,
      targetLanguage: lang,
    };

    const updatedHistory = [newItem, ...history].slice(0, 50); // Keep last 50 items
    setHistory(updatedHistory);
    localStorage.setItem('docuscribe_history', JSON.stringify(updatedHistory));
  };

  const deleteHistoryItem = (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    localStorage.setItem('docuscribe_history', JSON.stringify(updatedHistory));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('docuscribe_history');
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setResultText(item.text);
    setTargetLang(item.targetLanguage as Language);
    setHandwritingImage(null);
    setHandwritingStatus('idle');
    // If we want to simulate a file load, we can't really reconstruct the File object easily,
    // but we can set the UI to a state where the result is visible.
    // We clear the file input since we don't have the original file anymore.
    setFile(null);
    setStatus('success');
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  const handleProcess = async () => {
    if (!file) return;

    setStatus('processing');
    setErrorMessage("");
    setResultText("");
    setHandwritingImage(null);
    setHandwritingStatus('idle');
    setEditPrompt("");

    try {
      const base64Data = await fileToBase64(file);
      const mimeType = getMimeType(file);
      
      const text = await analyzeAndTranslateDocument(base64Data, mimeType, targetLang);
      setResultText(text);
      setStatus('success');
      
      // Save to history on success
      saveToHistory(text, file.name, targetLang);

    } catch (error) {
      console.error(error);
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : "An unknown error occurred");
    }
  };

  const handleDownloadDocx = () => {
    if (!resultText) return;
    const filename = `DocuScribe_${new Date().toISOString().split('T')[0]}.docx`;
    generateWordDocument(resultText, filename);
  };

  const handleDownloadPdf = async () => {
    if (!resultText) return;
    try {
      const filename = `DocuScribe_${new Date().toISOString().split('T')[0]}.pdf`;
      await generatePdf('result-content', filename);
    } catch (error) {
      alert("Failed to create PDF");
    }
  };

  const handleGenerateHandwriting = async () => {
    if (!resultText) return;
    setHandwritingStatus('processing');
    try {
      const base64Img = await generateHandwrittenImage(resultText, handwritingStyle, inkColor);
      setHandwritingImage(base64Img);
      setHandwritingStatus('success');
    } catch (error) {
      console.error(error);
      setHandwritingStatus('error');
      alert(error instanceof Error ? error.message : "Failed to generate handwriting image.");
    }
  };

  const handleEditHandwriting = async () => {
    if (!handwritingImage || !editPrompt.trim()) return;
    
    setIsEditing(true);
    try {
      const newImage = await editHandwrittenImage(handwritingImage, editPrompt);
      setHandwritingImage(newImage);
      setEditPrompt(""); // Clear prompt after success
    } catch (error) {
      console.error("Edit failed", error);
      alert("Failed to edit image. " + (error instanceof Error ? error.message : ""));
    } finally {
      setIsEditing(false);
    }
  };

  const handleDownloadHandwriting = () => {
    if (!handwritingImage) return;
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${handwritingImage}`;
    link.download = `Handwritten_${new Date().toISOString().split('T')[0]}.png`;
    link.click();
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 font-sans text-gray-900">
      <div className="max-w-5xl mx-auto">
        
        {/* Top Right Controls (Install & History) */}
        <div className="absolute top-4 right-4 flex gap-2">
          {isInstallable && (
            <button 
              onClick={handleInstallClick}
              className="flex items-center gap-2 px-3 py-2 bg-gray-900 text-white rounded-full text-sm font-medium hover:bg-gray-800 transition-colors shadow-lg"
              title="Install App"
            >
              <MonitorDown className="w-4 h-4" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}
          <button
            onClick={() => setIsHistoryOpen(true)}
            className="flex items-center gap-2 px-3 py-2 bg-white text-gray-700 border border-gray-200 rounded-full text-sm font-medium hover:bg-gray-100 transition-colors shadow-sm"
            title="History"
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">History</span>
          </button>
        </div>

        {/* History Modal */}
        <HistoryModal 
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          history={history}
          onLoad={loadHistoryItem}
          onDelete={deleteHistoryItem}
          onClear={clearHistory}
        />

        {/* Header */}
        <div className="text-center mb-10 relative mt-8 sm:mt-0">
          <div className="inline-flex items-center justify-center p-3 bg-blue-600 rounded-2xl shadow-lg mb-4">
            <FileText className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2 tracking-tight">
            Gemini DocuScribe
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Upload images or PDFs containing English or Hindi text. 
            We'll extract, translate, and format it for MS Word, PDF, or Handwritten Notes.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Left Column: Input */}
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 flex flex-col h-full border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 text-sm">1</span>
              Upload & Configure
            </h2>
            
            <div className="space-y-6 flex-1">
              <FileUploader 
                selectedFile={file}
                onFileSelect={setFile}
                onClear={() => {
                  setFile(null);
                  setStatus('idle');
                  setResultText("");
                  setHandwritingImage(null);
                  setHandwritingStatus('idle');
                }}
              />

              <LanguageSelector 
                label="Target Language (Output)"
                selected={targetLang}
                onChange={setTargetLang}
              />
            </div>

            <div className="mt-8 pt-6 border-t border-gray-100">
              <Button 
                onClick={handleProcess}
                disabled={!file || status === 'processing'}
                isLoading={status === 'processing'}
                className="w-full py-4 text-lg shadow-blue-200"
              >
                {status === 'processing' ? 'Analyzing & Translating...' : 'Analyze Document'}
              </Button>
              {status === 'error' && (
                <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4" />
                  {errorMessage}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Output */}
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 flex flex-col h-full border border-gray-100 relative overflow-hidden">
             <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 text-sm">2</span>
              Result & Export
            </h2>

            {resultText ? (
              <div className="flex-1 flex flex-col h-full overflow-hidden animate-fade-in gap-4">
                
                {/* Text Result Area */}
                <div className="flex-1 overflow-y-auto bg-gray-50 rounded-lg p-4 border border-gray-200 shadow-inner max-h-[400px]">
                  <div id="result-content" className="bg-white p-4">
                    <p className="whitespace-pre-wrap text-gray-700 leading-relaxed font-serif">
                      {resultText}
                    </p>
                  </div>
                </div>

                {/* Handwriting Result Area */}
                {handwritingImage && (
                  <div className="flex flex-col gap-3">
                    <div className="relative group rounded-lg overflow-hidden border border-gray-200 bg-gray-100">
                       <img 
                        src={`data:image/png;base64,${handwritingImage}`} 
                        alt="Generated Handwriting" 
                        className="w-full h-48 object-cover object-top hover:h-auto transition-all duration-300"
                       />
                       <div className="absolute top-2 right-2">
                         <Button variant="secondary" onClick={handleDownloadHandwriting} className="text-xs py-1 px-2 shadow-sm">
                           <Download className="w-3 h-3" /> Save Image
                         </Button>
                       </div>
                    </div>

                    {/* AI Edit Tools */}
                    <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100 flex items-center gap-2">
                      <div className="relative flex-1">
                        <input 
                          type="text" 
                          value={editPrompt}
                          onChange={(e) => setEditPrompt(e.target.value)}
                          placeholder="AI Edit (e.g. 'Add a coffee stain', 'Make it messy')..."
                          className="w-full pl-3 pr-3 py-2 text-sm rounded-md border border-indigo-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
                          onKeyDown={(e) => e.key === 'Enter' && handleEditHandwriting()}
                        />
                      </div>
                      <Button 
                        onClick={handleEditHandwriting} 
                        disabled={!editPrompt.trim() || isEditing}
                        isLoading={isEditing}
                        variant="secondary"
                        className="py-2 px-3"
                        title="Apply AI Edit"
                      >
                         <Wand2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-3">
                   <div className="flex gap-3">
                      <Button 
                        onClick={handleDownloadDocx}
                        variant="secondary"
                        className="flex-1 py-2 text-sm"
                      >
                        <Download className="w-4 h-4" />
                        Word (.docx)
                      </Button>
                      <Button 
                        onClick={handleDownloadPdf}
                        variant="secondary"
                        className="flex-1 py-2 text-sm bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white"
                      >
                        <Download className="w-4 h-4" />
                        PDF
                      </Button>
                   </div>
                   
                   {!handwritingImage && (
                     <div className="mt-2 p-3 bg-indigo-50 rounded-xl border border-indigo-100 space-y-3">
                       <div className="flex gap-3">
                         <div className="flex-1">
                            <label className="text-xs font-semibold text-gray-600 mb-1 block uppercase tracking-wide">Style</label>
                            <select 
                              value={handwritingStyle}
                              onChange={(e) => setHandwritingStyle(e.target.value as HandwritingStyle)}
                              className="w-full text-sm rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-1.5 px-2 bg-white"
                            >
                              <option value="Neat">Neat</option>
                              <option value="Casual">Casual</option>
                              <option value="Cursive">Cursive</option>
                              <option value="Messy">Messy</option>
                            </select>
                         </div>
                         <div className="flex-1">
                            <label className="text-xs font-semibold text-gray-600 mb-1 block uppercase tracking-wide">Ink Color</label>
                            <select 
                              value={inkColor}
                              onChange={(e) => setInkColor(e.target.value as InkColor)}
                              className="w-full text-sm rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-1.5 px-2 bg-white"
                            >
                              <option value="Blue">Blue</option>
                              <option value="Black">Black</option>
                              <option value="Red">Red</option>
                              <option value="Green">Green</option>
                            </select>
                         </div>
                       </div>
                       <Button 
                         onClick={handleGenerateHandwriting}
                         variant="outline"
                         isLoading={handwritingStatus === 'processing'}
                         className="w-full py-2 text-sm border-indigo-200 text-indigo-700 hover:bg-white bg-white shadow-sm"
                       >
                         <PenTool className="w-4 h-4" />
                         Generate Handwritten Pic (Gemini)
                       </Button>
                     </div>
                   )}
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                {status === 'processing' ? (
                  <div className="text-center p-6">
                     <Sparkles className="w-12 h-12 text-blue-400 mx-auto mb-4 animate-pulse" />
                     <p className="font-medium text-gray-500">Gemini is reading your document...</p>
                     <p className="text-xs text-gray-400 mt-2">This might take a few seconds</p>
                  </div>
                ) : (
                  <div className="text-center p-6">
                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-20" />
                    <p>Processed text will appear here</p>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Footer info */}
        <div className="mt-12 text-center text-gray-400 text-sm">
          <p>Powered by Gemini 3.0 Pro & Gemini 2.5 Flash Image. Supports English & Hindi.</p>
        </div>
      </div>
    </div>
  );
}
