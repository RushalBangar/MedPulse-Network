/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vercel Serverless Function Entry Point: POST /api/ai/decision-intelligence
 */

import {
  ApiRequest,
  ApiResponse,
  handleDecisionIntelligence,
} from "../../src/server/aiHandlers";

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  await handleDecisionIntelligence(req, res);
}
