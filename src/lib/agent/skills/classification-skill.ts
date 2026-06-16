import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

export interface ClassificationResult {
  questionDescription: string;
  chapters: string[];
}

export class ClassificationSkill {
  private genAI: GoogleGenerativeAI;

  constructor() {
    // Read from environment variable
    const apiKey = process.env.GEMINI_API_KEY || "";
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async run(imageBase64: string, mimeType: string = "image/jpeg"): Promise<ClassificationResult> {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not set in environment variables.");
    }

    const model = this.genAI.getGenerativeModel({
      model: "gemini-flash-latest", // Modified to use the working gemini-flash-latest
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            questionDescription: {
              type: SchemaType.STRING,
              description: "A clear transcription and description of the question shown in the image (in Traditional Chinese)."
            },
            chapters: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.STRING },
              description: "Exactly 3 relevant chapters, sub-chapters, or subject areas that this question falls into (in Traditional Chinese)."
            }
          },
          required: ["questionDescription", "chapters"]
        }
      }
    });

    // Remove base64 data url prefix if exists (e.g. data:image/jpeg;base64,)
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const prompt = `請分析這張題目圖片：
1. 詳細轉錄並描述此題目的內容。
2. 判斷並指出此題目屬於哪三個可能的大學或高中學科章節/知識點領域。
請回傳 JSON 格式。`;

    let lastError: any;
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await model.generateContent([
          prompt,
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType
            }
          }
        ]);

        const responseText = result.response.text();
        const parsed: ClassificationResult = JSON.parse(responseText);
        
        // Ensure we always have exactly 3 chapters
        if (!parsed.chapters || !Array.isArray(parsed.chapters)) {
          parsed.chapters = ["未知章節 1", "未知章節 2", "未知章節 3"];
        } else if (parsed.chapters.length < 3) {
          while (parsed.chapters.length < 3) {
            parsed.chapters.push(`相關學科章節 ${parsed.chapters.length + 1}`);
          }
        } else if (parsed.chapters.length > 3) {
          parsed.chapters = parsed.chapters.slice(0, 3);
        }

        return parsed;
      } catch (error) {
        lastError = error;
        console.warn(`ClassificationSkill Attempt ${attempt} failed:`, error);
        if (attempt < maxRetries) {
          // Exponential backoff delay
          await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
        }
      }
    }

    throw new Error(`題目分析失敗 (重試 ${maxRetries} 次後): ${lastError instanceof Error ? lastError.message : String(lastError)}`);
  }
}
