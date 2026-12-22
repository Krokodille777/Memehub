import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT : z.coerce.number().default(3000),
    DATABASE_URL : z.string().url(),
    REDIS_URL : z.string().url(),
    SESSION_SECRET : z.string().min(32),
    WEB_ORIGIN : z.string().url(),
})



const result = envSchema.safeParse(process.env);
if (!result.success) {
    console.error("Invalid environment variables: \n", z.prettifyError(result.error));
    process.exit(1);
};


export const env =result.data;
