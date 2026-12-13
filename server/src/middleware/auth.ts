import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/errors";
import { verifyToken, type AuthPayload } from "../lib/jwt";
import type { Role } from "../lib/shared";

declare module "express-serve-static-core" {
  interface Request {
    auth?: AuthPayload;
  }
}

/** Reads "Authorization: Bearer <jwt>" and attaches the signed-in user to the request. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  const payload = scheme === "Bearer" && token ? verifyToken(token) : null;
  if (!payload) return next(new HttpError(401, "Please sign in to continue"));
  req.auth = payload;
  next();
}

/** Role-based access control. Use after requireAuth: `router.post("/", requireAuth, requireRole("TPO"), ...)`. */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) return next(new HttpError(401, "Please sign in to continue"));
    if (!roles.includes(req.auth.role)) return next(new HttpError(403, "You do not have access to this action"));
    next();
  };
}

/** The signed-in user's id. Only call this behind requireAuth. */
export function authUserId(req: Request): string {
  if (!req.auth) throw new HttpError(401, "Please sign in to continue");
  return req.auth.userId;
}
