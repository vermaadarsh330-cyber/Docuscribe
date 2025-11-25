import { GoogleGenAI } from "@google/genai";
import { Language, HandwritingStyle, InkColor } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeAndTranslateDocument = async (
  base64Data: string,
  mimeType: string,
  targetLanguage: Language
): Promise<string> => {
  
  const prompt = `
    Task: High-Accuracy Document Digitization and Translation.
    
    Input: The attached file (Image or PDF).
    Target Language: ${targetLanguage}.

    Instructions:
    1. Precision OCR: Extract every word from the document exactly as it appears. Pay extreme attention to spelling, especially for Hindi (Devanagari) scripts and mixed-language (Code-mixed) sentences.
    2. Contextual Translation & Refinement:
       - Transform the entire text into ${targetLanguage}.
       - If Target is English: Translate all Hindi content to professional English. Correct any grammatical errors in the original English text without altering the meaning.
       - If Target is Hindi: Translate all English content to natural, standard Hindi. Preserve original Hindi text.
    3. Structural Fidelity: Maintain the exact paragraph breaks, bullet points, and headings found in the original document.
    4. Output Requirement: Return ONLY the final converted text. Do not include headers, explanations, or markdown code blocks (like \`\`\`).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        // Lower temperature for deterministic, high-accuracy output
        temperature: 0.1, 
        // Increase topK slightly to consider more high-probability tokens but still keep it focused
        topK: 32,
        topP: 0.95,
      }
    });

    return response.text || "No text could be extracted.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Failed to analyze document. Please try again.");
  }
};

export const generateHandwrittenImage = async (
  text: string, 
  style: HandwritingStyle, 
  color: InkColor
): Promise<string> => {
  // Increased limit to support "complete text" request.
  // Note: Extremely long text (multiple pages) may still be condensed by the model due to resolution limits.
  const MAX_CHARS = 1500;
  const isTruncated = text.length > MAX_CHARS;
  const textToRender = isTruncated 
    ? text.substring(0, MAX_CHARS) + "..." 
    : text;

  const prompt = `
    Create a high-resolution image of a full page handwritten note on lined paper.
    
    TEXT CONTENT (Write EXACTLY as shown, do not summarize):
    "${textToRender}"
    
    VISUAL INSTRUCTIONS:
    - Handwriting Style: ${style} (Human-like, Natural).
    - Ink Color: ${color} (Ballpoint pen texture).
    - HUMAN IMPERFECTIONS (Crucial): 
      1. Introduce slight variations in letter slant and size (not robotic).
      2. Use inconsistent spacing between words.
      3. Add variable baseline alignment (lines slightly waving).
      4. Include 1-2 minor ink blots, smudges, or a crossed-out word to verify authenticity.
    - Layout: Use the entire page. Adjust handwriting size to ensure ALL the provided text fits on the page.
    - View: Top-down, clear lighting.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "3:4" // Portrait mode to fit more text like a real document
        }
      }
    });

    const candidate = response.candidates?.[0];
    
    if (!candidate) {
      throw new Error("No response candidates returned from the model.");
    }

    // Check for image part
    for (const part of candidate.content?.parts || []) {
      if (part.inlineData && part.inlineData.data) {
        return part.inlineData.data;
      }
    }

    // If no image, check for text refusal to provide better error info
    const textPart = candidate.content?.parts?.find(p => p.text);
    if (textPart?.text) {
      console.warn("Model returned text instead of image:", textPart.text);
      throw new Error(`Model refused to generate image: "${textPart.text}"`);
    }
    
    // Check finish reasons
    if (candidate.finishReason === 'SAFETY') {
      throw new Error("Generation blocked by safety settings. The text might contain sensitive content.");
    }
    if (candidate.finishReason === 'RECITATION') {
      throw new Error("Generation blocked due to potential copyright or recitation checks.");
    }
    
    throw new Error("The model did not return an image. The text might be too complex to render visually.");
  } catch (error: any) {
    console.error("Gemini Image Gen Error:", error);
    // Rethrow with the message we constructed or the API error message
    throw new Error(error.message || "Failed to generate handwritten image.");
  }
};

export const editHandwrittenImage = async (
  currentImageBase64: string,
  instruction: string
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: currentImageBase64
            }
          },
          {
            text: `Edit this handwritten note image. Instruction: ${instruction}. Ensure the text remains legible and the document structure is preserved.`
          }
        ]
      },
      config: {
        imageConfig: {
          aspectRatio: "3:4" 
        }
      }
    });

    const candidate = response.candidates?.[0];
    if (!candidate) throw new Error("No response from model");

    for (const part of candidate.content?.parts || []) {
      if (part.inlineData && part.inlineData.data) {
        return part.inlineData.data;
      }
    }

    throw new Error("Model did not return an edited image.");

  } catch (error: any) {
    console.error("Gemini Image Edit Error:", error);
    throw new Error(error.message || "Failed to edit image.");
  }
};
