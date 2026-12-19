import { NextResponse } from "next/server";

export class ActionError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export function actionErrorResponse(error: ActionError) {
  return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
}
