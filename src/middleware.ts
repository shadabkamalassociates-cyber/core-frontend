import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * No cookies read from the frontend request.
 * Auth is done client-side by calling the backend /api/user/checkAuth
 * (the browser sends cookies to the API when the app calls it with credentials).
 */

export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
