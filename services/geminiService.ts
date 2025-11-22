import { GoogleGenAI, Type } from "@google/genai";
import { Tone } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const rewriteContent = async (content: string, tone: Tone): Promise<string> => {
  const prompt = `
    Hãy viết lại nội dung sau đây bằng tiếng Việt.
    Tone giọng: ${tone}.
    Giữ nguyên ý nghĩa cốt lõi nhưng thay đổi cấu trúc câu và từ vựng để tạo sự mới mẻ.
    Nội dung gốc:
    "${content}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "";
  } catch (error) {
    console.error("Gemini Rewrite Error:", error);
    throw error;
  }
};

export const spinContent = async (content: string, count: number): Promise<string[]> => {
  const prompt = `
    Tạo ra ${count} phiên bản khác nhau của nội dung sau bằng tiếng Việt.
    Mỗi phiên bản phải khác biệt về câu từ nhưng giữ nguyên ý nghĩa.
    Nội dung gốc:
    "${content}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        }
      }
    });
    
    const jsonText = response.text || "[]";
    const variations = JSON.parse(jsonText);
    
    if (Array.isArray(variations)) {
        return variations.map((v: any) => typeof v === 'string' ? v : JSON.stringify(v));
    }
    return [];
  } catch (error) {
    console.error("Gemini Spin Error:", error);
    throw error;
  }
};

export const crawlContentSimulated = async (url: string): Promise<string> => {
    // In a real app, this would be a backend call.
    // We ask Gemini to simulate extracting key info if it were a text dump, 
    // or just generate a summary based on the URL context (Simulated).

    const prompt = `
      Hãy đóng vai một trình thu thập thông tin.
      Tôi cung cấp cho bạn một URL (giả lập): ${url}.
      Hãy tạo ra một nội dung mẫu (khoảng 100-200 từ) liên quan đến thị trường Crypto/Binance 
      mà có thể xuất hiện ở URL đó. Nội dung nên hấp dẫn để đăng lên Binance Square.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });

    return response.text || "";
}