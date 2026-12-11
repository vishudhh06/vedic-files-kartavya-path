import {
  getAdminSetupIssues,
  passwordMatches,
  setAdminSession,
} from "@/lib/admin-auth";
import { isSameOriginRequest } from "@/lib/request-security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "This request was not accepted." }, { status: 403 });
  }

  const setupIssues = getAdminSetupIssues();
  if (setupIssues.length) {
    return Response.json(
      { error: "The reference editor is not configured.", setupIssues },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Enter the admin password." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("password" in body) ||
    typeof body.password !== "string" ||
    body.password.length > 256
  ) {
    return Response.json({ error: "Enter a valid admin password." }, { status: 400 });
  }

  if (!passwordMatches(body.password)) {
    return Response.json({ error: "Password did not match." }, { status: 401 });
  }

  await setAdminSession();
  return Response.json({ authenticated: true }, { headers: { "Cache-Control": "no-store" } });
}
