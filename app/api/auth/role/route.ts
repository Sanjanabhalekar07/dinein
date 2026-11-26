import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/mongodb";
import { ensureStaffPins, staffRoles, type StaffRole } from "@/lib/staff-pins";
import { createSession, readSession, sessionCookieName, sessionCookieOptions, verifyPassword } from "@/lib/auth";
import User from "@/models/user";

async function currentSession() {
  const cookieStore = await cookies();
  return readSession(cookieStore.get(sessionCookieName)?.value);
}

export async function GET() {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Log in with the owner account first." }, { status: 401 });
  try {
    await connectToDatabase();
    const user = await User.findById(session.userId).select("name").lean();
    if (!user) return Response.json({ error: "Owner account not found." }, { status: 404 });
    await ensureStaffPins(session.userId);
    return Response.json({ name: user.name }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load restaurant staff access", error);
    return Response.json({ error: "Could not load the restaurant account." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await currentSession();
  if (!session) return Response.json({ error: "Log in with the owner account first." }, { status: 401 });
  let body: { role?: unknown; pin?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Choose a staff role and enter its four-digit PIN." }, { status: 400 });
  }
  if (!staffRoles.includes(body.role as StaffRole)) {
    return Response.json({ error: "Choose a valid staff role." }, { status: 400 });
  }
  if (typeof body.pin !== "string" || !/^\d{4}$/.test(body.pin)) {
    return Response.json({ error: "Enter the role's four-digit PIN." }, { status: 400 });
  }
  try {
    await connectToDatabase();
    const owner = await User.findById(session.userId).select("_id").lean();
    if (!owner) return Response.json({ error: "Owner account not found." }, { status: 404 });
    const settings = await ensureStaffPins(session.userId);
    if (!settings || !verifyPassword(body.pin, settings.rolePins[body.role as StaffRole])) {
      return Response.json({ error: "That PIN is incorrect." }, { status: 401 });
    }
    const role = body.role as StaffRole;
    const response = Response.json({ role }, { headers: { "Cache-Control": "no-store" } });
    response.headers.append(
      "Set-Cookie",
      `${sessionCookieName}=${createSession(session.userId, role, true)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionCookieOptions.maxAge}${sessionCookieOptions.secure ? "; Secure" : ""}`,
    );
    return response;
  } catch (error) {
    console.error("Failed to verify restaurant staff PIN", error);
    return Response.json({ error: "Could not verify the staff PIN." }, { status: 503 });
  }
}
