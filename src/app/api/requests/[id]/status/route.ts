import { NextRequest, NextResponse } from "next/server";

import {
  transitionStatus,
} from "@/services/request.service";

import {
  transitionStatusSchema,
} from "@/lib/validation";

import {
  readJson,
  handleApiError,
} from "@/lib/errors";

import {
  getRequestId,
  type RequestRouteContext,
} from "@/lib/api-route";

export const runtime = "nodejs";

// PATCH /api/requests/:id/status
export async function PATCH(
  request: NextRequest,
  context: RequestRouteContext
) {
  try {
    const id = await getRequestId(context);

    const body = await readJson(request);

    const input = transitionStatusSchema.parse(body);

    const updated = await transitionStatus(id, input);

    return NextResponse.json(
      {
        data: updated,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}