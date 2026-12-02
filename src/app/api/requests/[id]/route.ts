import { NextRequest, NextResponse } from "next/server";

import {
  getRequestById,
  updateRequest,
  removeRequest,
} from "@/services/request.service";

import { updateRequestSchema } from "@/lib/validation";

import {
  readJson,
  handleApiError,
} from "@/lib/errors";

import {
  getRequestId,
  type RequestRouteContext,
} from "@/lib/api-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/requests/:id
export async function GET(
  _request: NextRequest,
  context: RequestRouteContext
) {
  try {
    const id = await getRequestId(context);

    const data = await getRequestById(id);

    return NextResponse.json(
      {
        data,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/requests/:id
export async function PATCH(
  request: NextRequest,
  context: RequestRouteContext
) {
  try {
    const id = await getRequestId(context);

    const body = await readJson(request);

    const input = updateRequestSchema.parse(body);

    const updated = await updateRequest(id, input);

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

// DELETE /api/requests/:id
export async function DELETE(
  _request: NextRequest,
  context: RequestRouteContext
) {
  try {
    const id = await getRequestId(context);

    await removeRequest(id);

    return new NextResponse(null, {
      status: 204,
    });
  } catch (error) {
    return handleApiError(error);
  }
}