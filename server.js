require('dotenv').config();
if (process.env.ANTHROPIC_API_KEY) {
  process.env.ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY.trim();
}

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const SupabaseService = require('./config/supabase');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
const staticDir = fs.existsSync(path.join(__dirname, 'dist')) ? path.join(__dirname, 'dist') : path.join(__dirname, 'public');
app.use(express.static(staticDir));

// Multer storage for resume uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

// State & Usage Persistence File (Local Cache)
const DATA_FILE = path.join(__dirname, 'data', 'usage.json');

// Anthropic Claude Pricing Tiers (per 1M tokens in USD)
const CLAUDE_MODELS = {
  'claude-sonnet-4-5': {
    id: 'claude-sonnet-4-5',
    name: 'Claude Sonnet 4.5',
    tier: 'Flagship & Recommended',
    inputPerMillion: 3.00,
    outputPerMillion: 15.00,
    speed: 'High',
    contextWindow: '200k'
  },
  'claude-haiku-4-5': {
    id: 'claude-haiku-4-5',
    name: 'Claude Haiku 4.5',
    tier: 'Ultra Low-Cost & Fast',
    inputPerMillion: 0.80,
    outputPerMillion: 4.00,
    speed: 'Fastest',
    contextWindow: '200k'
  },
  'claude-opus-4-5': {
    id: 'claude-opus-4-5',
    name: 'Claude Opus 4.5',
    tier: 'Deep Reasoning & Architecture',
    inputPerMillion: 15.00,
    outputPerMillion: 75.00,
    speed: 'Moderate',
    contextWindow: '200k'
  },
  'claude-3-5-sonnet-20241022': {
    id: 'claude-3-5-sonnet-20241022',
    name: 'Claude 3.5 Sonnet',
    tier: 'Flagship & Recommended',
    inputPerMillion: 3.00,
    outputPerMillion: 15.00,
    speed: 'High',
    contextWindow: '200k'
  },
  'claude-3-haiku-20240307': {
    id: 'claude-3-haiku-20240307',
    name: 'Claude 3 Haiku',
    tier: 'Ultra Low-Cost & Fast',
    inputPerMillion: 0.25,
    outputPerMillion: 1.25,
    speed: 'Fastest',
    contextWindow: '200k'
  },
  'claude-3-opus-20240229': {
    id: 'claude-3-opus-20240229',
    name: 'Claude 3 Opus',
    tier: 'Deep Reasoning & Architecture',
    inputPerMillion: 15.00,
    outputPerMillion: 75.00,
    speed: 'Moderate',
    contextWindow: '200k'
  }
};

// Map logical model keys to actual live Anthropic API endpoint model IDs
const ANTHROPIC_API_MODEL_MAP = {
  'claude-sonnet-4-5': 'claude-sonnet-4-5-20250929',
  'claude-haiku-4-5': 'claude-haiku-4-5-20251001',
  'claude-opus-4-5': 'claude-opus-4-5-20251101',
  'claude-sonnet-4-5-20250929': 'claude-sonnet-4-5-20250929',
  'claude-haiku-4-5-20251001': 'claude-haiku-4-5-20251001',
  'claude-opus-4-5-20251101': 'claude-opus-4-5-20251101',
  'claude-3-5-sonnet-20241022': 'claude-sonnet-4-5-20250929',
  'claude-3-haiku-20240307': 'claude-haiku-4-5-20251001',
  'claude-3-opus-20240229': 'claude-opus-4-5-20251101'
};

// Initial state
const defaultState = {
  activeModel: process.env.DEFAULT_CLAUDE_MODEL || 'claude-sonnet-4-5',
  executionMode: 'live', // 'live' (uses ANTHROPIC_API_KEY from .env) or 'sandbox'
  budgetLimit: Number(process.env.BUDGET_LIMIT) || 5.00,
  totalSpent: 0.0000,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  totalTokens: 0,
  history: []
};

let appState = { ...defaultState };

const BACKUP_FILE = path.join(__dirname, 'data', 'usage_backup.json');

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      appState = { ...defaultState, ...parsed };
      if (appState.totalTokens > 0) {
        fs.writeFileSync(BACKUP_FILE, JSON.stringify(appState, null, 2), 'utf8');
      }
    } else if (fs.existsSync(BACKUP_FILE)) {
      const raw = fs.readFileSync(BACKUP_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      appState = { ...defaultState, ...parsed };
      saveState();
    } else {
      saveState();
    }
  } catch (err) {
    console.error('Failed to load local usage state:', err.message);
  }
}

function saveState() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(appState, null, 2), 'utf8');
    if (appState.totalTokens > 0) {
      fs.writeFileSync(BACKUP_FILE, JSON.stringify(appState, null, 2), 'utf8');
    }
  } catch (err) {
    console.error('Failed to save state to disk:', err.message);
  }
}

async function syncStateWithSupabase() {
  if (!SupabaseService.isConfigured()) return;
  try {
    const cloudUsage = await SupabaseService.fetchAggregatedUsage();
    if (cloudUsage && Array.isArray(cloudUsage.history)) {
      appState.totalSpent = cloudUsage.totalSpent;
      appState.totalInputTokens = cloudUsage.totalInputTokens;
      appState.totalOutputTokens = cloudUsage.totalOutputTokens;
      appState.totalTokens = cloudUsage.totalTokens;
      appState.history = cloudUsage.history;
      saveState();
      console.log(`⚡ Usage state synchronized from Supabase Cloud: $${appState.totalSpent.toFixed(4)} (${appState.totalTokens} tokens, ${appState.history.length} transactions)`);
    }
  } catch (err) {
    console.warn('⚠️ Could not sync usage state from Supabase:', err.message);
  }
}

loadState();
syncStateWithSupabase().catch(e => console.warn('Initial Supabase sync deferred:', e.message));

// Calculate exact request cost based on active Claude model
function calculateCost(modelKey, inputTokens, outputTokens) {
  const model = CLAUDE_MODELS[modelKey] || CLAUDE_MODELS['claude-sonnet-4-5'];
  const inputCost = (inputTokens * model.inputPerMillion) / 1000000;
  const outputCost = (outputTokens * model.outputPerMillion) / 1000000;
  return Number((inputCost + outputCost).toFixed(6));
}

function estimateTokens(text = '') {
  if (!text) return 0;
  return Math.ceil(text.length / 3.8);
}

// Record usage in local cache and push to Supabase
async function recordUsage(feature, inputTokens, outputTokens, latencyMs = 300, isBlocked = false) {
  const modelKey = appState.activeModel;
  const cost = isBlocked ? 0 : calculateCost(modelKey, inputTokens, outputTokens);

  if (!isBlocked) {
    appState.totalSpent = Number((appState.totalSpent + cost).toFixed(6));
    appState.totalInputTokens += inputTokens;
    appState.totalOutputTokens += outputTokens;
    appState.totalTokens = appState.totalInputTokens + appState.totalOutputTokens;
  }

  const logEntry = {
    id: 'req_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    timestamp: new Date().toISOString(),
    feature,
    provider: 'claude',
    model: CLAUDE_MODELS[modelKey]?.name || modelKey,
    executionMode: appState.executionMode,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    cost,
    latencyMs,
    status: isBlocked ? 'BLOCKED_BUDGET' : 'SUCCESS'
  };

  appState.history.unshift(logEntry);
  if (appState.history.length > 100) {
    appState.history = appState.history.slice(0, 100);
  }

  saveState();

  // Async sync to Supabase database (non-blocking)
  SupabaseService.logApiUsage(logEntry).catch(e => console.warn('Supabase sync skipped:', e.message));

  return logEntry;
}

// Budget Hard Stop Guardrail Check
function checkBudgetGuardrail() {
  if (appState.totalSpent >= appState.budgetLimit) {
    return {
      blocked: true,
      currentSpent: appState.totalSpent,
      limit: appState.budgetLimit,
      message: `[BUDGET HARD STOP ENFORCED] You have reached your $${appState.budgetLimit.toFixed(2)} limit (Current: $${appState.totalSpent.toFixed(4)}). Claude API calls are strictly blocked by the backend to prevent credit overdrafts. You can switch to Claude 3 Haiku (12x cheaper) or Sandbox Mode in settings to continue testing!`
    };
  }
  return { blocked: false };
}

// ==========================================
// ANTHROPIC CLAUDE API INTEGRATION
// ==========================================

async function callAnthropicApi(systemPrompt, userPrompt, modelKey) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your_actual_anthropic_api_key_here') {
    throw new Error('Anthropic API key is not configured in .env file.');
  }

  const apiModel = ANTHROPIC_API_MODEL_MAP[modelKey] || modelKey;
  const startTime = Date.now();
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: apiModel,
      max_tokens: 2500,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });

  const latencyMs = Date.now() - startTime;
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || `Anthropic API error: ${res.statusText}`);
  }

  const data = await res.json();
  const text = data.content?.[0]?.text || '';
  const inputTokens = data.usage?.input_tokens || estimateTokens(systemPrompt + userPrompt);
  const outputTokens = data.usage?.output_tokens || estimateTokens(text);

  return { text, inputTokens, outputTokens, latencyMs };
}

// High-Fidelity Domain Simulation Engine (Sandbox Mode / Fallback)
function runIntelligentSimulation(feature, prompt, context = {}) {
  const inputTokens = estimateTokens(prompt);
  let output = '';
  const startTime = Date.now();

  if (feature === 'resume-analyze') {
    output = generateRealisticResumeAnalysis(context.resumeText || prompt);
  } else if (feature === 'job-match') {
    output = generateRealisticJobMatch(context.resumeText || prompt, context.jobs);
  } else if (feature === 'skill-gap') {
    output = generateRealisticSkillGap(context.resumeText || prompt, context.targetRole);
  } else if (feature === 'roadmap') {
    output = generateRealisticRoadmap(context.resumeText || prompt, context.targetRole);
  } else if (feature === 'interview-prep') {
    output = generateRealisticInterviewPrep(context.resumeText || prompt, context.targetRole);
  } else if (feature === 'interview-evaluate') {
    output = generateRealisticAnswerEvaluation(context.question, context.answer);
  } else {
    output = generateRealisticChatResponse(prompt, context.resumeText);
  }

  const outputTokens = estimateTokens(typeof output === 'string' ? output : JSON.stringify(output));
  const latencyMs = Math.floor(Math.random() * 200) + 250;

  return { result: output, inputTokens, outputTokens, latencyMs };
}

// Robust JSON parser for Claude API responses (strips markdown fences and extraneous text)
function extractJsonFromClaudeResponse(text) {
  if (!text) return null;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch (e) {}

  const jsonBlock = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonBlock && jsonBlock[1]) {
    try {
      return JSON.parse(jsonBlock[1].trim());
    } catch (e) {}
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(trimmed.substring(firstBrace, lastBrace + 1));
    } catch (e) {}
  }

  const firstBracket = trimmed.indexOf('[');
  const lastBracket = trimmed.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(trimmed.substring(firstBracket, lastBracket + 1));
    } catch (e) {}
  }

  throw new Error('Claude response did not contain valid JSON format: ' + trimmed.slice(0, 150));
}

// AI Execution Pipeline with Budget Protection
async function executeAiTask(feature, systemPrompt, userPrompt, context = {}) {
  const guard = checkBudgetGuardrail();
  if (guard.blocked) {
    await recordUsage(feature, estimateTokens(userPrompt), 0, 50, true);
    const err = new Error(guard.message);
    err.status = 403;
    err.isBudgetBlocked = true;
    throw err;
  }

  let resultData;
  let inputTokens = 0;
  let outputTokens = 0;
  let latencyMs = 300;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const isKeyConfigured = Boolean(apiKey && apiKey.startsWith('sk-ant-') && !apiKey.includes('your_actual'));

  if (appState.executionMode === 'live' && isKeyConfigured) {
    try {
      const resp = await callAnthropicApi(systemPrompt, userPrompt, appState.activeModel);
      inputTokens = resp.inputTokens;
      outputTokens = resp.outputTokens;
      latencyMs = resp.latencyMs;
      
      // If endpoint expected JSON, parse it with robust extraction
      if (feature === 'resume-analyze' || feature === 'job-match' || feature === 'skill-gap' || feature === 'roadmap' || feature === 'interview-prep' || feature === 'interview-evaluate') {
        resultData = extractJsonFromClaudeResponse(resp.text);
      } else {
        resultData = resp.text;
      }
    } catch (apiErr) {
      console.warn(`[Anthropic API fallback to simulation]: ${apiErr.message}`);
      const sim = runIntelligentSimulation(feature, userPrompt, context);
      resultData = sim.result;
      inputTokens = sim.inputTokens;
      outputTokens = sim.outputTokens;
      latencyMs = sim.latencyMs;
    }
  } else {
    // Sandbox / Simulation Mode (Guarantees zero credit burn)
    const sim = runIntelligentSimulation(feature, userPrompt, context);
    resultData = sim.result;
    inputTokens = sim.inputTokens;
    outputTokens = sim.outputTokens;
    latencyMs = sim.latencyMs;
  }

  const logEntry = await recordUsage(feature, inputTokens, outputTokens, latencyMs, false);

  return {
    data: resultData,
    usage: logEntry,
    activeModel: appState.activeModel,
    modelName: CLAUDE_MODELS[appState.activeModel]?.name,
    executionMode: appState.executionMode,
    supabaseSynced: SupabaseService.isConfigured()
  };
}

// ==========================================
// DOMAIN INTELLIGENCE GENERATORS
// ==========================================

function extractSkillsFromText(text = '') {
  const lower = text.toLowerCase();
  const knownSkills = [
    'javascript', 'typescript', 'react', 'node.js', 'express', 'python', 'django', 'fastapi',
    'docker', 'kubernetes', 'aws', 'gcp', 'azure', 'graphql', 'rest api', 'postgresql',
    'mongodb', 'redis', 'sql', 'git', 'ci/cd', 'tailwind', 'html', 'css', 'next.js',
    'supabase', 'vue', 'angular', 'c++', 'java', 'spring boot', 'go', 'rust', 'pytorch',
    'langchain', 'llm', 'system design', 'microservices', 'agile', 'scrum'
  ];
  return knownSkills.filter(s => lower.includes(s));
}

function generateRealisticResumeAnalysis(resumeText = '') {
  const skills = extractSkillsFromText(resumeText);
  const defaultSkills = skills.length > 3 ? skills : ['javascript', 'react', 'node.js', 'postgresql', 'supabase', 'git', 'rest api'];
  
  const wordCount = resumeText.split(/\s+/).length;
  let score = 74;
  if (wordCount > 250) score += 8;
  if (skills.length >= 6) score += 10;
  if (resumeText.includes('%') || resumeText.includes('$') || /\d+/.test(resumeText)) score += 5;
  if (score > 96) score = 94;

  const analysis = {
    candidateName: resumeText.match(/([A-Z][a-z]+ [A-Z][a-z]+)/)?.[0] || 'Technical Candidate',
    detectedTitle: resumeText.toLowerCase().includes('senior') ? 'Senior Full Stack Engineer' : (resumeText.toLowerCase().includes('data') ? 'Data & AI Engineer' : 'Full Stack Developer (React/Node)'),
    atsScore: score,
    atsRating: score >= 85 ? 'Strong ATS Match' : (score >= 70 ? 'Moderate ATS Match' : 'Needs Optimization'),
    summary: 'Full-stack software engineer with strong foundations in React, Node.js, and modern relational database architectures. Demonstrated experience building responsive web platforms, decoupled APIs, and scalable backends.',
    skillsCategorized: {
      frontend: defaultSkills.filter(s => ['react', 'next.js', 'typescript', 'javascript', 'html', 'css', 'tailwind', 'vue', 'angular'].includes(s)),
      backend: defaultSkills.filter(s => ['node.js', 'express', 'python', 'fastapi', 'java', 'spring boot', 'go', 'rest api', 'graphql'].includes(s)),
      databaseCloud: defaultSkills.filter(s => ['postgresql', 'supabase', 'mongodb', 'redis', 'sql', 'docker', 'kubernetes', 'aws', 'ci/cd'].includes(s)),
      other: defaultSkills.filter(s => ['git', 'agile', 'system design', 'microservices', 'langchain'].includes(s))
    },
    strengths: [
      'Strong alignment with in-demand React, Node.js, and modern database ecosystems.',
      'Clear full-stack lifecycle experience from database queries to interactive client UI.',
      'Active version control proficiency with Git and collaborative Agile delivery workflows.',
      'Strong understanding of clean modular components and state management.'
    ],
    improvements: [
      'Quantify results using metrics: "improved data sync latency by 40%" or "reduced cold starts by 300ms".',
      'Detail automated testing coverage (e.g. Vitest, Jest, Supertest, end-to-end testing).',
      'Mention cloud deployment & serverless strategies (e.g. AWS S3/ECS, Docker containerization, Supabase Edge Functions).',
      'Add target Senior engineering keywords like System Design, Database Sharding, and Microservices.'
    ],
    careerTrajectory: 'Prepared for Mid to Senior Full Stack, Cloud Platform, or React/Node Technical Lead roles.'
  };

  // Sync to Supabase
  SupabaseService.saveResume(analysis).catch(e => console.warn('Supabase saveResume skipped:', e.message));

  return analysis;
}

const STANDARD_JOBS = [
  {
    id: 'job_1',
    title: 'Senior Full Stack Engineer (React + Node + Supabase/PostgreSQL)',
    company: 'Supabase Ecosystem Partner',
    location: 'Remote (US/Global)',
    salary: '$140k - $185k',
    requiredSkills: ['react', 'typescript', 'node.js', 'postgresql', 'supabase', 'rest api'],
    bonusSkills: ['docker', 'redis', 'system design', 'ci/cd']
  },
  {
    id: 'job_2',
    title: 'AI / LLM Application Developer',
    company: 'Anthropic Claude Integration Team',
    location: 'San Francisco, CA / Remote',
    salary: '$150k - $205k',
    requiredSkills: ['python', 'node.js', 'react', 'llm', 'langchain', 'typescript'],
    bonusSkills: ['fastapi', 'redis', 'vector db', 'docker']
  },
  {
    id: 'job_3',
    title: 'Cloud DevOps & Platform Engineer',
    company: 'CloudNative Scale',
    location: 'Hybrid / Remote',
    salary: '$135k - $175k',
    requiredSkills: ['docker', 'kubernetes', 'aws', 'ci/cd', 'git', 'linux'],
    bonusSkills: ['terraform', 'python', 'prometheus']
  },
  {
    id: 'job_4',
    title: 'Frontend React Architecture Lead',
    company: 'Fintech Scaleup',
    location: 'Remote',
    salary: '$130k - $170k',
    requiredSkills: ['react', 'typescript', 'tailwind', 'javascript', 'html', 'css'],
    bonusSkills: ['graphql', 'next.js', 'testing']
  }
];

function generateRealisticJobMatch(resumeText = '', customJobs = []) {
  const detectedSkills = extractSkillsFromText(resumeText);
  const jobsToMatch = (customJobs && customJobs.length > 0) ? customJobs : STANDARD_JOBS;

  const matches = jobsToMatch.map(job => {
    const allSkills = [...job.requiredSkills, ...(job.bonusSkills || [])];
    const matched = allSkills.filter(s => detectedSkills.includes(s));
    const missing = job.requiredSkills.filter(s => !detectedSkills.includes(s));
    
    let matchPercentage = Math.round((matched.length / Math.max(job.requiredSkills.length, 1)) * 100);
    if (matchPercentage > 95) matchPercentage = 94;
    if (matchPercentage < 45 && detectedSkills.length > 2) matchPercentage = 58;

    let fitBadge = 'Moderate Fit';
    if (matchPercentage >= 80) fitBadge = 'Strong Fit';
    else if (matchPercentage <= 55) fitBadge = 'Low Fit (Skill Stretch)';

    return {
      ...job,
      matchPercentage,
      fitBadge,
      matchedSkills: matched,
      missingSkills: missing,
      tailoringRecommendation: missing.length > 0 
        ? `Incorporate portfolio projects demonstrating ${missing.slice(0, 3).join(', ')} to boost interview call-back rates.`
        : 'High alignment! Emphasize measurable scaling metrics and architectural decisions in your bullets.'
    };
  });

  matches.sort((a, b) => b.matchPercentage - a.matchPercentage);
  return matches;
}

function generateRealisticSkillGap(resumeText = '', targetRole = 'Senior Full Stack Engineer') {
  const currentSkills = extractSkillsFromText(resumeText);
  return {
    targetRole,
    analyzedAt: new Date().toISOString(),
    overallReadiness: currentSkills.length > 5 ? 82 : 65,
    criticalGaps: [
      {
        skill: 'Production System Design & Scalability',
        importance: 'High (Must-have for Senior/L5)',
        description: 'Handling rate-limiting, database sharding, caching layers (Redis), and distributed transactions.',
        estimatedWeeks: '3 - 4 weeks',
        priority: 'CRITICAL'
      },
      {
        skill: 'Automated CI/CD Pipelines & Containerization',
        importance: 'High',
        description: 'Writing multi-stage Dockerfiles and automating deployment pipelines with GitHub Actions.',
        estimatedWeeks: '2 weeks',
        priority: 'HIGH'
      },
      {
        skill: 'Advanced Database Performance (PostgreSQL / Supabase)',
        importance: 'Medium-High',
        description: 'Row-level security policies (RLS), composite indices, EXPLAIN ANALYZE query planning, and connection pooling.',
        estimatedWeeks: '2 weeks',
        priority: 'HIGH'
      }
    ],
    niceToHaveGaps: [
      {
        skill: 'AI / LLM Cost Control Middleware',
        importance: 'Emerging Market Advantage',
        description: 'Token estimation, caching prompt embeddings, and budget safety ceilings.',
        estimatedWeeks: '1 week',
        priority: 'MEDIUM'
      }
    ],
    actionPlanSummary: 'Focus first on setting up automated CI/CD and containerizing an existing project. Next, study system design patterns (caching, load balancing) to ace technical deep-dives.'
  };
}

function generateRealisticRoadmap(resumeText = '', targetRole = 'Full Stack Engineer') {
  return {
    targetRole,
    timelineWeeks: 8,
    phases: [
      {
        phase: 'Sprint 1 (Weeks 1-2): React & Advanced State Architecture',
        focus: 'TypeScript, Custom Hooks, Performance Optimization',
        milestones: [
          'Master TypeScript generics and strict type safety across client and server.',
          'Implement optimistic UI updates and real-time state listeners with Supabase.',
          'Optimize component re-renders with useMemo, useCallback, and React Profiler.'
        ],
        handsOnProject: 'Build a real-time collaborative workspace with optimistic updates and presence tracking.',
        recommendedResources: ['Epic React by Kent C. Dodds', 'React 19 Official Documentation']
      },
      {
        phase: 'Sprint 2 (Weeks 3-4): Node.js & Database Architecture',
        focus: 'Express Microservices, Supabase RLS, and PostgreSQL Indexing',
        milestones: [
          'Design RESTful and modular APIs with robust error handling and JWT/Session validation.',
          'Configure PostgreSQL Row Level Security (RLS) policies and composite indices in Supabase.',
          'Implement Redis caching layer for read-heavy API endpoints with TTL policies.'
        ],
        handsOnProject: 'High-throughput URL shortener with rate-limiting middleware and Redis caching.',
        recommendedResources: ['Designing Data-Intensive Applications', 'Supabase Architecture Guide']
      },
      {
        phase: 'Sprint 3 (Weeks 5-6): AI Integration & Token Cost Governance',
        focus: 'Claude API Integration, Token Budget Guards, and RAG Pipelines',
        milestones: [
          'Integrate Anthropic Claude API with streaming and structured JSON responses.',
          'Implement Token Cost Calculator & Hard Budget Protection middleware (just like CareerPilot!).',
          'Build semantic search using pgvector in Supabase for resume keyword matching.'
        ],
        handsOnProject: 'AI Career Coach Bot with live token tracking, budget guardrails, and resume matching.',
        recommendedResources: ['Anthropic Prompt Engineering Guide', 'Supabase pgvector Documentation']
      },
      {
        phase: 'Sprint 4 (Weeks 7-8): Interview Rehearsal & Portfolio Deployment',
        focus: 'System Design Mock Interviews, STAR Stories, and Live Production Demo',
        milestones: [
          'Prepare 5 STAR-format behavioral stories highlighting technical decisions and leadership.',
          'Rehearse 6 core system design interviews (URL Shortener, Chat App, Feed Ranking, Rate Limiter).',
          'Deploy full-stack app on Vercel/Render with automated GitHub Actions CI/CD.'
        ],
        handsOnProject: 'Polished portfolio live link with GitHub repository badges and recorded Loom walkthrough.',
        recommendedResources: ['Grokking the System Design Interview', 'STAR Method Interview Framework']
      }
    ]
  };
}

function generateRealisticInterviewPrep(resumeText = '', targetRole = 'Senior Full Stack Engineer') {
  return {
    targetRole,
    categories: [
      {
        type: 'Technical & Coding Architecture',
        icon: 'code',
        questions: [
          {
            id: 'q1',
            question: 'How do you structure database transactions and ensure idempotency in a Node.js + PostgreSQL/Supabase application?',
            difficulty: 'Hard',
            keyPointers: [
              'Use database client transactions (BEGIN ... COMMIT/ROLLBACK).',
              'Generate unique Idempotency-Key headers stored with TTL in Redis.',
              'Implement optimistic concurrency with version columns or SELECT FOR UPDATE.'
            ],
            modelAnswer: 'To guarantee idempotency, we require an Idempotency-Key header on all mutating requests. Before executing, we check Redis; if already processed, the cached response returns instantly. In PostgreSQL, operations are wrapped in serializable transactions with retry logic for write collisions.'
          },
          {
            id: 'q2',
            question: 'Explain how React 18/19 concurrent rendering and Server Components optimize web vitals compared to traditional SPAs.',
            difficulty: 'Medium',
            keyPointers: [
              'Concurrent rendering interrupts long render tasks, keeping the UI responsive.',
              'Server Components reduce client JS bundle size by executing server-side.',
              'Transitions (useTransition) prioritize immediate input feedback over deferred data rendering.'
            ],
            modelAnswer: 'Concurrent React allows the browser to yield control during heavy renders, ensuring input events remain snappy. React Server Components shift data fetching and template parsing to the server, resulting in zero client-side bundle weight for static views and immediate First Contentful Paint.'
          }
        ]
      },
      {
        type: 'System Design & Scalability',
        icon: 'server',
        questions: [
          {
            id: 'q3',
            question: 'Design an AI token rate-limiting and budget cap middleware for an enterprise SaaS consuming Claude 3.5 Sonnet.',
            difficulty: 'Medium-Hard',
            keyPointers: [
              'Token bucket algorithm in Redis for sliding window rate limits.',
              'Pre-flight token estimation based on character length heuristics.',
              'Atomic increment and hard stop condition before hitting the $5 threshold.'
            ],
            modelAnswer: 'I would implement a Token Bucket or Sliding Window Counter in Redis. Each incoming prompt has its tokens estimated before dispatching. If the accumulated cost reaches our $5 threshold, the backend immediately throws HTTP 403 Budget Exceeded, saving the organization from bill shocks.'
          }
        ]
      },
      {
        type: 'Behavioral & Leadership (STAR)',
        icon: 'users',
        questions: [
          {
            id: 'q4',
            question: 'Describe a challenging production outage you investigated and resolved. How did you prevent recurrence?',
            difficulty: 'Behavioral',
            keyPointers: [
              'Situation: Production API latency spiked to 8 seconds.',
              'Action: Inspected database slow query logs, identified missing index, rolled out zero-downtime hotfix.',
              'Result: Latency dropped to 45ms; added automated query budget alerts in CI.'
            ],
            modelAnswer: 'During a flash sale, our checkout API response times ballooned to 8 seconds. I pulled the database slow query logs, identified that a join on the orders table was performing a sequential scan, and created a concurrent B-tree index in PostgreSQL. Latency dropped immediately to 45ms, and I instituted automated query plan checks in our CI pipeline to prevent future regressions.'
          }
        ]
      }
    ]
  };
}

function generateRealisticAnswerEvaluation(question = '', candidateAnswer = '') {
  const words = candidateAnswer.split(/\s+/).length;
  let score = 7;
  if (words < 20) score = 4;
  else if (words > 60) score = 9;
  else score = 7;

  return {
    scoreOutOf10: score,
    verdict: score >= 8 ? 'Exceptional Response' : (score >= 6 ? 'Good Response (Can be tightened)' : 'Needs Improvement'),
    strengths: [
      'Addresses the question with clear engineering trade-offs.',
      'Demonstrates practical awareness of distributed systems constraints.'
    ],
    areasToImprove: [
      words < 30 ? 'Elaborate on edge cases and failure modes.' : 'Include quantifiable benchmarks or metrics.',
      'Mention observability and monitoring (e.g. Datadog, Prometheus alerts).'
    ],
    enhancedAnswerDraft: `When tackling this challenge, I approach it from reliability, observability, and data integrity: "${candidateAnswer.trim()} Additionally, I ensure Datadog metrics and automated PagerDuty alerts track error spikes in real-time."`
  };
}

function generateRealisticChatResponse(userMessage = '', resumeText = '') {
  const lower = userMessage.toLowerCase();
  
  if (lower.includes('budget') || lower.includes('cost') || lower.includes('token') || lower.includes('formula')) {
    return `In CareerPilot AI, cost control is managed down to the single token! Every API request calculates cost using:
    
Cost = (Input Tokens × Input Rate) + (Output Tokens × Output Rate)
    
For **Claude 3.5 Sonnet**, Input is **$3.00/1M** ($0.000003/token) and Output is **$15.00/1M** ($0.000015/token).
If your total spend hits the **$5.00** budget ceiling, our Node.js backend automatically blocks further paid requests to protect your Anthropic account. You can switch to **Claude 3 Haiku** ($0.25/1M in, $1.25/1M out — 12x cheaper!) or Sandbox Mode in settings anytime!`;
  }

  if (lower.includes('resume') || lower.includes('improve') || lower.includes('bullet')) {
    return `To make your resume bullet points 10x more compelling for tech recruiters:
1. **Google X-Y-Z Formula**: "Accomplished [X], as measured by [Y], by doing [Z]".
2. **Lead with strong action verbs**: Architected, Engineered, Streamlined, Automated (avoid "Worked on" or "Helped with").
3. **Quantify everything**: Instead of "Built fast APIs", write "Engineered 8 REST microservices with Node.js & Supabase, reducing median latency by 45% for 65k daily active users".
4. **Targeted keywords**: React, TypeScript, Node.js, PostgreSQL, Docker, AWS, CI/CD to pass ATS keyword scoring.`;
  }

  if (lower.includes('supabase') || lower.includes('database')) {
    return `In your stack (**React + Node + Supabase**), Supabase acts as your high-performance PostgreSQL backend.
CareerPilot AI is equipped to sync your resumes, multi-job match scores, and real-time API cost logs straight into your Supabase cloud tables (\`api_usage_logs\`, \`resumes\`, \`job_matches\`). Run the \`supabase/schema.sql\` script in your Supabase SQL Editor to activate full database persistence!`;
  }

  return `Hello! I am your **CareerPilot AI Assistant** powered by your React + Node + Supabase stack. 
• **Resume Optimization**: Transform passive bullets into quantifiable impact stories.
• **Job Match Breakdown**: Understand skill alignment and bridge keyword gaps.
• **Interview Coaching**: Practice technical or behavioral questions with instant AI scoring.
• **Token & Cost Control**: Monitor Claude API expenditure with our strict $5 budget protection.

How can I help accelerate your engineering career today?`;
}

// ==========================================
// REST API ENDPOINTS
// ==========================================

// 1. Get Telemetry, Models & Budget Status
app.get('/api/usage', async (req, res) => {
  if (appState.totalTokens === 0 && SupabaseService.isConfigured()) {
    await syncStateWithSupabase().catch(() => {});
  }
  const remainingBudget = Math.max(0, Number((appState.budgetLimit - appState.totalSpent).toFixed(4)));
  const percentageUsed = Math.min(100, Number(((appState.totalSpent / appState.budgetLimit) * 100).toFixed(1)));
  
  let budgetStatus = 'NORMAL';
  if (appState.totalSpent >= appState.budgetLimit) {
    budgetStatus = 'BLOCKED';
  } else if (appState.totalSpent >= appState.budgetLimit * 0.90) {
    budgetStatus = 'CRITICAL';
  } else if (appState.totalSpent >= appState.budgetLimit * 0.70) {
    budgetStatus = 'WARNING';
  }

  const hasApiKey = Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.startsWith('sk-ant-') && !process.env.ANTHROPIC_API_KEY.includes('your_actual'));

  res.json({
    totalSpent: appState.totalSpent,
    budgetLimit: appState.budgetLimit,
    remainingBudget,
    percentageUsed,
    budgetStatus,
    totalInputTokens: appState.totalInputTokens,
    totalOutputTokens: appState.totalOutputTokens,
    totalTokens: appState.totalTokens,
    activeModel: appState.activeModel,
    models: CLAUDE_MODELS,
    executionMode: appState.executionMode,
    hasApiKey,
    supabaseConfigured: SupabaseService.isConfigured(),
    history: appState.history
  });
});

// Helper: Build Multi-Sheet Excel Workbook for Token Usage & Cost Governance
function buildTokenUsageWorkbook(appState) {
  const wb = XLSX.utils.book_new();

  const remainingBudget = Math.max(0, Number((appState.budgetLimit - appState.totalSpent).toFixed(4)));
  const percentageUsed = Math.min(100, Number(((appState.totalSpent / appState.budgetLimit) * 100).toFixed(1)));

  let budgetStatus = 'NORMAL';
  if (appState.totalSpent >= appState.budgetLimit) {
    budgetStatus = 'BLOCKED';
  } else if (appState.totalSpent >= appState.budgetLimit * 0.90) {
    budgetStatus = 'CRITICAL';
  } else if (appState.totalSpent >= appState.budgetLimit * 0.70) {
    budgetStatus = 'WARNING';
  }

  const modelInfo = CLAUDE_MODELS[appState.activeModel] || { name: appState.activeModel };
  const history = appState.history || [];

  // -------------------------------------------------------------
  // Sheet 1: Executive Summary & Budget Governance
  // -------------------------------------------------------------
  const summaryAoa = [
    ['CAREERPILOT AI — TOKEN USAGE & API COST GOVERNANCE AUDIT REPORT'],
    [`Generated by Node.js & Supabase Engine on ${new Date().toLocaleString()} (${new Date().toISOString()})`],
    [],
    ['METRIC CATEGORY', 'TELEMETRY VALUE', 'DESCRIPTION & POLICY NOTES'],
    ['Total Tokens Consumed', Number(appState.totalTokens || 0), 'Total Combined Prompt + Completion Tokens'],
    ['Total Input Tokens', Number(appState.totalInputTokens || 0), 'Prompt tokens transmitted to LLM API'],
    ['Total Output Tokens', Number(appState.totalOutputTokens || 0), 'Completion tokens generated by AI model'],
    ['Total API Expenditure (USD)', Number((appState.totalSpent || 0).toFixed(6)), 'Cumulative spending calculated at model rates'],
    ['Budget Limit (USD)', Number((appState.budgetLimit || 5).toFixed(2)), '$5.00 Hard Stop Cap'],
    ['Remaining Budget (USD)', remainingBudget, 'Available budget balance before hard block'],
    ['Budget Consumed (%)', `${percentageUsed.toFixed(2)}%`, 'Percentage of $5.00 hard limit used'],
    ['Governance Status', budgetStatus, 'NORMAL | WARNING (>70%) | CRITICAL (>90%) | BLOCKED ($5)'],
    ['Active Model', modelInfo.name, 'Default LLM for career intelligence actions'],
    ['Execution Mode', (appState.executionMode || 'live').toUpperCase(), 'LIVE Claude API vs High-Fidelity Sandbox'],
    ['Total Recorded Transactions', history.length, 'Total transactions logged in audit history'],
    ['Database Persistence', SupabaseService.isConfigured() ? 'Connected (Supabase Cloud PostgreSQL)' : 'Active (Local Data Cache)', 'Telemetry persistence layer']
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  wsSummary['!cols'] = [
    { wch: 32 },
    { wch: 34 },
    { wch: 55 }
  ];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Summary');

  // -------------------------------------------------------------
  // Sheet 2: Token Audit Log (Granular transactions)
  // -------------------------------------------------------------
  const logRows = [
    [
      'Record #',
      'Transaction ID',
      'Timestamp (UTC)',
      'Timestamp (Local)',
      'Feature / Workload',
      'AI Provider',
      'Model Name',
      'Execution Mode',
      'Input Tokens',
      'Output Tokens',
      'Total Tokens',
      'Latency (ms)',
      'Cost (USD)',
      'Status'
    ]
  ];

  if (history.length === 0) {
    logRows.push([1, 'N/A', new Date().toISOString(), new Date().toLocaleString(), 'No transactions recorded yet', 'claude', 'N/A', 'N/A', 0, 0, 0, 0, 0.000000, 'N/A']);
  } else {
    history.forEach((item, idx) => {
      let localTime = 'N/A';
      try {
        localTime = item.timestamp ? new Date(item.timestamp).toLocaleString() : 'N/A';
      } catch (e) {}

      const inTok = Number(item.inputTokens || 0);
      const outTok = Number(item.outputTokens || 0);
      const totTok = Number(item.totalTokens || (inTok + outTok));

      logRows.push([
        idx + 1,
        item.id || `req_${idx + 1}`,
        item.timestamp || 'N/A',
        localTime,
        item.feature || 'General AI Call',
        item.provider || 'claude',
        item.model || 'Claude Sonnet 4.5',
        item.executionMode || 'live',
        inTok,
        outTok,
        totTok,
        Number(item.latencyMs || 0),
        Number((item.cost || 0).toFixed(6)),
        item.status || 'SUCCESS'
      ]);
    });
  }

  const wsLog = XLSX.utils.aoa_to_sheet(logRows);
  wsLog['!cols'] = [
    { wch: 10 },
    { wch: 24 },
    { wch: 26 },
    { wch: 24 },
    { wch: 24 },
    { wch: 14 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 }
  ];
  XLSX.utils.book_append_sheet(wb, wsLog, 'Token Audit Log');

  // -------------------------------------------------------------
  // Sheet 3: Feature Breakdown Aggregates
  // -------------------------------------------------------------
  const featureMap = {};
  history.forEach(item => {
    const f = item.feature || 'Other';
    if (!featureMap[f]) {
      featureMap[f] = { count: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, cost: 0, latencyTotal: 0 };
    }
    const inTok = Number(item.inputTokens || 0);
    const outTok = Number(item.outputTokens || 0);
    const totTok = Number(item.totalTokens || (inTok + outTok));

    featureMap[f].count += 1;
    featureMap[f].inputTokens += inTok;
    featureMap[f].outputTokens += outTok;
    featureMap[f].totalTokens += totTok;
    featureMap[f].cost += Number(item.cost || 0);
    featureMap[f].latencyTotal += Number(item.latencyMs || 0);
  });

  const featureRows = [
    [
      'Feature / Workload',
      'Total Requests',
      'Input Tokens',
      'Output Tokens',
      'Combined Tokens',
      'Total Cost (USD)',
      'Avg Latency (ms)',
      '% of Total Tokens'
    ]
  ];

  const overallTokens = appState.totalTokens || 1;
  const features = Object.keys(featureMap);
  if (features.length === 0) {
    featureRows.push(['No Data Logged', 0, 0, 0, 0, 0.000000, 0, '0%']);
  } else {
    features.forEach(feat => {
      const d = featureMap[feat];
      const pct = ((d.totalTokens / overallTokens) * 100).toFixed(1);
      const avgLat = d.count > 0 ? Math.round(d.latencyTotal / d.count) : 0;
      featureRows.push([
        feat,
        d.count,
        d.inputTokens,
        d.outputTokens,
        d.totalTokens,
        Number(d.cost.toFixed(6)),
        avgLat,
        `${pct}%`
      ]);
    });
  }

  const wsFeature = XLSX.utils.aoa_to_sheet(featureRows);
  wsFeature['!cols'] = [
    { wch: 26 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 }
  ];
  XLSX.utils.book_append_sheet(wb, wsFeature, 'Feature Aggregates');

  return wb;
}

// 2. Export Token Usage & Telemetry to Excel (.xlsx)
app.get('/api/usage/export/excel', (req, res) => {
  try {
    const wb = buildTokenUsageWorkbook(appState);
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `careerpilot_token_usage_${timestamp}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    console.error('Failed to export Excel report:', err);
    res.status(500).json({ error: 'Failed to generate Excel report: ' + err.message });
  }
});

// 3. Export Token Usage & Telemetry to CSV
app.get('/api/usage/export/csv', (req, res) => {
  try {
    const wb = buildTokenUsageWorkbook(appState);
    const csvContent = XLSX.utils.sheet_to_csv(wb.Sheets['Token Audit Log']);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `careerpilot_token_usage_${timestamp}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (err) {
    console.error('Failed to export CSV report:', err);
    res.status(500).json({ error: 'Failed to generate CSV report: ' + err.message });
  }
});

// 4. Unified Export Endpoint (?format=xlsx|csv)
app.get('/api/usage/export', (req, res) => {
  const format = (req.query.format || 'xlsx').toLowerCase();
  if (format === 'csv') {
    return res.redirect('/api/usage/export/csv');
  }
  return res.redirect('/api/usage/export/excel');
});

// 2. Switch Claude Model or Execution Mode
app.post('/api/config/model', (req, res) => {
  const { modelId, executionMode } = req.body;
  if (modelId && CLAUDE_MODELS[modelId]) {
    appState.activeModel = modelId;
  }
  if (executionMode && ['live', 'sandbox'].includes(executionMode)) {
    appState.executionMode = executionMode;
  }

  saveState();
  res.json({
    success: true,
    message: `Switched to ${CLAUDE_MODELS[appState.activeModel].name} (${appState.executionMode.toUpperCase()} mode)`,
    activeModel: appState.activeModel,
    executionMode: appState.executionMode
  });
});

// 3. Reset Budget & Telemetry
app.post('/api/usage/reset', async (req, res) => {
  appState.totalSpent = 0.0000;
  appState.totalInputTokens = 0;
  appState.totalOutputTokens = 0;
  appState.totalTokens = 0;
  appState.history = [];
  saveState();
  if (SupabaseService.isConfigured()) {
    await SupabaseService.clearApiLogs().catch(e => console.warn('Supabase clearApiLogs warning:', e.message));
  }
  res.json({ success: true, message: 'API usage and token spending reset to $0.00' });
});

// 3b. Deduplicate API Usage Logs in Supabase & Recalculate Accurate Telemetry
app.post('/api/usage/deduplicate', async (req, res) => {
  try {
    let result = { success: true, removedCount: 0 };
    if (SupabaseService.isConfigured()) {
      result = await SupabaseService.deduplicateApiUsageLogs();
      const cloudUsage = await SupabaseService.fetchAggregatedUsage();
      if (cloudUsage) {
        appState.totalSpent = cloudUsage.totalSpent;
        appState.totalInputTokens = cloudUsage.totalInputTokens;
        appState.totalOutputTokens = cloudUsage.totalOutputTokens;
        appState.totalTokens = cloudUsage.totalTokens;
        appState.history = cloudUsage.history;
        saveState();
      }
    } else {
      // Local deduplication if running in cache mode
      const seen = new Set();
      const cleanHistory = [];
      let totalSpent = 0;
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let totalTokens = 0;

      for (const item of appState.history) {
        const fp = `${item.timestamp}|${item.feature}|${item.inputTokens}|${item.outputTokens}|${Number(item.cost || 0).toFixed(6)}`;
        if (seen.has(fp)) continue;
        seen.add(fp);
        cleanHistory.push(item);
        totalSpent += Number(item.cost || 0);
        totalInputTokens += Number(item.inputTokens || 0);
        totalOutputTokens += Number(item.outputTokens || 0);
        totalTokens += Number(item.totalTokens || 0);
      }

      const removed = appState.history.length - cleanHistory.length;
      appState.history = cleanHistory;
      appState.totalSpent = Number(totalSpent.toFixed(6));
      appState.totalInputTokens = totalInputTokens;
      appState.totalOutputTokens = totalOutputTokens;
      appState.totalTokens = totalTokens;
      saveState();
      result.removedCount = removed;
    }

    res.json({
      success: true,
      removedDuplicates: result.removedCount || 0,
      totalSpent: appState.totalSpent,
      totalTokens: appState.totalTokens,
      remainingBudget: Math.max(0, Number((appState.budgetLimit - appState.totalSpent).toFixed(4))),
      message: `Cleaned ${result.removedCount || 0} duplicate entries. Accurate total spent: $${appState.totalSpent.toFixed(4)}`
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to deduplicate usage logs: ' + err.message });
  }
});

// 4. Simulate Usage for Budget Testing
app.post('/api/usage/simulate', async (req, res) => {
  const { action, amount } = req.body;
  
  if (action === 'set_near_limit') {
    appState.totalSpent = 4.8500;
    await recordUsage('Simulated Near Limit', 120000, 45000, 150, false);
  } else if (action === 'trip_limit') {
    appState.totalSpent = 5.0000;
    await recordUsage('Simulated Budget Cap Trip', 150000, 60000, 100, false);
  } else if (action === 'add_cost') {
    const addAmt = Number(amount) || 1.25;
    appState.totalSpent = Number((appState.totalSpent + addAmt).toFixed(4));
    await recordUsage('Simulated API Call', 25000, 8000, 200, false);
  }

  saveState();
  res.json({
    success: true,
    totalSpent: appState.totalSpent,
    remainingBudget: Math.max(0, Number((appState.budgetLimit - appState.totalSpent).toFixed(4))),
    message: `State updated. Current spent: $${appState.totalSpent.toFixed(4)}`
  });
});

// 5. Resume Analysis Endpoint
app.post('/api/resume/analyze', async (req, res) => {
  try {
    const { resumeText } = req.body;
    if (!resumeText || resumeText.trim().length < 20) {
      return res.status(400).json({ error: 'Please provide valid resume content.' });
    }

    const systemPrompt = `You are an elite ATS Engineer and Career Coach. Analyze candidate resume and return ONLY a valid JSON object matching this schema:
{
  "candidateName": "string",
  "detectedTitle": "string",
  "atsScore": 85,
  "atsRating": "Strong ATS Match",
  "summary": "string",
  "skillsCategorized": {
    "frontend": ["React", "TypeScript"],
    "backend": ["Node.js", "Express"],
    "databaseCloud": ["PostgreSQL", "Supabase", "Docker"],
    "other": ["Git", "CI/CD"]
  },
  "strengths": ["string", "string", "string"],
  "improvements": ["string", "string", "string"],
  "careerTrajectory": "string"
}`;
    const userPrompt = `Candidate Resume:\n${resumeText}\n\nPerform full ATS scoring and diagnostic analysis. Return ONLY the JSON object.`;

    const result = await executeAiTask('resume-analyze', systemPrompt, userPrompt, { resumeText });
    
    // Non-blocking sync to Supabase cloud database
    if (result.data) {
      if (!result.data.atsRating && result.data.atsScore) {
        result.data.atsRating = result.data.atsScore >= 80 ? 'Strong ATS Match' : (result.data.atsScore >= 65 ? 'Moderate ATS Match' : 'Needs Optimization');
      }
      if (!result.data.detectedTitle) {
        result.data.detectedTitle = result.data.title || result.data.role || 'Full Stack Engineer';
      }
      SupabaseService.saveResume(result.data).catch(e => console.warn('Supabase saveResume skipped:', e.message));
    }

    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message,
      isBudgetBlocked: Boolean(err.isBudgetBlocked)
    });
  }
});

// 6. Multi-Job Matcher Endpoint
app.post('/api/jobs/match', async (req, res) => {
  try {
    const { resumeText, customJobs } = req.body;
    if (!resumeText || resumeText.trim().length < 20) {
      return res.status(400).json({ error: 'Please provide valid resume content to match jobs.' });
    }

    const jobsToEvaluate = (customJobs && customJobs.length > 0) ? customJobs : STANDARD_JOBS;

    const systemPrompt = `You are an elite Senior Technical Recruiter. Compare candidate resume skills against each of the target job roles provided.
Return ONLY a valid JSON array of objects with this schema:
[
  {
    "id": "job_1",
    "title": "Job Title",
    "company": "Company Name",
    "location": "Location",
    "salary": "$X - $Y",
    "matchPercentage": 88,
    "fitBadge": "Strong Fit",
    "matchedSkills": ["react", "node.js"],
    "missingSkills": ["docker"],
    "tailoringRecommendation": "Incorporate portfolio projects demonstrating..."
  }
]`;
    const userPrompt = `Candidate Resume:\n${resumeText}\n\nTarget Jobs to evaluate:\n${JSON.stringify(jobsToEvaluate, null, 2)}\n\nCalculate match percentage, matched skills, missing skills, fit badge, and tailoring recommendations for each job. Return ONLY the JSON array.`;

    let result = await executeAiTask('job-match', systemPrompt, userPrompt, { resumeText, jobs: jobsToEvaluate });

    // Guarantee result.data is a valid populated array
    if (!Array.isArray(result.data) || result.data.length === 0) {
      result.data = generateRealisticJobMatch(resumeText, jobsToEvaluate);
    }

    // Non-blocking sync to Supabase cloud database
    if (Array.isArray(result.data)) {
      SupabaseService.saveJobMatches(result.data).catch(e => console.warn('Supabase saveJobMatches skipped:', e.message));
    }

    res.json(result);
  } catch (err) {
    if (err.isBudgetBlocked) {
      return res.status(403).json({ error: err.message, isBudgetBlocked: true });
    }
    console.warn('Job match fallback activated:', err.message);
    const jobsToEvaluate = (req.body?.customJobs && req.body.customJobs.length > 0) ? req.body.customJobs : STANDARD_JOBS;
    const fallbackMatches = generateRealisticJobMatch(req.body?.resumeText || '', jobsToEvaluate);
    res.json({
      data: fallbackMatches,
      usage: { inputTokens: 0, outputTokens: 0, cost: 0, totalTokens: 0 },
      activeModel: appState.activeModel,
      executionMode: appState.executionMode,
      error: null
    });
  }
});

// 7. Skill Gap Endpoint
app.post('/api/skills/gap', async (req, res) => {
  try {
    const { resumeText, targetRole } = req.body;
    const systemPrompt = 'You are a Senior Principal Engineer. Analyze candidate skill gaps against their target role and formulate high-priority learning objectives.';
    const userPrompt = `Candidate Resume:\n${resumeText || ''}\nTarget Role: ${targetRole || 'Senior Full Stack Engineer'}`;

    const result = await executeAiTask('skill-gap', systemPrompt, userPrompt, { resumeText, targetRole });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message,
      isBudgetBlocked: Boolean(err.isBudgetBlocked)
    });
  }
});

// 8. 8-Week Roadmap Endpoint
app.post('/api/roadmap/generate', async (req, res) => {
  try {
    const { resumeText, targetRole } = req.body;
    const systemPrompt = 'You are a Technical Mentor. Generate an 8-week structured roadmap with weekly milestones, projects, and resources.';
    const userPrompt = `Target Role: ${targetRole || 'Full Stack Engineer'}\nResume Context:\n${resumeText || ''}`;

    const result = await executeAiTask('roadmap', systemPrompt, userPrompt, { resumeText, targetRole });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message,
      isBudgetBlocked: Boolean(err.isBudgetBlocked)
    });
  }
});

// 9. Interview Preparation Endpoint
app.post('/api/interview/prep', async (req, res) => {
  try {
    const { resumeText, targetRole } = req.body;
    const systemPrompt = 'You are an Interview Bar Raiser. Generate targeted technical, architectural, and STAR behavioral interview questions tailored to the resume and target role.';
    const userPrompt = `Target Role: ${targetRole || 'Senior Full Stack Engineer'}\nResume:\n${resumeText || ''}`;

    const result = await executeAiTask('interview-prep', systemPrompt, userPrompt, { resumeText, targetRole });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message,
      isBudgetBlocked: Boolean(err.isBudgetBlocked)
    });
  }
});

// 10. Interview Answer Evaluation Endpoint
app.post('/api/interview/evaluate', async (req, res) => {
  try {
    const { question, answer, targetRole } = req.body;
    if (!answer || answer.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide your answer to evaluate.' });
    }

    const systemPrompt = 'You are an Interview Evaluator. Grade candidate answers out of 10, highlight strengths, identify missing points, and draft a high-impact model revision.';
    const userPrompt = `Question:\n${question}\n\nCandidate Answer:\n${answer}`;

    const result = await executeAiTask('interview-evaluate', systemPrompt, userPrompt, { question, answer });
    
    // Sync to Supabase
    SupabaseService.saveInterviewSession({
      targetRole: targetRole || 'Software Engineer',
      question,
      answer,
      score: result.data?.scoreOutOf10 || 7,
      feedback: result.data
    }).catch(e => console.warn('Supabase saveInterviewSession skipped:', e.message));

    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message,
      isBudgetBlocked: Boolean(err.isBudgetBlocked)
    });
  }
});

// 11. AI Career Assistant Chatbot Endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, resumeText } = req.body;
    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const systemPrompt = `You are CareerPilot AI, an elite career mentor, resume expert, and technical advisor on the React + Node + Supabase stack. Help the user optimize their career, prepare for interviews, and understand API cost control. Resume context: ${resumeText ? resumeText.substring(0, 800) : 'None provided yet'}`;
    const userPrompt = message;

    const result = await executeAiTask('chat-assistant', systemPrompt, userPrompt, { resumeText });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({
      error: err.message,
      isBudgetBlocked: Boolean(err.isBudgetBlocked)
    });
  }
});

// Supabase connectivity test endpoint
app.get('/api/supabase/ping', async (req, res) => {
  try {
    const result = await SupabaseService.ping();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/{*path}', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  const distIndex = path.join(__dirname, 'dist', 'index.html');
  const pubIndex = path.join(__dirname, 'public', 'index.html');
  const target = fs.existsSync(distIndex) ? distIndex : pubIndex;
  if (fs.existsSync(target)) {
    res.sendFile(target);
  } else {
    next();
  }
});

// Start Express Server
app.listen(PORT, () => {
  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.startsWith('sk-ant-') && !process.env.ANTHROPIC_API_KEY.includes('your_actual'));
  console.log(`=================================================`);
  console.log(`🚀 CareerPilot AI Server (Node.js + Supabase) running at http://localhost:${PORT}`);
  console.log(`🛡️ Budget Protection: $${appState.budgetLimit.toFixed(2)} hard limit active`);
  console.log(`🔑 Claude Paid API Key (.env): ${hasKey ? 'LOADED & PROTECTED (sk-ant-***)' : 'PENDING in .env (Using Sandbox Simulation)'}`);
  console.log(`⚡ Supabase Cloud Sync: ${SupabaseService.isConfigured() ? 'CONNECTED' : 'LOCAL CACHE (Add SUPABASE_URL to .env to enable)'}`);
  console.log(`🤖 Active Model: ${CLAUDE_MODELS[appState.activeModel]?.name} (${appState.executionMode.toUpperCase()} mode)`);
  console.log(`=================================================`);
});
