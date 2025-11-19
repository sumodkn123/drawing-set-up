
import { GoogleGenAI, Modality } from "@google/genai";
import { VeoConfig } from "../types";

// Helper to get base64 from data URL
const getBase64FromUrl = (dataUrl: string): string => {
  return dataUrl.split(',')[1];
};

// Helper for Veo API Key selection
export const ensureVeoApiKey = async (): Promise<boolean> => {
  if (typeof window !== 'undefined' && (window as any).aistudio) {
    const hasKey = await (window as any).aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio.openSelectKey();
      return true; // Assume success to handle race condition
    }
    return true;
  }
  return false; // Fallback if not in AI Studio environment
};

export const openApiKeyDialog = async () => {
  if (typeof window !== 'undefined' && (window as any).aistudio) {
    await (window as any).aistudio.openSelectKey();
  }
};

/**
 * EDIT IMAGE (Gemini 2.5 Flash Image - Nano Banana)
 */
export const editImageWithAI = async (imageDataUrl: string, prompt: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const base64Data = getBase64FromUrl(imageDataUrl);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: 'image/png',
            },
          },
          {
            text: prompt || "Enhance this image",
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (part && part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Edit Image Error:", error);
    throw error;
  }
};

/**
 * ANALYZE IMAGE (Gemini 3 Pro Preview)
 */
export const analyzeImageWithAI = async (imageDataUrl: string, prompt: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const base64Data = getBase64FromUrl(imageDataUrl);

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: 'image/png',
            },
          },
          {
            text: prompt || "Describe this image in detail.",
          },
        ],
      },
    });

    return response.text || "No analysis provided.";
  } catch (error) {
    console.error("Analyze Image Error:", error);
    throw error;
  }
};

/**
 * ANIMATE IMAGE (Veo 3.1 Fast)
 */
export const animateImageWithVeo = async (imageDataUrl: string, prompt: string, config: VeoConfig): Promise<string> => {
  // Ensure key is selected for Veo
  await ensureVeoApiKey();
  
  // Re-instantiate to ensure we have the selected key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = getBase64FromUrl(imageDataUrl);

  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt || "Animate this scene naturally.",
      image: {
        imageBytes: base64Data,
        mimeType: 'image/png',
      },
      config: {
        numberOfVideos: 1,
        resolution: config.resolution, // '720p' or '1080p'
        aspectRatio: config.aspectRatio,
      }
    });

    // Poll for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5s
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
      throw new Error("Video generation failed to produce a URI");
    }

    // Fetch the actual video bytes using the API key
    const videoRes = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!videoRes.ok) throw new Error("Failed to download generated video");
    
    const videoBlob = await videoRes.blob();
    return URL.createObjectURL(videoBlob);

  } catch (error: any) {
    // Handle specific Veo 404 error regarding entity not found (project selection issue)
    if (error.message && error.message.includes("Requested entity was not found")) {
       if (typeof window !== 'undefined' && (window as any).aistudio) {
          await (window as any).aistudio.openSelectKey();
          throw new Error("Billing project not found. Please select a valid API key/project and try again.");
       }
    }
    console.error("Veo Animation Error:", error);
    throw error;
  }
};

/**
 * GET DRAWING IDEAS (Gemini 2.5 Flash)
 */
export const getDrawingIdeas = async (): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: "You are a fun art teacher for a 7 year old. Give me ONE short, creative, and fun drawing idea. Keep it simple and encouraging. e.g. 'Draw a cat eating pizza in space'.",
    });
    return response.text || "Draw a happy sun wearing sunglasses!";
  } catch (error) {
    console.error("Ideas Error:", error);
    return "Draw your favorite animal!";
  }
};

/**
 * GENERATE ROUGH SKETCH (Gemini 2.5 Flash Image)
 */
export const generateRoughSketch = async (prompt: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    // Create a prompt that ensures a simple outline
    const sketchPrompt = `Create a simple, cute, black and white outline sketch of: "${prompt}". White background. Line art style for a child to color. No shading.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
         parts: [{ text: sketchPrompt }]
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (part && part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("No sketch generated");
  } catch (error) {
    console.error("Sketch Error:", error);
    // Return empty or fallback handled by UI
    throw error;
  }
};

/**
 * TRANSLATE AND RETURN AUDIO BASE64
 * 1. Translate text to Malayalam using Gemini 2.5 Flash
 * 2. Return raw PCM audio base64 from Gemini 2.5 Flash Preview TTS
 */
export const speakTextInMalayalam = async (text: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // 1. Translate
    const translationResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Translate this to Malayalam for a child (keep it simple): "${text}". Return ONLY the Malayalam text.`,
    });
    const malayalamText = translationResponse.text || text;
    console.log("Translated:", malayalamText);

    // 2. Text-to-Speech
    const ttsResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: malayalamText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
      },
    });

    const audioData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (audioData) {
      return audioData; // Return raw base64
    }
    throw new Error("No audio generated");

  } catch (error) {
    console.error("Translation/TTS Error:", error);
    throw error;
  }
};

/**
 * Plays raw PCM audio (16-bit, 24kHz) from a base64 string using AudioContext.
 */
export const playPcmAudio = async (base64Audio: string): Promise<void> => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const audioContext = new AudioContext({ sampleRate: 24000 });
    
    // Decode Base64
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Convert Int16 (PCM) to Float32 for Web Audio API
    const int16Data = new Int16Array(bytes.buffer);
    const float32Data = new Float32Array(int16Data.length);
    for (let i = 0; i < int16Data.length; i++) {
      float32Data[i] = int16Data[i] / 32768.0;
    }

    const buffer = audioContext.createBuffer(1, float32Data.length, 24000);
    buffer.getChannelData(0).set(float32Data);

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    source.start(0);

    return new Promise((resolve) => {
      source.onended = () => {
        resolve();
        // audioContext.close(); // Optional: close if not reusing frequently
      };
    });
  } catch (e) {
    console.error("PCM Playback Error:", e);
    throw e;
  }
};
