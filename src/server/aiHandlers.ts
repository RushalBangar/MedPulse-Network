/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared Server-Side Gemini AI Handlers for both Express (server.ts)
 * and Vercel Serverless Functions (/api/ai/*).
 */

import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

export interface ApiRequest {
  method?: string;
  body?: unknown;
  ip?: string;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  json(body: unknown): void;
  setHeader(name: string, value: string): unknown;
}

// Singleton lazy-initialized server-side Gemini client
let cachedGenAIClient: GoogleGenAI | null = null;

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  if (!cachedGenAIClient) {
    cachedGenAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedGenAIClient;
}

// Lightweight sliding-window rate limiter per client IP with bounded memory eviction
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;
const MAX_TRACKED_IPS = 1_000;
const ipRequestTimestamps = new Map<string, number[]>();

export function checkRateLimit(req: ApiRequest, res: ApiResponse): boolean {
  const forwarded = req.headers?.["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === "string"
    ? forwarded.split(",")[0].trim()
    : undefined;
  const clientIp =
    forwardedIp || req.ip || req.socket?.remoteAddress || "unknown";
  const now = Date.now();

  if (ipRequestTimestamps.size > MAX_TRACKED_IPS) {
    for (const [ip, times] of ipRequestTimestamps.entries()) {
      const active = times.filter((t) => now - t < RATE_WINDOW_MS);
      if (active.length === 0) {
        ipRequestTimestamps.delete(ip);
      } else {
        ipRequestTimestamps.set(ip, active);
      }
    }
  }

  const timestamps = ipRequestTimestamps.get(clientIp) || [];
  const recent = timestamps.filter((t) => now - t < RATE_WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    res.status(429).json({
      success: false,
      error:
        "Rate limit exceeded. Please wait before issuing additional AI queries.",
    });
    return false;
  }

  recent.push(now);
  ipRequestTimestamps.set(clientIp, recent);
  return true;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function hasForbiddenKeys(val: unknown, depth = 0): boolean {
  if (depth > 8 || typeof val !== "object" || val === null) return false;
  if (Array.isArray(val)) {
    return val.some((item) => hasForbiddenKeys(item, depth + 1));
  }
  for (const key of Object.keys(val)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    const child = (val as Record<string, unknown>)[key];
    if (hasForbiddenKeys(child, depth + 1)) return true;
  }
  return false;
}

function parseBody(rawBody: unknown): Record<string, unknown> | null {
  let candidate: unknown = rawBody;
  if (typeof rawBody === "string" && rawBody.trim().length > 0) {
    try {
      candidate = JSON.parse(rawBody);
    } catch {
      return null;
    }
  }
  if (!isPlainObject(candidate)) return null;
  if (hasForbiddenKeys(candidate)) return null;
  return candidate;
}

function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, maxLength);
}

function applySecurityHeaders(res: ApiResponse): void {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
  res.setHeader(
    "Permissions-Policy",
    "geolocation=(), microphone=(), camera=()"
  );
}

/**
 * Handler 1: Structured AI Decision Intelligence Briefing
 * Endpoint: POST /api/ai/decision-intelligence
 */
export async function handleDecisionIntelligence(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  applySecurityHeaders(res);

  if (req.method && req.method !== "POST") {
    res.status(405).json({ success: false, error: "Method Not Allowed." });
    return;
  }

  if (!checkRateLimit(req, res)) return;

  try {
    const body = parseBody(req.body);
    if (!body) {
      res.status(400).json({ success: false, error: "Invalid request payload." });
      return;
    }

    const { networkSnapshot } = body;
    if (!isPlainObject(networkSnapshot)) {
      res.status(400).json({
        success: false,
        error: "A valid networkSnapshot object is required.",
      });
      return;
    }

    const rawFocusId = sanitizeText(body.focusMedicineId, 64);
    const focusMedicineId = /^[A-Za-z0-9_-]{1,64}$/.test(rawFocusId)
      ? rawFocusId
      : "";
    const activeScenarioName =
      sanitizeText(body.activeScenarioName, 120) ||
      "Baseline Clinical Operations";

    const serializedSnapshot = JSON.stringify(networkSnapshot, null, 2).slice(
      0,
      35_000
    );

    const ai = getGenAIClient();

    const prompt = `You are a Chief Clinical Supply Chain Intelligence Engine for a regional hospital pharmacy network.
Analyze the following real-time multi-facility inventory, consumption velocity, batch expiry dates, redistribution proposals, and procurement plans.

Active Scenario: ${activeScenarioName}
Focus Medicine ID (if selected): ${focusMedicineId || "All Network Formulary"}

Network Telemetry Data:
${serializedSnapshot}

Provide an authoritative, clinical decision intelligence briefing explaining:
1. Executive summary of immediate stockout threats and why they are occurring (linking daily burn rate, current stock, and demand shifts).
2. Specific facility impact assessment (which facilities are at risk and when stock runs out).
3. Batch expiry & wastage prevention insights (how redistributing surplus lots before expiry saves both clinical stock and financial value).
4. Priority recommended supply-chain actions (exact inter-facility transfers and procurement orders to authorize right now).`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: "Concise clinical situation headline (1 sentence).",
            },
            rootCauseExplanation: {
              type: Type.STRING,
              description:
                "Clear explanation of why shortages and expiry risks are occurring across the facilities.",
            },
            facilityImpacts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  facilityName: { type: Type.STRING },
                  medicineName: { type: Type.STRING },
                  riskSummary: { type: Type.STRING },
                  recommendedAction: { type: Type.STRING },
                },
              },
            },
            redistributionRationale: {
              type: Type.STRING,
              description:
                "Explanation of why the proposed inter-facility transfers are optimal given stock constraints, expiry dates, and transit times.",
            },
            procurementDirective: {
              type: Type.STRING,
              description:
                "Strategic procurement guidance based on supplier lead times and regional buffer thresholds.",
            },
          },
        },
      },
    });

    const jsonText = (response.text ?? "{}").trim();
    const parsed: unknown = JSON.parse(jsonText);
    res.status(200).json({
      success: true,
      analysis: parsed,
      generatedAt: new Date().toISOString(),
    });
  } catch (error: unknown) {
    const internalMsg =
      error instanceof Error
        ? error.message
        : "Failed to run AI decision analysis.";
    console.error(
      "Gemini API error (/api/ai/decision-intelligence):",
      internalMsg
    );
    res.status(500).json({
      success: false,
      error:
        "AI Decision Intelligence service temporarily unavailable. Please verify GEMINI_API_KEY configuration.",
    });
  }
}

/**
 * Handler 2: Custom Clinical Supply Chain Query / What-If Advisor
 * Endpoint: POST /api/ai/query
 */
export async function handleAiQuery(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  applySecurityHeaders(res);

  if (req.method && req.method !== "POST") {
    res.status(405).json({ success: false, error: "Method Not Allowed." });
    return;
  }

  if (!checkRateLimit(req, res)) return;

  try {
    const body = parseBody(req.body);
    if (!body) {
      res.status(400).json({ success: false, error: "Invalid request payload." });
      return;
    }

    const question = sanitizeText(body.question, 500);
    if (!question) {
      res.status(400).json({
        success: false,
        error: "A non-empty question string (up to 500 characters) is required.",
      });
      return;
    }

    const { networkSnapshot } = body;
    if (!isPlainObject(networkSnapshot)) {
      res.status(400).json({
        success: false,
        error: "A valid networkSnapshot object is required.",
      });
      return;
    }

    const serializedSnapshot = JSON.stringify(networkSnapshot, null, 2).slice(
      0,
      35_000
    );

    const ai = getGenAIClient();

    const prompt = `You are the AI Clinical Pharmacy Supply Advisor for MedPulse Network.
Answer the clinician's or supply officer's question directly using exact figures, batch IDs, days-to-stockout, and transfer proposals from the telemetry below. Keep your answer concise, quantitative, and structured for immediate hospital decision-making.

Network State:
${serializedSnapshot}

User Question: ${question}`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            directAnswer: {
              type: Type.STRING,
              description:
                "Clear, quantitative explanation answering the user question.",
            },
            affectedFacilities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            keyMetricsCited: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            immediateNextStep: {
              type: Type.STRING,
              description: "Concrete supply-chain action to take.",
            },
          },
        },
      },
    });

    const jsonText = (response.text ?? "{}").trim();
    const parsed: unknown = JSON.parse(jsonText);
    res.status(200).json({
      success: true,
      result: parsed,
    });
  } catch (error: unknown) {
    const internalMsg =
      error instanceof Error ? error.message : "Failed to process AI query.";
    console.error("Gemini API error (/api/ai/query):", internalMsg);
    res.status(500).json({
      success: false,
      error:
        "AI Clinical Query service temporarily unavailable. Please verify GEMINI_API_KEY configuration.",
    });
  }
}
