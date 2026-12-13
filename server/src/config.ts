import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === "") throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  return v;
}

const jwtSecret = required("JWT_SECRET");
if (jwtSecret.length < 16) throw new Error("JWT_SECRET must be at least 16 characters long");

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  allowDemoLogin: (process.env.ALLOW_DEMO_LOGIN ?? "true").toLowerCase() === "true",
};
