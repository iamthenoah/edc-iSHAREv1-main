import { z } from "zod";

const envSchema = z.object({
  MGMT_API_BASE_URL: z.string().url({ message: "MGMT_API_BASE_URL must be a valid URL" }),
  MGMT_API_KEY: z.string().min(1, { message: "MGMT_API_KEY is required" }),
  ISHARE_API_BASE: z
    .string()
    .url({ message: "ISHARE_API_BASE must be a valid URL" })
    .optional()
    .default("https://pa1.test/api/ishare"),
  ISHARE_API_KEY: z.string().optional().default("password"),
  // Identity API for credential management (wallet)
  IDENTITY_API_BASE: z
    .string()
    .url({ message: "IDENTITY_API_BASE must be a valid URL" })
    .optional()
    .default("https://pa1.test/api/identity"),
  IDENTITY_API_KEY: z.string().optional().default("cGEx.c3VwZXItc2VjcmV0LWtleQo="),
  IDENTITY_PARTICIPANT_ID: z.string().optional().default("cGEx"),
  COUNTERPARTY_ADDRESS: z
    .string()
    .url({ message: "COUNTERPARTY_ADDRESS must be a valid URL" })
    .optional()
    .default("https://pa0.test/api/dsp"),
  COUNTERPARTY_ID: z.string().optional().default("did:web:pa0.test"),
});

// Lazy initialization to defer validation until runtime
let cachedEnv: z.infer<typeof envSchema> | null = null;

function getServerEnv() {
  // Skip validation during build time (when env vars are not available)
  // This allows Next.js to build without requiring runtime configuration
  const isBuildTime =process.env.NEXT_PHASE === "phase-production-build" || 
                      process.env.NODE_ENV === undefined ||
                      !process.env.MGMT_API_BASE_URL;

  if (isBuildTime) {
    // Return placeholder values during build
    return {
      MGMT_API_BASE_URL: "https://placeholder.test/api/management",
      MGMT_API_KEY: "placeholder",
      ISHARE_API_BASE: "https://placeholder.test/api/ishare",
      ISHARE_API_KEY: "placeholder",
      IDENTITY_API_BASE: "https://placeholder.test/api/identity",
      IDENTITY_API_KEY: "placeholder",
      IDENTITY_PARTICIPANT_ID: "placeholder",
      COUNTERPARTY_ADDRESS: "https://placeholder.test/api/dsp",
      COUNTERPARTY_ID: "did:web:placeholder.test",
    };
  }

  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = envSchema.safeParse({
    MGMT_API_BASE_URL: process.env.MGMT_API_BASE_URL,
    MGMT_API_KEY: process.env.MGMT_API_KEY,
    ISHARE_API_BASE: process.env.ISHARE_API_BASE,
    ISHARE_API_KEY: process.env.ISHARE_API_KEY,
    COUNTERPARTY_ADDRESS: process.env.COUNTERPARTY_ADDRESS,
    COUNTERPARTY_ID: process.env.COUNTERPARTY_ID,
  });

  if (!parsed.success) {
    const formatted = parsed.error.format();
    throw new Error(
      `Invalid server environment variables. Please check your configuration. Details: ${JSON.stringify(formatted)}`,
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

// Export as a getter to enable lazy loading
export const serverEnv = new Proxy({} as z.infer<typeof envSchema>, {
  get(_target, prop) {
    const env = getServerEnv();
    return env[prop as keyof typeof env];
  },
});

