# AI Study Tutor - Agentic AI 課堂期末專題

這是一個專為學生打造的 **Agentic AI 智慧學習導師 (AI Study Tutor)** Web App。  
學生只需上傳題目圖片，系統中的 AI Agent 便會協同多個特化 Skills，自動完成**題目分析與章節判定**、**核心知識點教學**、**解題思路導引**，並自動生成一題**類似練習題**供學生互動練習。

---

## 🚀 核心設計理念與架構 (MVP)

本專案遵循**單一 Agent 與多個專屬 Skills** 的架構設計，拒絕過度工程化，專注於提供流暢、完整且易於展示 (Demo) 的學習流程。

```mermaid
graph TD
    User([學生上傳題目圖片]) --> Agent[AI Study Tutor Agent]
    
    subgraph Agent Flow
        Agent --> S1[Skill 1: Question Classification]
        S1 -->|分析題目並判定 3 個可能章節| S2[Skill 2: Teaching]
        S2 -->|生成知識點說明與逐步解題思路| S3[Skill 3: Quiz Generation]
        S3 -->|生成相似單選題練習與詳細解析| Agent
    end
    
    Agent --> UI[互動式學習儀表板]
```

### 1. Agent 核心 (Orchestrator)
- **TutorAgent** (`src/lib/agent/tutor-agent.ts`)：負責調度並串聯 3 個 Skill 的順序執行。將 Skill 1 的輸出傳遞給 Skill 2，再將結果匯入 Skill 3。

### 2. 特化 Skills
- **Question Classification Skill** (`src/lib/agent/skills/classification-skill.ts`)：
  - 接收圖片 (Base64) 數據。
  - 使用 Gemini 2.5 Flash 辨識題目，將題目轉錄為文字，並精準判定 3 個最相關的學科章節。
- **Teaching Skill** (`src/lib/agent/skills/teaching-skill.ts`)：
  - 根據題目與判定的章節，產出關聯的公式、定理與核心觀念（以 Markdown/LaTeX 格式呈現）。
  - 提供不直接透露答案的逐步解題思路指引。
- **Quiz Generation Skill** (`src/lib/agent/skills/quiz-skill.ts`)：
  - 設計一題難度與觀念極為相近的**單選練習題**（含四個選項）。
  - 提供正確答案與對應的詳細解析。

---

## 🛠 專案目錄結構

```text
程式設計期末/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── tutor/
│   │   │       └── route.ts         # 串接 Agent 的 API Endpoint
│   │   ├── globals.css              # Tailwind CSS 樣式設定
│   │   ├── layout.tsx               # 網頁 Layout 設定
│   │   └── page.tsx                 # 主互動頁面 (上傳、進度追蹤、分頁顯示與練習題互動)
│   ├── components/
│   │   └── markdown-renderer.tsx    # 輕量級 Markdown 渲染器 (支援 LaTeX 公式與程式碼)
│   └── lib/
│       └── agent/
│           ├── tutor-agent.ts       # 任務調度 Agent
│           └── skills/
│               ├── classification-skill.ts # Skill 1
│               ├── teaching-skill.ts       # Skill 2
│               └── quiz-skill.ts           # Skill 3
├── .env.example                     # 環境變數範本
├── .env                             # 本地環境變數 (請於此設定 GEMINI_API_KEY)
├── package.json
└── tsconfig.json
```

---

## ⚙️ 快速開始與部署

### 1. 取得 Gemini API 金鑰
請前往 [Google AI Studio](https://aistudio.google.com/) 免費申請 Gemini API Key。

### 2. 設定環境變數
在專案根目錄建立 `.env` 檔案（或直接修改已建立的 `.env`），加入您的金鑰：
```env
GEMINI_API_KEY=您的_Gemini_API_Key
```

### 3. 安裝依賴與啟動
在終端機中執行：
```bash
# 安裝相依套件 (若尚未安裝)
npm install

# 啟動本地開發伺服器
npm run dev
```
啟動後，請在瀏覽器中打開 [http://localhost:3000](http://localhost:3000) 即可使用。

---

## 📝 課堂期末專題心得撰寫指引 (專為學生準備)

本專案特意採用**架構清晰、免資料庫、免複雜 Multi-Agent 框架**的設計，非常適合用來撰寫開發心得與報告。以下為報告重點切入建議：

1. **Agentic 設計的優勢**：
   - 相較於傳統「單次 Prompt」直接叫大模型解答，本專案將任務拆解為「分類 (Classification) -> 理論教學 (Teaching) -> 檢定練習 (Quiz)」三個階段。
   - 階段性 Prompt 使 Gemini 可以專注於單一目標，減少資訊過載或幻覺，並能提供更具教學價值的「不直接給答案」解題引導。
2. **Gemini 2.5 Flash 的多模態與 JSON Schema**：
   - 專案充分發揮了 Gemini 2.5 Flash 的圖片理解 (Multimodal) 能力，學生可隨手拍下作業即可輸入。
   - 使用 `@google/generative-ai` 的 `responseSchema` 鎖定輸出格式為 JSON，確保 Skill 之間的參數傳遞（如 `chapters` 陣列、Quiz 的選項等）100% 穩定，不會因模型輸出雜訊而導致網頁出錯。
3. **前端使用者體驗 (UX)**：
   - 使用者介面包含貼心的拖曳上傳與貼上 (Ctrl+V) 功能，並設計了分步 Progress Bar。
   - 隨堂練習採用互動式按鈕，回答後立即顯示答題結果（對/錯），並可展開閱讀詳細解析，實現了閉環式的自主學習。
