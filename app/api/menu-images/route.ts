import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/mongodb";
import { readSession, sessionCookieName } from "@/lib/auth";
import User from "@/models/user";

const maxImageSize = 8 * 1024 * 1024;
const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function cloudinarySignature(parameters: Record<string, string>, secret: string) {
  const serialized = Object.entries(parameters)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  return createHash("sha1").update(`${serialized}${secret}`).digest("hex");
}

async function managerOwnerId() {
  const cookieStore = await cookies();
  const session = readSession(cookieStore.get(sessionCookieName)?.value);
  if (!session?.pinVerified || session.role !== "Manager") return null;
  await connectToDatabase();
  const owner = await User.findById(session.userId).select("_id").lean();
  return owner ? session.userId : null;
}

export async function POST(request: Request) {
  let ownerId: string | null;
  try {
    ownerId = await managerOwnerId();
  } catch (error) {
    console.error("Could not validate menu image upload access", error);
    return Response.json({ error: "Could not verify Manager access." }, { status: 503 });
  }
  if (!ownerId) return Response.json({ error: "Manager access is required." }, { status: 403 });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return Response.json({ error: "Cloudinary is not configured on the server." }, { status: 503 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxImageSize + 64 * 1024) {
    return Response.json({ error: "Choose an image smaller than 8 MB." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  if (!acceptedImageTypes.has(file.type)) {
    return Response.json({ error: "Use a JPG, PNG, or WebP image." }, { status: 400 });
  }
  if (file.size > maxImageSize) {
    return Response.json({ error: "Choose an image smaller than 8 MB." }, { status: 413 });
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = `dinein/menu-items/${ownerId}`;
  const publicId = `menu-${randomUUID()}`;
  const signature = cloudinarySignature({ folder, public_id: publicId, timestamp }, apiSecret);
  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);
  body.set("public_id", publicId);
  body.set("timestamp", timestamp);
  body.set("api_key", apiKey);
  body.set("signature", signature);

  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
      method: "POST",
      body,
      cache: "no-store",
    });
    const result = (await response.json().catch(() => null)) as
      | { secure_url?: string; public_id?: string }
      | null;
    if (!response.ok || !result?.secure_url || !result.public_id) {
      console.error("Cloudinary rejected a menu image upload", { status: response.status });
      return Response.json({ error: "Cloudinary could not upload this image." }, { status: 502 });
    }
    return Response.json(
      { imageUrl: result.secure_url, imagePublicId: result.public_id },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Menu image upload request failed", error);
    return Response.json({ error: "Could not reach Cloudinary. Try again." }, { status: 502 });
  }
}
