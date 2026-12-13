import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { config } from "../config";
import { toUserDto } from "../lib/dto";
import { asyncHandler, HttpError } from "../lib/errors";
import { signToken } from "../lib/jwt";
import { prisma } from "../lib/prisma";
import { DEMO_STUDENT_EMAIL, DEMO_TPO_EMAIL, type Session } from "../lib/shared";
import { authUserId, requireAuth } from "../middleware/auth";

export const authRouter = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Try again in a few minutes." },
});

// Compared against when the email is unknown, so a wrong email and a wrong password take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

function makeSession(user: { id: string; name: string; email: string; role: "STUDENT" | "TPO" }): Session {
  return { token: signToken({ userId: user.id, role: user.role }), user: toUserDto(user) };
}

const loginBody = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });

authRouter.post(
  "/login",
  limiter,
  asyncHandler(async (req, res) => {
    const { email, password } = loginBody.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new HttpError(401, "Invalid email or password");
    res.json(makeSession(user));
  }),
);

const demoBody = z.object({ role: z.enum(["STUDENT", "TPO"]) });

/** One-click demo sign-in. Turn it off with ALLOW_DEMO_LOGIN=false on a real deployment. */
authRouter.post(
  "/demo",
  limiter,
  asyncHandler(async (req, res) => {
    if (!config.allowDemoLogin) throw new HttpError(403, "Demo login is turned off");
    const { role } = demoBody.parse(req.body);
    const email = role === "TPO" ? DEMO_TPO_EMAIL : DEMO_STUDENT_EMAIL;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new HttpError(404, "Demo accounts are missing. Run `npm run db:seed` in the server folder.");
    res.json(makeSession(user));
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: authUserId(req) } });
    if (!user) throw new HttpError(401, "Please sign in to continue");
    res.json({ user: toUserDto(user) });
  }),
);
