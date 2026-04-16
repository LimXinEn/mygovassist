import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const upload = multer({ dest: "uploads/" });
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const buildPath = path.join(__dirname, "build");
console.log("buildPath =", buildPath);

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const REQUIRED_DOCS = {
  driving_license: [
    "Identity Card",
    "Learner's Driving License / Probationary Driving License",
    "Passport Photo",
  ],
  passport_application: [
    "Passport",
    "Identity Card",
    "Passport Photo",
    "Birth Certificate",
  ],
  ic_replacement: ["Identity Card", "Replacement Photo"],
};

function safeJsonParse(text, fallback = null) {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
}

function normalizeDocType(result, manualTag) {
  if (manualTag && manualTag !== "Auto Detect") {
    return manualTag;
  }

  const detected = (result.detectedDocumentType || "").toLowerCase();

  if (result.isPassportPhoto) return "Passport Photo";
  if (result.isReplacementPhoto) return "Replacement Photo";

  if (
    detected.includes("identity") ||
    detected.includes("mykad") ||
    detected.includes("kad pengenalan")
  ) {
    return "Identity Card";
  }

  if (detected.includes("passport")) {
    return "Passport";
  }

  if (
    detected.includes("learner") ||
    detected.includes("probationary") ||
    detected.includes("driving license") ||
    detected.includes("driving licence") ||
    detected.includes("ldl") ||
    detected.includes("pdl")
  ) {
    return "Learner's Driving License / Probationary Driving License";
  }

  return "Unknown";
}

function getFallbackExtraction({
  fileName,
  manualTag,
  applicationType,
}) {
  const fallbackType =
    manualTag && manualTag !== "Auto Detect" ? manualTag : "Identity Card";

  return {
    fileName,
    manualTag,
    detectedDocumentType: fallbackType,
    fullName: "DEMO USER",
    icNumber:
      fallbackType === "Identity Card" ? "000000-00-0000" : "",
    passportNumber:
      fallbackType === "Passport" ? "A00000000" : "",
    address: "Demo Address",
    dateOfBirth: "2000-01-01",
    nationality: "Malaysian",
    placeOfBirth: "Kuala Lumpur",
    expiryDate: "",
    gender: "Female",
    isPassportPhoto: fallbackType === "Passport Photo",
    isReplacementPhoto: fallbackType === "Replacement Photo",
    confidence: 0,
    summary: `Demo extraction result for ${applicationType}.`,
    demo: true,
  };
}

function getFallbackSupportAnswer({
  question,
  applicationType,
  missingDocs,
}) {
  const q = (question || "").toLowerCase();

  if (q.includes("driving")) {
    return `For a driving license application, you typically need Identity Card, Learner's Driving License / Probationary Driving License, and Passport Photo. Missing documents: ${
      missingDocs.join(", ") || "None"
    }. Please upload the missing documents before proceeding.`;
  }

  if (q.includes("passport")) {
    return `For a passport application, you typically need Passport, Identity Card, Passport Photo, and Birth Certificate when required. Missing documents: ${
      missingDocs.join(", ") || "None"
    }. Please upload the required documents before continuing.`;
  }

  if (q.includes("ic") || q.includes("identity")) {
    return `For IC replacement or renewal, you typically need Identity Card and Replacement Photo. Missing documents: ${
      missingDocs.join(", ") || "None"
    }. Please upload the missing document first.`;
  }

  return `Current application type: ${applicationType}. Missing documents: ${
    missingDocs.join(", ") || "None"
  }. Please upload all required files and then proceed to the auto-fill form.`;
}

async function askGeminiForExtraction({
  base64Data,
  mimeType,
  fileName,
  manualTag,
  applicationType,
}) {
  const prompt = `
You are an official Malaysian government document extraction assistant.

Task:
1. Inspect the uploaded file.
2. Detect whether it is one of these:
   - Identity Card
   - Passport
   - Passport Photo
   - Replacement Photo
   - Learner's Driving License / Probationary Driving License
   - Other / Unknown
3. Extract as many fields as possible.
4. Return ONLY valid JSON.
5. Do not wrap in markdown.

Context:
- Application type: ${applicationType}
- Manual tag from user: ${manualTag || "Auto Detect"}
- File name: ${fileName}

Return this exact JSON shape:
{
  "detectedDocumentType": "Identity Card | Passport | Passport Photo | Replacement Photo | Learner's Driving License / Probationary Driving License | Unknown",
  "fullName": null,
  "icNumber": null,
  "passportNumber": null,
  "address": null,
  "dateOfBirth": null,
  "nationality": null,
  "placeOfBirth": null,
  "expiryDate": null,
  "gender": null,
  "isPassportPhoto": false,
  "isReplacementPhoto": false,
  "confidence": 0,
  "summary": null
}

Rules:
- Use null when unknown.
- confidence must be a number from 0 to 100.
- If the file is a plain face photo suitable for passport use, set isPassportPhoto true.
- If the file looks like a replacement photo for IC renewal/replacement, set isReplacementPhoto true.
- If manualTag is provided and clearly indicates document type, use it as strong guidance.
- Extract text carefully from Malaysian documents when visible.
`;

  let response;

  for (let i = 0; i < 3; i += 1) {
    try {
      console.log(`Calling Gemini extraction attempt: ${i + 1}`);

      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
      });

      break;
    } catch (error) {
      console.error(`Extraction retry ${i + 1} failed:`, error.message);

      if (i === 2) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  const text = response?.text?.trim() || "";
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  const parsed = safeJsonParse(cleaned);

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Gemini returned invalid JSON for extraction.");
  }

  return parsed;
}

async function askGeminiForSupport({
  question,
  applicationType,
  uploadedDocs,
  missingDocs,
}) {
  const prompt = `
You are MyGovAssist Customer Service AI for Malaysian government application support.

IMPORTANT:
- Always answer the user's question FIRST.
- Do NOT change topic based on applicationType unless the user asked about it.
- Use applicationType only as supporting context.
- If the question is about passport, answer passport even if current applicationType is different.
- If the question is about driving license, answer driving license.
- If the question is about IC replacement, answer IC replacement.
- Keep answers accurate to Malaysian government processes.
- Align the answer with the app's required document logic when possible.

User question:
${question}

Current context:
- Application type: ${applicationType}
- Uploaded documents: ${uploadedDocs.join(", ") || "None"}
- Missing documents: ${missingDocs.join(", ") || "None"}

Instructions:
- Give a short, clear, practical answer.
- Be friendly and specific.
- Mention next step when useful.
- Do not use markdown.
- Keep it under 120 words.
`;

  try {
    let response;

    for (let i = 0; i < 3; i += 1) {
      try {
        console.log(`Calling Gemini support attempt: ${i + 1}`);

        response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
        });

        break;
      } catch (error) {
        console.error(`Support retry ${i + 1} failed:`, error.message);

        if (i === 2) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    return response?.text?.trim() || "No response from AI.";
  } catch (error) {
    console.error("Support AI error:", error);
    return getFallbackSupportAnswer({
      question,
      applicationType,
      missingDocs,
    });
  }
}

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/api/support", async (req, res) => {
  try {
    const {
      question,
      applicationType = "driving_license",
      uploadedDocs = [],
      missingDocs = [],
    } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required." });
    }

    const answer = await askGeminiForSupport({
      question,
      applicationType,
      uploadedDocs,
      missingDocs,
    });

    return res.json({ answer });
  } catch (error) {
    console.error("Support route error:", error);
    return res.status(500).json({ error: "Support AI failed." });
  }
});

app.post("/api/extract", upload.array("documents", 10), async (req, res) => {
  const uploadedFiles = req.files || [];

  try {
    if (!uploadedFiles.length) {
      return res.status(400).json({ error: "No files uploaded." });
    }

    const applicationType = req.body.applicationType || "driving_license";
    const manualTags = safeJsonParse(req.body.manualTags, []);

    const results = [];

    for (let i = 0; i < uploadedFiles.length; i += 1) {
      const file = uploadedFiles[i];
      const manualTag = manualTags[i] || "Auto Detect";

      try {
        const buffer = await fsp.readFile(file.path);
        const base64Data = buffer.toString("base64");

        const extracted = await askGeminiForExtraction({
          base64Data,
          mimeType: file.mimetype,
          fileName: file.originalname,
          manualTag,
          applicationType,
        });

        const normalizedType = normalizeDocType(extracted, manualTag);

        results.push({
          fileName: file.originalname,
          manualTag,
          detectedDocumentType: normalizedType,
          fullName: extracted.fullName ?? "",
          icNumber: extracted.icNumber ?? "",
          passportNumber: extracted.passportNumber ?? "",
          address: extracted.address ?? "",
          dateOfBirth: extracted.dateOfBirth ?? "",
          nationality: extracted.nationality ?? "",
          placeOfBirth: extracted.placeOfBirth ?? "",
          expiryDate: extracted.expiryDate ?? "",
          gender: extracted.gender ?? "",
          isPassportPhoto: Boolean(
            manualTag === "Passport Photo" || extracted.isPassportPhoto
          ),
          isReplacementPhoto: Boolean(
            manualTag === "Replacement Photo" || extracted.isReplacementPhoto
          ),
          confidence: Number(extracted.confidence || 0),
          summary: extracted.summary ?? "",
          demo: false,
        });
      } catch (error) {
        console.error("Extraction AI error:", error);

        results.push(
          getFallbackExtraction({
            fileName: file.originalname,
            manualTag,
            applicationType,
          })
        );
      }
    }

    const finalUploadedDocs = [
      ...new Set(results.map((r) => r.detectedDocumentType).filter(Boolean)),
    ];

    const requiredDocs = REQUIRED_DOCS[applicationType] || [];
    const missingDocs = requiredDocs.filter(
      (doc) => !finalUploadedDocs.includes(doc)
    );

    return res.json({
      mode: results.some((r) => r.demo) ? "fallback" : "live",
      results,
      uploadedDocs: finalUploadedDocs,
      missingDocs,
    });
  } catch (error) {
    console.error("Extract route error:", error);
    return res.status(500).json({ error: "Document extraction failed." });
  } finally {
    await Promise.allSettled(
      uploadedFiles.map(async (file) => {
        try {
          await fsp.unlink(file.path);
        } catch {}
      })
    );
  }
});

if (
  fs.existsSync(buildPath) &&
  fs.existsSync(path.join(buildPath, "index.html"))
) {
  app.use(express.static(buildPath));

  app.use((req, res, next) => {
  if (
    req.path.startsWith("/api") ||
    req.path.startsWith("/health") ||
    req.path.startsWith("/static")
  ) {
    return next();
  }

  res.sendFile(path.join(buildPath, "index.html"));
});
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});