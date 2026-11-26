import { connectToDatabase } from "@/lib/mongodb";
import {
  createSession,
  hashPassword,
  sessionCookieName,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import User from "@/models/user";
import { ensureStaffPins } from "@/lib/staff-pins";

export async function POST(request: Request) {
  let body: { mode?: string; name?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Enter your details to continue." }, { status: 400 });
  }
  const mode = body.mode;
  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  const name = body.name?.trim() ?? "";
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    return Response.json(
      { error: "Enter a valid email and a password with at least 8 characters." },
      { status: 400 },
    );
  }
  if (mode !== "login" && mode !== "signup") {
    return Response.json({ error: "Choose log in or sign up." }, { status: 400 });
  }
  if (mode === "signup" && (!name || name.length > 80)) {
    return Response.json({ error: "Enter your name (up to 80 characters)." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    let user;
    if (mode === "signup") {
      if (await User.exists({ email })) {
        return Response.json({ error: "An account with this email already exists." }, { status: 409 });
      }
      user = await User.create({
        name,
        email,
        passwordHash: hashPassword(password),
      });
      await ensureStaffPins(user.id);
    } else {
      user = await User.findOne({ email }).select("+passwordHash");
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
      }
      await ensureStaffPins(user.id);
    }

    const response = Response.json({ user: { id: user.id, name: user.name, email: user.email } });
    response.headers.append(
      "Set-Cookie",
      `${sessionCookieName}=${createSession(user.id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionCookieOptions.maxAge}${sessionCookieOptions.secure ? "; Secure" : ""}`,
    );
    return response;
  } catch (error) {
    console.error("Authentication request failed", error);
    return Response.json(
      { error: "Could not connect to the account database. Check MongoDB configuration." },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  return new Response(null, {
    status: 204,
    headers: {
      "Set-Cookie": `${sessionCookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${sessionCookieOptions.secure ? "; Secure" : ""}`,
    },
  });
}
