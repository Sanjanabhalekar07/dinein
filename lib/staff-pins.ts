import { hashPassword } from "@/lib/auth";
import StaffPinSettings from "@/models/staff-pin-settings";

export const staffRoles = ["Manager", "Cashier", "Waiter", "Kitchen"] as const;
export type StaffRole = (typeof staffRoles)[number];

export async function ensureStaffPins(ownerId: string) {
  const selection = "+rolePins.Manager +rolePins.Cashier +rolePins.Waiter +rolePins.Kitchen";
  const existing = await StaffPinSettings.findOne({ ownerId }).select(selection);
  if (existing) return existing;
  try {
    return await StaffPinSettings.create({
      ownerId,
      rolePins: {
        Manager: hashPassword("1234"),
        Cashier: hashPassword("1234"),
        Waiter: hashPassword("1234"),
        Kitchen: hashPassword("1234"),
      },
    });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    return StaffPinSettings.findOne({ ownerId }).select(selection);
  }
}
