import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

export interface TeachingResult {
  concepts: string;
  solvingSteps: string;
}

export class TeachingSkill {
  private genAI: GoogleGenerativeAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY || "";
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async run(questionDescription: string, chapters: string[]): Promise<TeachingResult> {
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
            concepts: {
              type: SchemaType.STRING,
              description: "Detailed explanation of core academic concepts and knowledge points needed to solve this problem (Markdown formatted, Traditional Chinese)."
            },
            solvingSteps: {
              type: SchemaType.STRING,
              description: "Step-by-step logic, methodology, and derivation flow to solve the question (Markdown formatted, Traditional Chinese)."
            }
          },
          required: ["concepts", "solvingSteps"]
        }
      }
    });

    const prompt = `你是一位專業的大學/高中家教。針對以下題目及分類章節，進行知識點教學與解題引導。

【題目內容描述】
${questionDescription}

【判定可能章節】
${chapters.map((c, i) => `${i + 1}. ${c}`).join("\n")}

請你產出：
1. 「知識點說明」 (concepts)：詳細解釋此題涉及的定理、公式或觀念。可使用 Markdown 格式 (支援 LaTeX 公式或程式碼區塊)。
2. 「解題思路與步驟」 (solvingSteps)：以清晰的邏輯，循序漸進引導學生如何思考並解開這道題，包含計算過程或程式撰寫邏輯。請務必詳細。

請回傳符合 Schema 的 JSON 格式。`;

    let lastError: any;
    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const parsed: TeachingResult = JSON.parse(responseText);
        return parsed;
      } catch (error) {
        lastError = error;
        console.warn(`TeachingSkill Attempt ${attempt} failed:`, error);
        if (attempt < maxRetries) {
          // Exponential backoff delay
          await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
        }
      }
    }

    throw new Error(`教學內容生成失敗 (重試 ${maxRetries} 次後): ${lastError instanceof Error ? lastError.message : String(lastError)}`);
  }
}
