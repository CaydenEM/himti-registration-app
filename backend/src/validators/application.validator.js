const { z } = require('zod');

const httpUrl = z.string().url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === 'http:' || protocol === 'https:';
}, 'URL must use http:// or https://');
const optionalUrl = httpUrl.optional().nullable().or(z.literal(''));

const applicationFields = {
  divisionId: z.string().uuid('First division ID must be a valid UUID'),
  reasonForJoining: z.string().min(10).max(1000),
  divisionId2: z.string().uuid('Second division ID must be a valid UUID'),
  reasonForJoining2: z.string().min(10).max(1000),
  divisionId3: z.string().uuid('Third division ID must be a valid UUID'),
  reasonForJoining3: z.string().min(10).max(1000),
  gpa: z.number().min(0).max(4),
  lineId: z.string().trim().min(1).max(100),
  motivation: z.string().min(10).max(1000),
  relevantSkills: z.string().min(3).max(1000),
  organizationalExperience: z.string().max(1000).optional().nullable(),
  portfolioUrl: optionalUrl,
  cvUrl: httpUrl,
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  commitmentLetterUrl: httpUrl,
  additionalNotes: z.string().max(1000).optional().nullable(),
};

const distinctDivisions = (data) => {
  const divisionIds = [data.divisionId, data.divisionId2, data.divisionId3].filter(Boolean);
  return new Set(divisionIds).size === divisionIds.length;
};

const submitApplicationSchema = z.object({
  body: z.object({
    ...applicationFields,
    timeCommitmentAgreed: z.boolean().refine(val => val === true, {
      message: "You must agree to the time commitment"
    }),
  }).refine(distinctDivisions, {
    message: 'Division priorities must be different.',
    path: ['divisionId3'],
  }),
});

const updateApplicationSchema = z.object({
  body: z.object({
    ...Object.fromEntries(
      Object.entries(applicationFields).map(([key, schema]) => [key, schema.optional()])
    ),
  }),
});

module.exports = {
  submitApplicationSchema,
  updateApplicationSchema,
};
