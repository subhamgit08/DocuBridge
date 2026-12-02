import { z } from "zod";

export const documentSchema = z.object({
  document: z.object({
    companyName: z.string().min(1).max(150),
    title: z.string().min(1).max(150),
    subtitle: z.string().max(200).optional(),
    footerText: z.string().max(300).optional()
  }),

  data: z.array(
    z.object({
      key: z.string().min(1).max(200),
      value: z.union([
        z.string(),
        z.number(),
        z.boolean()
      ]).transform(String)
    })
  ).min(1).max(500)
});
