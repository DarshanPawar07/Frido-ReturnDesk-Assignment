import { NextRequest, NextResponse } from "next/server";

import { addNote } from "@/services/request.service";

import { createNoteSchema } from "@/lib/validation";

import {
  readJson,
  handleApiError,
} from "@/lib/errors";

import {
  getRequestId,
  type RequestRouteContext,
} from "@/lib/api-route";

export const runtime = "nodejs";

// POST /api/requests/:id/notes
export async function POST(
  request: NextRequest,
  context: RequestRouteContext
) {
  try {
    const id = await getRequestId(context);

    const body = await readJson(request);

    const input = createNoteSchema.parse(body);

    const note = await addNote(id, input);

    return NextResponse.json(
      {
        data: note,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}