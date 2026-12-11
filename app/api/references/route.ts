import { listPublishedReferences } from "@/lib/reference-store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const records = await listPublishedReferences();
    return Response.json({ records }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load published editor references:", error);
    return Response.json(
      { error: "Additional library references are temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
