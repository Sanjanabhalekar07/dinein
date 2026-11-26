import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/mongodb";
import { hashPassword, readSession, sessionCookieName } from "@/lib/auth";
import { ensureStaffPins, staffRoles, type StaffRole } from "@/lib/staff-pins";
import StaffPinSettings from "@/models/staff-pin-settings";
import User from "@/models/user";

async function managerOwnerId() {
  const cookieStore = await cookies();
  const session = readSession(cookieStore.get(sessionCookieName)?.value);
  if (!session?.pinVerified || session.role !== "Manager") return null;
  await connectToDatabase();
  const owner = await User.findById(session.userId).select("_id").lean();
  return owner ? session.userId : null;
}

export async function GET() {
  try {
    const ownerId = await managerOwnerId();
    if (!ownerId) return Response.json({ error: "Manager access is required." }, { status: 403 });
    await ensureStaffPins(ownerId);
    return Response.json({ roles: staffRoles }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load manager settings", error);
    return Response.json({ error: "Could not load manager settings." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  let body: { role?: unknown; pin?: unknown; newOwnerPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Enter valid manager settings." }, { status: 400 });
  }
  const changingPin = staffRoles.includes(body.role as StaffRole);
  if (changingPin && (typeof body.pin !== "string" || !/^\d{4}$/.test(body.pin))) {
    return Response.json({ error: "Role PINs must contain exactly four digits." }, { status: 400 });
  }
  if (!changingPin && (typeof body.newOwnerPassword !== "string" || body.newOwnerPassword.length < 8)) {
    return Response.json({ error: "The owner password must contain at least 8 characters." }, { status: 400 });
  }
  try {
    const ownerId = await managerOwnerId();
    if (!ownerId) return Response.json({ error: "Manager access is required." }, { status: 403 });
    if (changingPin) {
      await ensureStaffPins(ownerId);
      const path = `rolePins.${body.role as StaffRole}`;
      await StaffPinSettings.findOneAndUpdate(
        { ownerId },
        { $set: { [path]: hashPassword(body.pin as string) } },
        { new: true, runValidators: true },
      );
      return Response.json({ ok: true, changed: "pin" });
    }
    const owner = await User.findByIdAndUpdate(
      ownerId,
      { $set: { passwordHash: hashPassword(body.newOwnerPassword as string) } },
      { new: true, runValidators: true },
    ).select("_id");
    if (!owner) return Response.json({ error: "Owner account not found." }, { status: 404 });
    return Response.json({ ok: true, changed: "owner-password" });
  } catch (error) {
    console.error("Failed to update manager settings", error);
    return Response.json({ error: "Could not save manager settings." }, { status: 503 });
  }
}
