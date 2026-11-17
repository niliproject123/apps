// All settings come from environment variables (Railway "Variables" in production).
const env = (k: string, d = ""): string => process.env[k] ?? d;

export const config = {
  port: Number(env("PORT", "8080")),
  databaseUrl: env("DATABASE_URL", "postgres://book:book@localhost:5432/book")!,
  appPassword: env("APP_PASSWORD", ""),
  cookieSecret: env("COOKIE_SECRET", "dev-secret-change-me-dev-secret-change-me"),
  // Railway variables "limud-transcript" (transcription) and "limud-chat" (everything else).
  transcriptKey: process.env["limud-transcript"] || process.env.ANTHROPIC_API_KEY || "",
  chatKey: process.env["limud-chat"] || process.env.ANTHROPIC_API_KEY || "",
  claudeModel: env("CLAUDE_MODEL", "claude-opus-5-5")!,
  transcribeEffort: env("TRANSCRIBE_EFFORT", "medium") as "low" | "medium" | "high",
  chatEffort: env("CHAT_EFFORT", "medium") as "low" | "medium" | "high",
  // Storage: S3-compatible bucket when S3_BUCKET is set (Railway Bucket), otherwise local disk.
  s3: {
    bucket: env("S3_BUCKET", ""),
    endpoint: env("S3_ENDPOINT", ""),
    region: env("S3_REGION", "auto"),
    accessKeyId: env("S3_ACCESS_KEY_ID", ""),
    secretAccessKey: env("S3_SECRET_ACCESS_KEY", ""),
  },
  uploadDir: env("UPLOAD_DIR", "./data/uploads")!,
  isProd: env("NODE_ENV") === "production",
};
