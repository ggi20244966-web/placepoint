import jwt from "jsonwebtoken";
import { config } from "../config";
import type { Role } from "./shared";

export interface AuthPayload {
  userId: string;
  role: Role;
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign({ role: payload.role }, config.jwtSecret, {
    subject: payload.userId,
    expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

/** Returns the payload, or null when the token is missing, expired or tampered with. */
export function verifyToken(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
    if (typeof decoded === "string" || !decoded.sub) return null;
    const role = decoded.role;
    if (role !== "STUDENT" && role !== "TPO") return null;
    return { userId: decoded.sub, role };
  } catch {
    return null;
  }
}
