import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler, notFound } from "./lib/errors";
import { applicationsRouter } from "./routes/applications";
import { authRouter } from "./routes/auth";
import { drivesRouter } from "./routes/drives";
import { overviewRouter } from "./routes/overview";
import { profileRouter } from "./routes/profile";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: "100kb" }));

  const api = express.Router();
  api.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  api.use("/auth", authRouter);
  api.use("/drives", drivesRouter);
  api.use("/profile", profileRouter);
  api.use("/applications", applicationsRouter);
  api.use("/", overviewRouter); // /stats, /analytics, /students

  app.use("/api", api);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
