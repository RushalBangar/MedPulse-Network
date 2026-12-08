/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Vercel Serverless Function Entry Point: POST /api/ai/query
 */

import {
  ApiRequest,
  ApiResponse,
  handleAiQuery,
} from "../../src/server/aiHandlers";

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
): Promise<void> {
  await handleAiQuery(req, res);
}
