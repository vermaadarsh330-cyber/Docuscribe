import { Document, Packer, Paragraph, TextRun } from "docx";
import FileSaver from "file-saver";

export const generateWordDocument = async (text: string, filename: string = "document.docx") => {
  // Split text by newlines to create paragraphs
  const lines = text.split('\n');
  
  const children = lines.map(line => {
    // Basic clean up
    const cleanLine = line.trim();
    if (!cleanLine) return new Paragraph({});
    
    return new Paragraph({
      children: [
        new TextRun({
          text: cleanLine,
          font: "Calibri", // Standard font
          size: 24, // 12pt
        }),
      ],
      spacing: {
        after: 200, // Space after paragraph
      },
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: children,
      },
    ],
  });

  try {
    const blob = await Packer.toBlob(doc);
    // Handle different export formats for file-saver (default function vs object with saveAs property)
    const saveAs = (FileSaver as any).saveAs || FileSaver;
    saveAs(blob, filename);
  } catch (error) {
    console.error("Error generating DOCX:", error);
    alert("Failed to generate Word document.");
  }
};