import { z } from "zod";

export const ProjectSchema = z.object({
  projectId: z.string(),
  name: z.string(),
  rootPath: z.string(),
  hasGit: z.boolean(),
});

export const TimelineEventSchema = z.object({
  eventId: z.string(),
  ts: z.string(),
  agent: z.string(),
  type: z.enum(["chat", "spawn", "complete", "error"]),
  errorPreview: z.string().nullable().optional(),
  detailRef: z.string().nullable().optional(),
});
