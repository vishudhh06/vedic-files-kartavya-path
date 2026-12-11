import { getAdminSetupIssues, hasAdminSession } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      configured: getAdminSetupIssues().length === 0,
      authenticated: await hasAdminSession(),
      setupIssues: getAdminSetupIssues(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
