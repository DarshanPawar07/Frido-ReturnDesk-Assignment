import { requestIdSchema } from "./validation";
import {
  AppError,
  formatValidationErrors,
} from "./errors";

export type RequestRouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function getRequestId(
  context: RequestRouteContext
): Promise<string> {
  const { id } = await context.params;

  const result = requestIdSchema.safeParse(id);

  if (!result.success) {
    throw new AppError(
      400,
      "INVALID_ID",
      "Invalid return request ID.",
      formatValidationErrors(result.error)
    );
  }

  return result.data;
}