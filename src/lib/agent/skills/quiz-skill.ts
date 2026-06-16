import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

export interface QuizResult {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export class QuizSkill {
  private genAI: GoogleGenerativeAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || "";
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async run(questionDescription: string, chapters: string[]): Promise<QuizResult> {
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
            question: {
              type: SchemaType.STRING,
              description: "A similar practice question testing the same concepts but with different numbers or setup (Markdown formatted, Traditional Chinese)."
            },
            options: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.STRING },
              description: "Four multiple choice options (A, B, C, D) including the option labels, e.g. ['A. 15', 'B. 20', 'C. 25', 'D. 30']."
            },
            correctAnswer: {
              type: SchemaType.STRING,
              description: "The correct answer option (e.g. 'A' or 'B' or 'C' or 'D')."
            },
            explanation: {
              type: SchemaType.STRING,
              description: "Detailed explanation and step-by-step solution to this practice question (Markdown formatted, Traditional Chinese)."
            }
          },
          required: ["question", "options", "correctAnswer", "explanation"]
        }
      }
    });

    const prompt = `你是一位專業的大學/高中家教。請根據以下原始題目與知識章節，設計一題「非常類似但數值或架構不同」的單選題練習題，讓學生練習並檢驗學習成果。

【原始題目內容】
${questionDescription}

【判定可能章節】
${chapters.map((c, i) => `${i + 1}. ${c}`).join("\n")}

請產出：
1. 練習題題目 (question)
2. 四個選項 (options) - 必須是 A, B, C, D 開頭的字串陣列
3. 正確答案 (correctAnswer) - 必須是 "A"、"B"、"C" 或 "D" 其中一個字元
4. 詳細解析 (explanation) - 解釋為什麼此選項正確，其餘選項為何錯誤

請回傳符合 Schema 的 JSON 格式。`;

    let lastError: any;
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const parsed: QuizResult = JSON.parse(responseText);
        return parsed;
      } catch (error) {
        lastError = error;
        console.warn(`QuizSkill Attempt ${attempt} failed:`, error);
        if (attempt < maxRetries) {
          // Exponential backoff delay
          await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
        }
      }
    }

    throw new Error(`練習題生成失敗 (重試 ${maxRetries} 次後): ${lastError instanceof Error ? lastError.message : String(lastError)}`);
  }
}
