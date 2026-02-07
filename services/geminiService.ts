
import { GoogleGenAI, Modality } from "@google/genai";

/**
 * AI Instance Generator
 */
// Fix: Added customKey parameter to getAIInstance to allow dynamic API key usage
const getAIInstance = (customKey?: string) => {
  const sessionKey = localStorage.getItem('tm_global_api_key');
  const apiKey = (customKey && customKey.trim().length > 30) 
    ? customKey.trim() 
    : (sessionKey && sessionKey.trim().length > 30) 
      ? sessionKey.trim() 
      : process.env.API_KEY;

  if (!apiKey) {
    throw new Error("API Key Missing: Please set API_KEY in environment or via Global Settings.");
  }
  
  return new GoogleGenAI({ apiKey });
};

const retryWithBackoff = async <T>(fn: () => Promise<T>, retries = 2, delay = 2000): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    const errorMsg = error?.message || "";
    if (errorMsg.includes('401') || errorMsg.includes('API_KEY_INVALID')) throw new Error("API Key မှားယွင်းနေပါသည်။");
    if (errorMsg.includes('429') || errorMsg.includes('Quota')) throw new Error("အသုံးပြုမှုနှုန်း ပြည့်သွားပါပြီ။");
    if (retries > 0) {
      await new Promise(r => setTimeout(r, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

/**
 * Advanced Image Generation
 */
export const generateThumbnail = async (prompt: string, customKey?: string, options?: { referenceImgs?: string[], aspectRatio?: string }) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
    
    const parts: any[] = [];
    
    // Add multiple reference images if provided
    if (options?.referenceImgs && options.referenceImgs.length > 0) {
      options.referenceImgs.forEach(img => {
        const data = img.includes(',') ? img.split(',')[1] : img;
        parts.push({ inlineData: { data, mimeType: 'image/png' } });
      });
    }

    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: (options?.aspectRatio as any) || "1:1"
        }
      }
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
    }
    return null;
  });
};

// Fix: Added customKey parameter to analyzeVideo to resolve argument count error in views/VideoRecapView.tsx
export const analyzeVideo = async (videoInput: string | File, mimeType: string, targetLang: string = "Burmese", customKey?: string) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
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
    parts.push({ text: `Analyze this video and create a narrated script in ${targetLang}. Output strictly as a JSON array of objects with 'time' (seconds) and 'text' (narration). Do not add markdown code blocks.` });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: parts },
      config: { temperature: 0.2, thinkingConfig: { thinkingBudget: 1000 } }
    });
    return (response.text || "[]").trim();
  });
};

export const generateSpeech = async (text: string, voiceName: string = 'Zephyr', customKey?: string, style?: string) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
    let promptText = text;
    if (style) {
        const styles: Record<string, string> = { 'EXCITING': 'Say excitedly: ', 'CALM': 'Say calmly: ', 'PROFESSIONAL': 'Say professionally: ', 'NARRATIVE': 'Narrate: ' };
        if (styles[style]) promptText = `${styles[style]}${text}`;
    }
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: promptText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  });
};

export const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

function decode(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

export async function playPCM(base64Audio: string): Promise<{ source: AudioBufferSourceNode }> {
  if (audioContext.state === 'suspended') await audioContext.resume();
  const data = decode(base64Audio);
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

export const translateText = async (prompt: string, targetLang: string, customKey?: string, fileData?: { data: string, mimeType: string }) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
    const parts: any[] = [];
    if (fileData) parts.push({ inlineData: fileData });
    parts.push({ text: prompt });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts },
      config: { thinkingConfig: { thinkingBudget: 1000 } }
    });
    return response.text;
  });
};

export const generateStory = async (prompt: string, customKey?: string) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts: [{ text: prompt }] },
      config: { thinkingConfig: { thinkingBudget: 1500 } }
    });
    return response.text;
  });
};

export const transcribeAudio = async (base64: string, mimeType: string, targetLang: string = "Burmese", customKey?: string) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: base64, mimeType } }, { text: `Transcribe strictly into ${targetLang}.` }] },
      config: { temperature: 0.1 }
    });
    return response.text;
  });
};

export const generateVideoSubtitles = async (base64Video: string, mimeType: string, customKey?: string) => {
  return retryWithBackoff(async () => {
    // Fix: Pass customKey to getAIInstance
    const ai = getAIInstance(customKey);
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ inlineData: { data: base64Video, mimeType: mimeType } }, { text: `Generate SRT subtitles for this video in Burmese.` }] },
      config: { temperature: 0.1 }
    });
    return response.text;
  });
};
