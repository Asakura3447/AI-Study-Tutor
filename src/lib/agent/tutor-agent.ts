import { ClassificationSkill, ClassificationResult } from "./skills/classification-skill";
import { TeachingSkill, TeachingResult } from "./skills/teaching-skill";
import { QuizSkill, QuizResult } from "./skills/quiz-skill";

export interface TutorAgentResult {
  classification: ClassificationResult;
  teaching: TeachingResult;
  quiz: QuizResult;
}

export class TutorAgent {
  private classificationSkill: ClassificationSkill;
  private teachingSkill: TeachingSkill;
  private quizSkill: QuizSkill;

  constructor() {
    this.classificationSkill = new ClassificationSkill();
    this.teachingSkill = new TeachingSkill();
    this.quizSkill = new QuizSkill();
  }

  /**
   * Orchestrates the agent flow.
   * Runs Skill 1 -> Skill 2 -> Skill 3 sequentially.
   * @param imageBase64 Base64 string of the uploaded image
   * @param mimeType Image mime type (e.g. image/jpeg, image/png)
   * @param onProgress Optional callback to report progress updates
   */
  async run(
    imageBase64: string,
    mimeType: string = "image/jpeg",
    onProgress?: (stage: "classifying" | "teaching" | "quizzing" | "done" | "error", message: string) => void
  ): Promise<TutorAgentResult> {
    try {
      // Step 1: Question Classification Skill
      if (onProgress) onProgress("classifying", "正在分析題目內容並判定所屬章節...");
      const classification = await this.classificationSkill.run(imageBase64, mimeType);

      // Step 2: Teaching Skill
      if (onProgress) onProgress("teaching", "已完成章節判定。正在生成觀念說明與解題思路...");
      const teaching = await this.teachingSkill.run(
        classification.questionDescription,
        classification.chapters
      );

      // Step 3: Quiz Generation Skill
      if (onProgress) onProgress("quizzing", "已完成教學引導。正在為您生成類似練習題...");
      const quiz = await this.quizSkill.run(
        classification.questionDescription,
        classification.chapters
      );

      if (onProgress) onProgress("done", "分析與教學內容生成完畢！");
      return {
        classification,
        teaching,
        quiz
      };
    } catch (error) {
      if (onProgress) onProgress("error", error instanceof Error ? error.message : String(error));
      throw error;
    }
  }
}
