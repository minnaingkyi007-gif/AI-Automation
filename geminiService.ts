
import { GoogleGenAI, Modality } from "@google/genai";

const getAI = (customKey?: string) => {
  const apiKey = (customKey && customKey.trim().length > 0) 
    ? customKey.trim() 
    : process.env.API_KEY;
  if (!apiKey) throw new Error("API Key Configuration Error.");
  return new GoogleGenAI({ apiKey });
};

const retryWithBackoff = async <T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> => {
  try { return await fn(); } catch (error: any) {
    if (retries > 0) {
      await new Promise(r => setTimeout(r, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

export const generateThumbnail = async (prompt: string, customKey?: string, options?: { referenceImgs?: string[], aspectRatio?: string }) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    const parts: any[] = [];
    
    if (options?.referenceImgs && options.referenceImgs.length > 0) {
      options.referenceImgs.forEach((img) => {
        const data = img.includes(',') ? img.split(',')[1] : img;
        parts.push({ 
          inlineData: { data, mimeType: 'image/png' } 
        });
      });
    }

    const enhancedPrompt = `
      TASK: Generate an ELITE WORLD-CLASS MASTERPIECE BACKGROUND for a YouTube Thumbnail.
      VISION: ${prompt}
      
      STRICT DESIGN DIRECTIVES:
      - CINEMATIC STYLE: Deep dramatic shadows, anamorphic flares, cinematic color grading (Teal & Orange or Noir).
      - PREMIUM LIGHTING: Studio Grade 3D Lighting, high contrast, vibrant HDR.
      - COMPOSITION: Rule of thirds, ensure clean space for text overlays (do not generate text pixels).
      
      ACCURACY & SYNTHESIS:
      - If reference images are provided: YOU MUST flawlessly synthesize and integrate these subjects into the background environment as primary focal points.
      - LOCATION TRUTH: Strictly use authentic architecture (e.g., Mrauk-U stone for Rakhine, red bricks for Bagan).
      - QUALITY: 4K resolution, digital art masterpiece, extremely sharp details.
    `;

    parts.push({ text: enhancedPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: { 
        imageConfig: { 
          aspectRatio: (options?.aspectRatio as any) || "16:9" 
        } 
      }
    });
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
    return null;
  });
};

export const generateStory = async (prompt: string, customKey?: string) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: [{ text: prompt }] },
      config: { thinkingConfig: { thinkingBudget: 2000 } }
    });
    return response.text;
  });
};

export const translateText = async (prompt: string, targetLang: string, customKey?: string, fileData?: { data: string, mimeType: string }) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    const parts: any[] = [];
    if (fileData) parts.push({ inlineData: fileData });
    parts.push({ text: prompt });
    // Optimized for speed with Flash model for SRT/Large translations
    const response = await ai.models.generateContent({ 
      model: 'gemini-3-flash-preview', 
      contents: { parts },
      config: { temperature: 0.1 }
    });
    return response.text;
  });
};

export const generateSpeech = async (text: string, voiceName: string = 'Zephyr', customKey?: string, style?: string) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: (style ? `Say as ${style}: ` : "") + text }] }],
      config: { responseModalities: [Modality.AUDIO], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  });
};

export const analyzeVideo = async (videoInput: string | File, mimeType: string, targetLang: string = "Burmese", customKey?: string) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    let parts: any[] = [];
    if (videoInput instanceof File) {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(videoInput);
      });
      parts.push({ inlineData: { data: base64, mimeType: mimeType } });
    } else {
      parts.push({ inlineData: { data: videoInput, mimeType: mimeType } });
    }
    parts.push({ text: `Analyze this video and create JSON script in ${targetLang}.` });
    const response = await ai.models.generateContent({ model: 'gemini-3-pro-preview', contents: { parts } });
    return response.text || "[]";
  });
};

export const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
export async function playPCM(base64Audio: string): Promise<{ source: AudioBufferSourceNode }> {
  if (audioContext.state === 'suspended') await audioContext.resume();
  const binaryString = atob(base64Audio);
  const data = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) data[i] = binaryString.charCodeAt(i);
  const dataInt16 = new Int16Array(data.buffer);
  const buffer = audioContext.createBuffer(1, dataInt16.length, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.start();
  return { source };
}

export const transcribeAudio = async (base64: string, mimeType: string, targetLang: string = "Burmese", customKey?: string) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: base64, mimeType } }, { text: `Transcribe strictly into ${targetLang}.` }] }
    });
    return response.text;
  });
};

export const generateVideoSubtitles = async (base64Video: string, mimeType: string, customKey?: string) => {
  return retryWithBackoff(async () => {
    const ai = getAI(customKey);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: base64Video, mimeType: mimeType } }, { text: `Generate SRT subtitles for this video in Burmese.` }] }
    });
    return response.text;
  });
};
