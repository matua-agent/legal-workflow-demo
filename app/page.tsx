"use client";

import { useState, useCallback } from "react";

type MatterData = {
  matterType: string;
  client: string;
  opposingParty: string;
  summary: string;
  keyFacts: string[];
  legalIssues: string[];
  urgency: string;
  stage: string;
  nextSteps: string[];
};

type PipelineState = {
  stage: "idle" | "parsing" | "parsed" | "analyzing" | "analyzed" | "generating" | "done";
  matter: MatterData | null;
  analysis: string;
  clientUpdate: string;
  billingNarrative: string;
  riskAssessment: string;
  error: string | null;
};

const URGENCY_COLORS = {
  high: "text-rose-400 bg-rose-500/10 border-rose-500/30",
  medium: "text-amber-400 bg-amber-500/10 border-amber-500/30",
  low: "text-green-400 bg-green-500/10 border-green-500/30",
};

const SAMPLE_MATTERS = [
  {
    label: "Contract Dispute",
    text: `Client TechCorp Inc. entered into a $2.4M software development contract with DevPartners LLC in January 2026. DevPartners delivered Phase 1 three months late, and Phase 2 appears to have significant functional deficiencies. TechCorp has withheld the final $400K milestone payment. DevPartners is threatening to sue for breach of contract. TechCorp wants to counterclaim for delay damages and cost of remediation. The contract has a mandatory arbitration clause and a limitation of liability cap of 150% of contract value.`
  },
  {
    label: "Employment",
    text: `Sarah Martinez, a senior engineer at Innovate Corp, was terminated after 7 years of employment. She believes the termination was retaliatory — she had filed an internal complaint about gender pay disparity three weeks before her dismissal. The company claims performance issues, but her last three performance reviews were all "exceeds expectations." Sarah wants to pursue a wrongful termination and retaliation claim. She has emails showing her complaint and the subsequent termination notice.`
  },
  {
    label: "IP Dispute",
    text: `Startup founder James Chen discovered that his former employer, MegaSoft Inc., has filed patents covering technology that James developed on his own time prior to his employment, using his own equipment. The employment agreement had an IP assignment clause but included an exception for inventions made "entirely on employee's own time without using company resources." James has git commit timestamps and personal purchase receipts to support his claim. He wants to challenge the patents and seek ownership.`
  }
];

function StageIndicator({ stage, current }: { stage: string; current: string }) {
  const stages = ["parsing", "parsed", "analyzing", "analyzed", "generating", "done"];
  const stageMap: Record<string, number> = {
    idle: -1, parsing: 0, parsed: 1, analyzing: 2, analyzed: 3, generating: 4, done: 5
  };
  const stageOrder = ["parse", "analyze", "generate"];
  const stageIndex = stageOrder.indexOf(stage);
  const currentOrder = ["idle", "parsing", "parsed", "analyzing", "analyzed", "generating", "done"];
  const currentIdx = currentOrder.indexOf(current);
  
  const idx = stageMap[current];
  const thresholds = [1, 3, 5]; // parsed, analyzed, done = complete for each stage
  const activeThresholds = [0, 2, 4]; // parsing, analyzing, generating = active
  
  const isComplete = idx >= thresholds[stageIndex];
  const isActive = idx === activeThresholds[stageIndex];
  const isPending = idx < activeThresholds[stageIndex];

  const labels = ["Parse Matter", "Analyze Strategy", "Generate Outputs"];
  const icons = ["⚖", "🔍", "📄"];

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
      isComplete ? "border-violet-500/50 bg-violet-500/10 text-violet-300" :
      isActive ? "border-violet-400 bg-violet-400/15 text-violet-200 shadow-sm shadow-violet-500/20" :
      "border-zinc-800 bg-zinc-900/50 text-zinc-600"
    }`}>
      <span className={isActive ? "pulse-dot" : ""}>{icons[stageIndex]}</span>
      <span>{labels[stageIndex]}</span>
      {isComplete && <span className="text-violet-400 ml-1">✓</span>}
      {isActive && (
        <span className="flex gap-0.5 ml-1">
          {[0,1,2].map(i => (
            <span key={i} className="w-1 h-1 bg-violet-400 rounded-full pulse-dot" style={{animationDelay: `${i * 0.2}s`}} />
          ))}
        </span>
      )}
    </div>
  );
}

function MatterCard({ matter }: { matter: MatterData }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 fade-in">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-zinc-100 font-semibold text-base">{matter.matterType}</h3>
          <p className="text-zinc-400 text-sm mt-0.5">
            {matter.client} {matter.opposingParty !== "Unknown" ? `vs. ${matter.opposingParty}` : ""}
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <span className={`text-xs px-2 py-1 rounded-full border font-medium capitalize ${
            URGENCY_COLORS[matter.urgency as keyof typeof URGENCY_COLORS] ?? URGENCY_COLORS.low
          }`}>
            {matter.urgency} urgency
          </span>
        </div>
      </div>
      
      <p className="text-zinc-300 text-sm leading-relaxed mb-4">{matter.summary}</p>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">Key Facts</p>
          <ul className="space-y-1">
            {matter.keyFacts.map((fact, i) => (
              <li key={i} className="text-zinc-300 text-xs flex items-start gap-1.5">
                <span className="text-violet-400 mt-0.5 shrink-0">·</span>
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">Legal Issues</p>
          <ul className="space-y-1">
            {matter.legalIssues.map((issue, i) => (
              <li key={i} className="text-zinc-300 text-xs flex items-start gap-1.5">
                <span className="text-blue-400 mt-0.5 shrink-0">·</span>
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t border-zinc-800">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Stage</p>
            <p className="text-zinc-200 text-sm font-medium">{matter.stage}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Next Steps</p>
            <ul className="space-y-0.5">
              {matter.nextSteps.map((step, i) => (
                <li key={i} className="text-zinc-300 text-xs text-right">{step}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function StreamingText({ text, label, icon }: { text: string; label: string; icon: string }) {
  if (!text) return null;
  
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 fade-in">
      <h3 className="text-xs text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
        <span>{icon}</span>
        {label}
      </h3>
      <div className="prose-legal text-sm leading-relaxed whitespace-pre-wrap text-zinc-300">
        {text}
        {text && !text.endsWith('\n') && <span className="text-violet-400 animate-pulse">▍</span>}
      </div>
    </div>
  );
}

function OutputCard({ 
  text, 
  label, 
  icon, 
  accentClass 
}: { 
  text: string; 
  label: string; 
  icon: string; 
  accentClass: string 
}) {
  if (!text) return null;
  
  return (
    <div className={`bg-zinc-900 border rounded-2xl p-5 fade-in flex-1 ${accentClass}`}>
      <h3 className="text-xs uppercase tracking-wider mb-3 flex items-center gap-2 font-medium text-zinc-400">
        <span>{icon}</span>
        {label}
      </h3>
      <div className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
        {text}
        {text && !text.endsWith('.') && !text.endsWith('\n') && 
          <span className="text-violet-400 animate-pulse">▍</span>}
      </div>
    </div>
  );
}

export default function Home() {
  const [matterDescription, setMatterDescription] = useState("");
  const [pipeline, setPipeline] = useState<PipelineState>({
    stage: "idle",
    matter: null,
    analysis: "",
    clientUpdate: "",
    billingNarrative: "",
    riskAssessment: "",
    error: null,
  });

  const streamOutput = useCallback(async (
    outputType: "clientUpdate" | "billingNarrative" | "riskAssessment",
    matter: MatterData,
    analysis: string
  ) => {
    const response = await fetch('/api/workflow/outputs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matter, analysis, outputType }),
    });

    if (!response.ok) return;

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    if (!reader) return;

    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === 'delta') {
              setPipeline(prev => ({
                ...prev,
                [outputType]: prev[outputType] + event.content
              }));
            }
          } catch {
            // skip
          }
        }
      }
    }
  }, []);

  const runPipeline = useCallback(async () => {
    if (!matterDescription.trim() || pipeline.stage !== 'idle') return;

    setPipeline({
      stage: "parsing",
      matter: null,
      analysis: "",
      clientUpdate: "",
      billingNarrative: "",
      riskAssessment: "",
      error: null,
    });

    try {
      // Stage 1: Parse matter
      const parseRes = await fetch('/api/workflow/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matterDescription }),
      });

      if (!parseRes.ok) throw new Error('Failed to parse matter');
      const { matter } = await parseRes.json();
      
      setPipeline(prev => ({ ...prev, stage: "parsed", matter }));

      // Stage 2: Analyze (streaming)
      setPipeline(prev => ({ ...prev, stage: "analyzing" }));
      
      const analyzeRes = await fetch('/api/workflow/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matter, matterDescription }),
      });

      if (!analyzeRes.ok) throw new Error('Failed to analyze matter');

      const analyzeReader = analyzeRes.body?.getReader();
      const analyzeDecoder = new TextDecoder();
      let analysisText = '';
      let analyzeBuffer = '';

      if (analyzeReader) {
        while (true) {
          const { done, value } = await analyzeReader.read();
          if (done) break;

          analyzeBuffer += analyzeDecoder.decode(value, { stream: true });
          const lines = analyzeBuffer.split('\n');
          analyzeBuffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const event = JSON.parse(line.slice(6));
                if (event.type === 'delta') {
                  analysisText += event.content;
                  setPipeline(prev => ({ ...prev, analysis: prev.analysis + event.content }));
                }
              } catch {
                // skip
              }
            }
          }
        }
      }

      setPipeline(prev => ({ ...prev, stage: "analyzed" }));

      // Stage 3: Generate all outputs in parallel
      setPipeline(prev => ({ ...prev, stage: "generating" }));
      
      await Promise.all([
        streamOutput("clientUpdate", matter, analysisText),
        streamOutput("billingNarrative", matter, analysisText),
        streamOutput("riskAssessment", matter, analysisText),
      ]);

      setPipeline(prev => ({ ...prev, stage: "done" }));

    } catch (err) {
      setPipeline(prev => ({
        ...prev,
        stage: "idle",
        error: err instanceof Error ? err.message : 'An error occurred',
      }));
    }
  }, [matterDescription, pipeline.stage, streamOutput]);

  const reset = () => {
    setPipeline({
      stage: "idle",
      matter: null,
      analysis: "",
      clientUpdate: "",
      billingNarrative: "",
      riskAssessment: "",
      error: null,
    });
    setMatterDescription("");
  };

  const isRunning = ["parsing", "analyzing", "generating"].includes(pipeline.stage);
  const isDone = pipeline.stage === "done";

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="border-b border-zinc-800/60 px-6 py-4 sticky top-0 bg-zinc-950/90 backdrop-blur-sm z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-base font-semibold text-zinc-100">
              Legal Matter{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">
                AI Workflow
              </span>
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">3-stage autonomous pipeline · Parse → Analyze → Generate</p>
          </div>
          <div className="flex items-center gap-4">
            {(isRunning || isDone) && (
              <div className="flex gap-2">
                <StageIndicator stage="parse" current={pipeline.stage} />
                <StageIndicator stage="analyze" current={pipeline.stage} />
                <StageIndicator stage="generate" current={pipeline.stage} />
              </div>
            )}
            <a
              href="https://dudleyrode.com"
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors hidden sm:block"
              target="_blank"
              rel="noopener noreferrer"
            >
              dudleyrode.com →
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        {/* Intro — hide once running */}
        {pipeline.stage === "idle" && (
          <div className="space-y-2 fade-in">
            <h2 className="text-3xl font-bold text-zinc-100 leading-tight">
              Matter in.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">
                Intelligence out.
              </span>
            </h2>
            <p className="text-zinc-400 leading-relaxed max-w-2xl">
              Paste a legal matter description and watch the AI pipeline work: it parses the matter into structured data,
              analyzes strategic angles, then simultaneously generates a client update, billing narrative, and risk assessment.
            </p>
            <p className="text-zinc-600 text-sm">
              Demonstrating the same AI workflow pattern Clio uses: unstructured input → structured extraction → multiple derived outputs.
            </p>
          </div>
        )}

        {/* Sample matters */}
        {pipeline.stage === "idle" && (
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-3">Quick start</p>
            <div className="flex gap-2 flex-wrap">
              {SAMPLE_MATTERS.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => setMatterDescription(sample.text)}
                  className="text-xs px-3 py-1.5 rounded-full border border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200 transition-colors"
                >
                  {sample.label} example
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        {pipeline.stage === "idle" && (
          <div className="space-y-4 fade-in">
            <div>
              <label className="block text-sm text-zinc-400 mb-2">
                Matter description <span className="text-zinc-600">*</span>
              </label>
              <textarea
                value={matterDescription}
                onChange={(e) => setMatterDescription(e.target.value)}
                placeholder="Describe the legal matter in plain language. Include: parties involved, key facts, the dispute or issue, relevant documents, and current status..."
                rows={10}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors text-sm leading-relaxed resize-none"
              />
              <p className="text-xs text-zinc-600 mt-1.5">More detail = better analysis. Minimum ~100 words for best results.</p>
            </div>

            {pipeline.error && (
              <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm">
                {pipeline.error}
              </div>
            )}

            <button
              onClick={runPipeline}
              disabled={matterDescription.trim().length < 50}
              className="w-full py-3.5 rounded-xl font-medium text-sm transition-all bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Run AI Workflow →
            </button>
          </div>
        )}

        {/* Pipeline running/results */}
        {pipeline.stage !== "idle" && (
          <div className="space-y-6">
            {/* Stage 1: Matter Data */}
            {pipeline.matter && (
              <div className="fade-in">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-violet-400 font-mono uppercase tracking-wider">Stage 1</span>
                  <span className="text-xs text-zinc-600">·</span>
                  <span className="text-xs text-zinc-500">Matter parsed into structured data</span>
                </div>
                <MatterCard matter={pipeline.matter} />
              </div>
            )}

            {/* Stage 1 loading */}
            {pipeline.stage === "parsing" && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {[0,1,2].map(i => (
                      <span key={i} className="w-1.5 h-1.5 bg-violet-400 rounded-full pulse-dot" style={{animationDelay: `${i * 0.15}s`}} />
                    ))}
                  </div>
                  <span className="text-zinc-400 text-sm">Parsing matter into structured fields...</span>
                </div>
              </div>
            )}

            {/* Stage 2: Analysis */}
            {(pipeline.analysis || pipeline.stage === "analyzing") && (
              <div className="fade-in">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-blue-400 font-mono uppercase tracking-wider">Stage 2</span>
                  <span className="text-xs text-zinc-600">·</span>
                  <span className="text-xs text-zinc-500">Strategic investigation angles</span>
                </div>
                {pipeline.analysis ? (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                    <div className="prose-legal text-sm leading-relaxed whitespace-pre-wrap text-zinc-300">
                      {pipeline.analysis}
                      {pipeline.stage === "analyzing" && <span className="text-blue-400 animate-pulse">▍</span>}
                    </div>
                  </div>
                ) : (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {[0,1,2].map(i => (
                          <span key={i} className="w-1.5 h-1.5 bg-blue-400 rounded-full pulse-dot" style={{animationDelay: `${i * 0.15}s`}} />
                        ))}
                      </div>
                      <span className="text-zinc-400 text-sm">Analyzing strategic angles...</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Stage 3: Outputs */}
            {(pipeline.clientUpdate || pipeline.billingNarrative || pipeline.riskAssessment || pipeline.stage === "generating") && (
              <div className="fade-in">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-green-400 font-mono uppercase tracking-wider">Stage 3</span>
                  <span className="text-xs text-zinc-600">·</span>
                  <span className="text-xs text-zinc-500">AI-generated outputs (parallel streams)</span>
                </div>

                {pipeline.stage === "generating" && !pipeline.clientUpdate && !pipeline.billingNarrative && !pipeline.riskAssessment && (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {[0,1,2].map(i => (
                          <span key={i} className="w-1.5 h-1.5 bg-green-400 rounded-full pulse-dot" style={{animationDelay: `${i * 0.15}s`}} />
                        ))}
                      </div>
                      <span className="text-zinc-400 text-sm">Generating outputs in parallel...</span>
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-4 mt-1">
                  {/* Client Update */}
                  {pipeline.clientUpdate && (
                    <div className="bg-zinc-900 border border-blue-500/20 rounded-2xl p-5 fade-in">
                      <h3 className="text-xs text-blue-400 uppercase tracking-wider mb-3 flex items-center gap-2 font-medium">
                        <span>📧</span> Client Status Update
                      </h3>
                      <div className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {pipeline.clientUpdate}
                        {pipeline.stage === "generating" && !pipeline.clientUpdate.endsWith('.') && 
                          <span className="text-blue-400 animate-pulse">▍</span>}
                      </div>
                    </div>
                  )}

                  {/* Billing Narrative */}
                  {pipeline.billingNarrative && (
                    <div className="bg-zinc-900 border border-green-500/20 rounded-2xl p-5 fade-in">
                      <h3 className="text-xs text-green-400 uppercase tracking-wider mb-3 flex items-center gap-2 font-medium">
                        <span>🧾</span> Billing Narrative
                      </h3>
                      <div className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
                        {pipeline.billingNarrative}
                        {pipeline.stage === "generating" && !pipeline.billingNarrative.endsWith('.') && 
                          <span className="text-green-400 animate-pulse">▍</span>}
                      </div>
                    </div>
                  )}
                </div>

                {/* Risk Assessment - full width */}
                {pipeline.riskAssessment && (
                  <div className="bg-zinc-900 border border-rose-500/20 rounded-2xl p-5 fade-in mt-4">
                    <h3 className="text-xs text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-2 font-medium">
                      <span>⚠️</span> Risk Assessment <span className="text-zinc-600 font-normal normal-case tracking-normal">(internal)</span>
                    </h3>
                    <div className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
                      {pipeline.riskAssessment}
                      {pipeline.stage === "generating" && !pipeline.riskAssessment.endsWith('.') && 
                        <span className="text-rose-400 animate-pulse">▍</span>}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Done state */}
            {isDone && (
              <div className="flex items-center justify-between pt-2 fade-in">
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <span className="text-green-400">✓</span>
                  Pipeline complete — 3 stages, 5 AI outputs
                </div>
                <button
                  onClick={reset}
                  className="text-sm px-4 py-2 rounded-lg border border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-zinc-100 transition-colors"
                >
                  ← New matter
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/60 px-6 py-5 mt-20">
        <div className="max-w-4xl mx-auto flex items-center justify-between text-xs text-zinc-600">
          <span>Built by Harrison Dudley-Rode · Demonstrates matter-aware AI workflow patterns</span>
          <span className="text-zinc-700">3-stage pipeline · Parallel output generation · Structured extraction</span>
        </div>
      </footer>
    </div>
  );
}
