import { NextResponse } from "next/server";
import type { ApiError, ApiResponse } from "@/lib/domain/types";

export function ok<T>(data: T, init?: ResponseInit): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(
  error: ApiError,
  status: number,
  init?: ResponseInit
): NextResponse<ApiResponse<never>> {
  return NextResponse.json({ ok: false, error }, { ...init, status });
}
