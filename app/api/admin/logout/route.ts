import { clearAdminSession } from "@/lib/admin-auth";
import { isSameOriginRequest } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "This request was not accepted." }, { status: 403 });
  }
  await clearAdminSession();
  return Response.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
}
