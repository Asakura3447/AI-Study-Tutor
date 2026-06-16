import { NextRequest, NextResponse } from "next/server";
import { TutorAgent } from "@/lib/agent/tutor-agent";

// Increase timeout if needed, but Next.js standard is fine for local dev.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { image, mimeType } = body;

    if (!image) {
      return NextResponse.json(
        { error: "請上傳題目圖片" },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "伺服器未設定 GEMINI_API_KEY，請檢查根目錄的 .env 檔案。" },
        { status: 500 }
      );
    }

    const agent = new TutorAgent();
    // Run the agent flow
    const result = await agent.run(image, mimeType || "image/jpeg");

    return NextResponse.json(result);
  } catch (error) {
    console.error("API tutor error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "系統處理過程中發生未知的錯誤" },
      { status: 500 }
    );
  }
}
