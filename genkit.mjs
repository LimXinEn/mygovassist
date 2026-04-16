import { genkit, z } from "genkit";
import { googleAI } from "@genkit-ai/google-genai";

export const ai = genkit({
  plugins: [googleAI({ apiKey: process.env.GEMINI_API_KEY })],
});

const outputSchema = z.object({
  documentType: z.string().nullable(),
  fullName: z.string().nullable(),
  icNumber: z.string().nullable(),
  passportNumber: z.string().nullable(),
  address: z.string().nullable(),
  dateOfBirth: z.string().nullable(),
  nationality: z.string().nullable(),
  placeOfBirth: z.string().nullable(),
  expiryDate: z.string().nullable(),
  gender: z.string().nullable(),
});

export const extractDocumentFlow = ai.defineFlow(
  {
    name: "extractDocumentFlow",
    inputSchema: z.object({
      applicationType: z.string(),
      mimeType: z.string(),
      base64Data: z.string(),
    }),
    outputSchema,
  },
  async ({ applicationType, mimeType, base64Data }) => {
    const prompt = `
You are an AI document parser for government application workflows.

Application type: ${applicationType}

First identify the document type.

If document is Identity Card, extract:
- documentType
- fullName
- icNumber
- address
- dateOfBirth
- nationality
- gender

If document is Passport, extract:
- documentType
- fullName
- passportNumber
- nationality
- dateOfBirth
- placeOfBirth
- expiryDate
- gender

Rules:
- Return valid JSON only
- If a field is missing, use null
- Do not guess
`;

    const response = await ai.generate({
      model: googleAI.model("gemini-2.5-flash"),
      messages: [
        {
          role: "user",
          content: [
            {
              media: {
                url: `data:${mimeType};base64,${base64Data}`,
              },
            },
            { text: prompt },
          ],
        },
      ],
      output: {
        schema: outputSchema,
      },
    });

    return response.output;
  }
);