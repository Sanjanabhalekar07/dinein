import { connectToDatabase } from "@/lib/mongodb";
import type { PosData } from "@/lib/pos-data";
import { loadPosData, savePosData } from "@/lib/pos-repository";
import { cookies } from "next/headers";
import { readSession, sessionCookieName } from "@/lib/auth";

async function authenticatedUserId() {
  const cookieStore = await cookies();
  const session = readSession(cookieStore.get(sessionCookieName)?.value);
  return session?.pinVerified && session.role ? session.userId : null;
}

export async function GET() {
  const userId = await authenticatedUserId();
  if (!userId) return Response.json({ error: "Please log in to continue." }, { status: 401 });
  try {
    await connectToDatabase();
    const data = await loadPosData(userId);
    return Response.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Failed to load POS snapshot", error);
    return Response.json(
      { error: "Could not load POS data. Check the MongoDB connection." },
      { status: 503 },
    );
  }
}

export async function PUT(request: Request) {
  const userId = await authenticatedUserId();
  if (!userId) return Response.json({ error: "Please log in to continue." }, { status: 401 });
  let data: PosData;
  try {
    data = (await request.json()) as PosData;
    if (
      !data ||
      !Array.isArray(data.tables) ||
      !Array.isArray(data.orders) ||
      !Array.isArray(data.menuItems) ||
      !Array.isArray(data.transactions)
    ) {
      return Response.json({ error: "Invalid POS data." }, { status: 400 });
    }
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    await savePosData(userId, data);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Failed to save POS snapshot", error);
    return Response.json(
      { error: "Could not save POS data. Check the MongoDB connection." },
      { status: 503 },
    );
  }
}
