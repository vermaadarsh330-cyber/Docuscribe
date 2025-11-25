import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

export const generatePdf = async (elementId: string, filename: string = "document.pdf") => {
  const element = document.getElementById(elementId);
  if (!element) throw new Error("Content element not found");

  try {
    // We use html2canvas to capture the element as an image first.
    // This is the most reliable way to handle complex scripts like Hindi/Devanagari
    // without dealing with complex font embedding in pure jsPDF.
    const canvas = await html2canvas(element, {
      scale: 2, // Higher resolution for better quality
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/png');
    
    // Initialize PDF document
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    // Calculate height maintaining aspect ratio
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

    // Add image to PDF
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    
    pdf.save(filename);
  } catch (error) {
    console.error("PDF Generation Error:", error);
    throw new Error("Failed to generate PDF.");
  }
};