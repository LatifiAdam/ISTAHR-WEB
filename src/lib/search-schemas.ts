import { z } from "zod";

export const labSearchSchema = z.object({
  q: z.string().default("").catch(""),
  difficulty: z.string().default("all").catch("all"),
});