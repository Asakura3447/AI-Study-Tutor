"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Upload, 
  BookOpen, 
  AlertCircle, 
  FileText, 
  CheckCircle2, 
  ChevronRight, 
  HelpCircle,
  RotateCcw,
  Sparkles,
  ArrowRight
} from "lucide-react";
import { MarkdownRenderer } from "@/components/markdown-renderer";

interface ClassificationResult {
  questionDescription: string;
  chapters: string[];
}

interface TeachingResult {
  concepts: string;
  solvingSteps: string;
}

interface QuizResult {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

interface TutorResponse {
  classification: ClassificationResult;
  teaching: TeachingResult;
  quiz: QuizResult;
}

type Stage = "idle" | "classifying" | "teaching" | "quizzing" | "done" | "error";

export default function Home() {
  const [image, setImage] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [isDragging, setIsDragging] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [result, setResult] = useState<TutorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Interactive Quiz States
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  
  // Active Tab state for teaching content
  const [activeTab, setActiveTab] = useState<"concepts" | "solving" | "quiz">("concepts");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Paste image handler
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf("image") !== -1) {
          const file = item.getAsFile();
          if (file) {
            processFile(file);
          }
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("paste", handlePaste);
    };
  }, []);

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("請上傳圖片檔案 (PNG, JPEG, WEBP)");
      return;
    }
    setImageMime(file.type);
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setImage(e.target.result as string);
        // Reset states
        setResult(null);
        setStage("idle");
        setError(null);
        setSelectedAnswer(null);
        setShowExplanation(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleClear = () => {
    setImage(null);
    setResult(null);
    setStage("idle");
    setStatusMessage("");
    setError(null);
    setSelectedAnswer(null);
    setShowExplanation(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const startAnalysis = async () => {
    if (!image) return;

    setStage("classifying");
    setStatusMessage("正在上傳圖片並啟動 AI Study Tutor Agent...");
    setError(null);
    setSelectedAnswer(null);
    setShowExplanation(false);

    try {
      // Step 1 status simulation
      setStatusMessage("【Skill 1】 正在分析圖片中的題目內容並判定章節...");
      
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          image: image,
          mimeType: imageMime,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "伺服器處理失敗");
      }

      const data: TutorResponse = await response.json();
      
      // Visual transition of stages for demo purpose
      setStage("teaching");
      setStatusMessage("【Skill 2】 章節判定完成！正在生成對應的知識點說明與解題思路...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      setStage("quizzing");
      setStatusMessage("【Skill 3】 教學內容就緒！正在為您量身打造一題相似練習題...");
      await new Promise((resolve) => setTimeout(resolve, 800));

      setResult(data);
      setStage("done");
      setStatusMessage("所有學習內容已為您準備完畢！");
      setActiveTab("concepts");
    } catch (err) {
      console.error(err);
      setStage("error");
      setError(err instanceof Error ? err.message : "發生未知錯誤，請稍後再試。");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 selection:bg-teal-500 selection:text-slate-900 font-sans pb-16">
      {/* Background patterns */}
      <div className="absolute top-0 left-0 w-full h-[500px] bg-gradient-to-b from-teal-500/10 to-transparent pointer-events-none blur-[120px]" />
      
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-slate-950/80 border-b border-slate-900 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-teal-500 to-cyan-400 p-2 rounded-xl text-slate-950 font-bold shadow-lg shadow-teal-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-teal-200 to-white bg-clip-text text-transparent">
                AI Study Tutor
              </h1>
              <p className="text-[10px] text-teal-400 font-mono tracking-widest uppercase">
                Agentic AI Study Assistant
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-xs bg-slate-900 border border-slate-800 text-slate-400 px-3 py-1 rounded-full flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              MVP Mode Online
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 mt-8">
        {/* Banner Section */}
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-3">
            上傳一張題目圖片，立刻開始學習
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm md:text-base">
            系統將自動識別題目類型，為您提供「章節判定」、「核心知識點說明」、「逐步解題導引」並「生成相似練習題」。
          </p>
        </div>

        {/* Main Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Side: Upload & Original Image Preview */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Upload Box */}
            <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 backdrop-blur-sm relative">
              <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
                <Upload className="w-4 h-4 text-teal-400" />
                題目圖片輸入
              </h3>

              {!image ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[260px] ${
                    isDragging
                      ? "border-teal-400 bg-teal-950/20"
                      : "border-slate-800 bg-slate-950/40 hover:border-slate-700 hover:bg-slate-900/20"
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleSelectFile}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-slate-400 mb-4 group-hover:scale-105 transition-transform">
                    <Upload className="w-8 h-8 text-teal-400" />
                  </div>
                  <p className="font-medium text-slate-300 text-sm mb-1">
                    拖曳圖片至此，或點擊選取檔案
                  </p>
                  <p className="text-xs text-slate-500">
                    支援 PNG, JPG, WEBP。亦可直接使用 <span className="bg-slate-800 px-1 py-0.5 rounded text-slate-400">Ctrl + V</span> 貼上擷圖
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950 relative group aspect-video">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image}
                      alt="Uploaded question"
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <button
                        onClick={handleClear}
                        className="bg-rose-500/20 border border-rose-500 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        清除重來
                      </button>
                    </div>
                  </div>

                  {stage === "idle" && (
                    <button
                      onClick={startAnalysis}
                      className="w-full bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 font-bold py-3.5 px-6 rounded-2xl shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      啟動 AI Study Tutor
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Stage Progress Tracker */}
            {stage !== "idle" && (
              <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 backdrop-blur-sm space-y-4">
                <h3 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-400" />
                  Agent 任務流程執行狀態
                </h3>

                <div className="space-y-3">
                  {/* Skill 1 State */}
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/40 border border-slate-900">
                    <span className="flex items-center gap-2">
                      {stage === "classifying" ? (
                        <span className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
                      ) : stage !== "error" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-slate-800 border border-slate-700" />
                      )}
                      <span className={stage === "classifying" ? "text-teal-400 font-semibold" : "text-slate-400"}>
                        Skill 1: 題目辨識與章節判定
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">Gemini 1.5 Flash (Latest)</span>
                  </div>

                  {/* Skill 2 State */}
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/40 border border-slate-900">
                    <span className="flex items-center gap-2">
                      {stage === "teaching" ? (
                        <span className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
                      ) : stage === "quizzing" || stage === "done" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-slate-800 border border-slate-700" />
                      )}
                      <span className={stage === "teaching" ? "text-teal-400 font-semibold" : "text-slate-400"}>
                        Skill 2: 核心觀念說明與思路指引
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">Gemini 1.5 Flash (Latest)</span>
                  </div>

                  {/* Skill 3 State */}
                  <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-950/40 border border-slate-900">
                    <span className="flex items-center gap-2">
                      {stage === "quizzing" ? (
                        <span className="w-4 h-4 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
                      ) : stage === "done" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-slate-800 border border-slate-700" />
                      )}
                      <span className={stage === "quizzing" ? "text-teal-400 font-semibold" : "text-slate-400"}>
                        Skill 3: 量身打造相似練習題
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">Gemini 1.5 Flash (Latest)</span>
                  </div>
                </div>

                {stage === "error" && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <div>
                      <p className="font-semibold">處理失敗</p>
                      <p className="mt-1 font-mono text-[10px] opacity-90">{error}</p>
                    </div>
                  </div>
                )}

                {statusMessage && stage !== "error" && stage !== "done" && (
                  <div className="text-[11px] text-teal-400 bg-teal-950/20 border border-teal-500/20 p-2.5 rounded-xl font-mono animate-pulse">
                    {statusMessage}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Side: Analysis Results and Tabs */}
          <div className="lg:col-span-7 space-y-6">
            
            {stage === "idle" && !result && (
              <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[460px] relative">
                <HelpCircle className="w-12 h-12 text-slate-600 mb-4" />
                <p className="text-slate-400 text-sm max-w-sm">
                  請在左側上傳一張含有題目的圖片（例如數學公式、演算法題目、程式代碼或問答題），並點擊啟動 AI 學習導師開始。
                </p>
              </div>
            )}

            {(stage === "classifying" || stage === "teaching" || stage === "quizzing") && !result && (
              <div className="bg-slate-900/20 border border-slate-800/60 rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[460px] space-y-4">
                <span className="relative flex h-10 w-10">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-10 w-10 bg-teal-500 items-center justify-center text-slate-950">
                    <Sparkles className="w-5 h-5 animate-pulse" />
                  </span>
                </span>
                <div>
                  <h4 className="text-white font-medium">AI Agent 正在分析中</h4>
                  <p className="text-xs text-teal-400 mt-2 font-mono animate-pulse">{statusMessage}</p>
                  <p className="text-[10px] text-slate-500 mt-1">此過程大約需要 5-10 秒，請稍候...</p>
                </div>
              </div>
            )}

            {stage === "error" && !result && (
              <div className="bg-slate-900/20 border border-rose-500/20 rounded-3xl p-12 text-center flex flex-col items-center justify-center min-h-[460px] space-y-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-rose-500/5 to-transparent pointer-events-none" />
                <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full">
                  <AlertCircle className="w-10 h-10" />
                </div>
                <div className="space-y-2 max-w-md">
                  <h3 className="text-lg font-bold text-white">智慧導師分析中斷</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    在呼叫 Gemini 服務時發生錯誤。可能原因包括：Gemini 免費額度限制、API Key 未設定、或官方伺服器負載過高。
                  </p>
                  <div className="bg-slate-950/80 border border-slate-900 p-3.5 rounded-xl font-mono text-[11px] text-rose-300 text-left overflow-x-auto max-h-[120px] select-text">
                    {error}
                  </div>
                </div>
                <button
                  onClick={startAnalysis}
                  className="bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-bold py-2.5 px-6 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-rose-500/20 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer animate-pulse"
                >
                  <RotateCcw className="w-4 h-4" />
                  重新執行 Agent 流程
                </button>
              </div>
            )}

            {result && (
              <div className="space-y-6">
                
                {/* Chapter Classification & Description Panel */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 backdrop-blur-sm space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                      分析結果：題目描述與章節
                    </h3>
                    <p className="text-sm font-medium text-slate-300 mt-2 line-clamp-3 bg-slate-950/40 p-3 border border-slate-900 rounded-xl font-sans">
                      {result.classification.questionDescription}
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">
                      判定可能章節 (Top 3)
                    </h4>
                    <div className="flex flex-wrap gap-2.5">
                      {result.classification.chapters.map((chapter, index) => (
                        <span
                          key={index}
                          className="text-xs bg-teal-500/10 border border-teal-500/30 text-teal-300 px-3 py-1.5 rounded-full font-medium flex items-center gap-1.5 hover:bg-teal-500/20 transition-all cursor-default"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          {chapter}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tab Container */}
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl overflow-hidden backdrop-blur-sm">
                  {/* Tabs Selector */}
                  <div className="flex border-b border-slate-800 bg-slate-900/60 p-2">
                    <button
                      onClick={() => setActiveTab("concepts")}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                        activeTab === "concepts"
                          ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/40"
                      }`}
                    >
                      <BookOpen className="w-4 h-4" />
                      1. 知識點教學
                    </button>
                    <button
                      onClick={() => setActiveTab("solving")}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                        activeTab === "solving"
                          ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/40"
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      2. 解題思路
                    </button>
                    <button
                      onClick={() => setActiveTab("quiz")}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                        activeTab === "quiz"
                          ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/40"
                      }`}
                    >
                      <HelpCircle className="w-4 h-4" />
                      3. 相似練習題
                    </button>
                  </div>

                  {/* Tab Body */}
                  <div className="p-6">
                    {/* Tab 1: Concepts */}
                    {activeTab === "concepts" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-2">
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <BookOpen className="w-5 h-5 text-teal-400" />
                            核心知識與觀念說明
                          </h3>
                        </div>
                        <div className="prose prose-invert prose-teal max-w-none text-slate-300 text-sm">
                          <MarkdownRenderer content={result.teaching.concepts} />
                        </div>
                      </div>
                    )}

                    {/* Tab 2: Solving Steps */}
                    {activeTab === "solving" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-2">
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <FileText className="w-5 h-5 text-teal-400" />
                            逐步解題與思路導引
                          </h3>
                        </div>
                        <div className="prose prose-invert prose-teal max-w-none text-slate-300 text-sm">
                          <MarkdownRenderer content={result.teaching.solvingSteps} />
                        </div>
                      </div>
                    )}

                    {/* Tab 3: Interactive Practice Quiz */}
                    {activeTab === "quiz" && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-2">
                          <h3 className="text-lg font-bold text-white flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-teal-400" />
                            課堂隨堂相似練習題
                          </h3>
                        </div>

                        {/* Question Text */}
                        <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-800/80 text-sm text-slate-300">
                          <MarkdownRenderer content={result.quiz.question} />
                        </div>

                        {/* Interactive Options */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {result.quiz.options.map((option, idx) => {
                            // Extract option character (e.g. "A" from "A. 15")
                            const optChar = option.trim().charAt(0).toUpperCase();
                            const isSelected = selectedAnswer === optChar;
                            const isCorrectOpt = optChar === result.quiz.correctAnswer.toUpperCase();
                            
                            let optionStyles = "border-slate-800 hover:border-slate-700 hover:bg-slate-900/40 text-slate-300";
                            if (selectedAnswer) {
                              if (isCorrectOpt) {
                                // Correct option is always highlighted green if answered
                                optionStyles = "border-emerald-500 bg-emerald-950/30 text-emerald-300";
                              } else if (isSelected) {
                                // If selected but wrong, highlight red
                                optionStyles = "border-rose-500 bg-rose-950/30 text-rose-300";
                              } else {
                                // Other unselected options fade out
                                optionStyles = "border-slate-900 opacity-60 text-slate-500 cursor-not-allowed";
                              }
                            }

                            return (
                              <button
                                key={idx}
                                disabled={selectedAnswer !== null}
                                onClick={() => {
                                  setSelectedAnswer(optChar);
                                  setShowExplanation(true);
                                }}
                                className={`p-4 border rounded-2xl text-left text-sm transition-all duration-300 flex items-center justify-between group cursor-pointer ${optionStyles}`}
                              >
                                <span>{option}</span>
                                {selectedAnswer && isCorrectOpt && (
                                  <span className="w-5 h-5 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ml-2">
                                    ✓
                                  </span>
                                )}
                                {selectedAnswer && isSelected && !isCorrectOpt && (
                                  <span className="w-5 h-5 bg-rose-500/20 text-rose-400 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ml-2">
                                    ✗
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Feedback & Explanation Block */}
                        {showExplanation && (
                          <div className={`p-6 border rounded-2xl space-y-4 animate-fade-in ${
                            selectedAnswer === result.quiz.correctAnswer.toUpperCase()
                              ? "bg-emerald-950/10 border-emerald-500/30"
                              : "bg-rose-950/10 border-rose-500/30"
                          }`}>
                            <div className="flex items-center gap-3">
                              {selectedAnswer === result.quiz.correctAnswer.toUpperCase() ? (
                                <div className="bg-emerald-500 text-slate-950 p-1 rounded-full">
                                  <CheckCircle2 className="w-5 h-5" />
                                </div>
                              ) : (
                                <div className="bg-rose-500 text-white p-1 rounded-full">
                                  <AlertCircle className="w-5 h-5" />
                                </div>
                              )}
                              <div>
                                <h4 className="font-bold text-sm text-white">
                                  {selectedAnswer === result.quiz.correctAnswer.toUpperCase()
                                    ? "回答正確！"
                                    : `回答錯誤，正確答案為 (${result.quiz.correctAnswer})`}
                                </h4>
                                <p className="text-xs text-slate-400 mt-0.5">請參考下方詳細解題邏輯</p>
                              </div>
                            </div>

                            <div className="border-t border-slate-800/80 pt-4 text-xs text-slate-300 leading-relaxed">
                              <MarkdownRenderer content={result.quiz.explanation} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
