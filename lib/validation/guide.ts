import { z } from "zod";

export const createGuideSchema = z.object({
  title: z.string().min(5).max(200),
  summary: z.string().min(10).max(500),
  body: z.string().min(50),
  materialsNeeded: z.string().optional(),
  hierarchyId: z.string().cuid(),
  levelId: z.string().cuid(),
});

export const updateGuideSchema = z.object({
  title: z.string().min(5).max(200),
  summary: z.string().min(10).max(500),
  body: z.string().min(50),
  materialsNeeded: z.string().optional(),
  changeNote: z.string().min(5).max(300).optional(),
});

export const createSubjectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(60),
  name: z.string().min(2).max(100),
  description: z.string().optional(),
});

export const createHierarchySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(80),
  name: z.string().min(2).max(100),
  description: z.string().optional(),
  subjectId: z.string().cuid(),
});

export const createLevelSchema = z.object({
  levelNumber: z.number().int().min(1).max(100),
  name: z.string().max(100).optional(),
  description: z.string().optional(),
  reviewWindowHours: z.number().int().min(1).max(720).default(72),
  downvoteThreshold: z.number().int().min(3).max(1000).default(10),
});
