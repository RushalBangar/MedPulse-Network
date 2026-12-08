import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

function apiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const clientIp = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();

  // Prevent unbounded Map growth under high cardinality IPs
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
      error: "Rate limit exceeded. Please wait before issuing additional AI queries.",
    });
    return;
  }

  recent.push(now);
  ipRequestTimestamps.set(clientIp, recent);
  next();
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function sanitizeText(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  return input.trim().slice(0, maxLength);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Security headers and hardening
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "geolocation=(), microphone=(), camera=()"
    );
    next();
  });

  app.use(express.json({ limit: "256kb" }));

  // Endpoint 1: Structured AI Decision Intelligence Briefing
  app.post("/api/ai/decision-intelligence", apiRateLimiter, async (req, res) => {
    try {
      if (!isPlainObject(req.body)) {
        res.status(400).json({ success: false, error: "Invalid request payload." });
        return;
      }

      const { networkSnapshot } = req.body;
      if (!isPlainObject(networkSnapshot)) {
        res.status(400).json({
          success: false,
          error: "A valid networkSnapshot object is required.",
        });
        return;
      }

      const focusMedicineId = sanitizeText(req.body.focusMedicineId, 64);
      const activeScenarioName =
        sanitizeText(req.body.activeScenarioName, 120) ||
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
      const parsed = JSON.parse(jsonText);
      res.json({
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
  });

  // Endpoint 2: Custom Clinical Supply Chain Query / What-If Advisor
  app.post("/api/ai/query", apiRateLimiter, async (req, res) => {
    try {
      if (!isPlainObject(req.body)) {
        res.status(400).json({ success: false, error: "Invalid request payload." });
        return;
      }

      const question = sanitizeText(req.body.question, 500);
      if (!question) {
        res.status(400).json({
          success: false,
          error: "A non-empty question string (up to 500 characters) is required.",
        });
        return;
      }

      const { networkSnapshot } = req.body;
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
      res.json({
        success: true,
        result: JSON.parse(jsonText),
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
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MedPulse Network Server running on http://localhost:${PORT}`);
  });
}

startServer();
