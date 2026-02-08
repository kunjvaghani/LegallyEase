import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export interface RedFlag {
    quote: string;
    explanation: string;
    severity: "high" | "medium";
}

export interface ContractAnalysis {
    score: number;
    summary: string;
    red_flags: RedFlag[];
}

const LEGAL_AUDITOR_PROMPT = `You are an expert legal analyst specializing in consumer protection and contract law. 

Your task is to analyze legal documents (Terms of Service, Privacy Policies, Rental Agreements, etc.) and identify clauses that may be risky, predatory, or disadvantageous to the average consumer.

Focus on identifying:
- Arbitration clauses that waive jury trial rights
- Broad liability waivers
- Unrestricted data collection or sharing practices
- Unilateral modification rights
- Automatic renewals with harsh cancellation terms
- Indemnification clauses that shift all risk to the user
- Class action waivers
- Excessive damages or penalty clauses

For each analysis, provide:
1. A risk score from 0-100 (0 = completely safe, 100 = extremely risky)
2. A brief summary of the main concerns (2-3 sentences)
3. A list of specific red flags with:
   - The exact quote from the document
   - A plain English explanation of why it's problematic
   - Severity level (high or medium)

Return ONLY valid JSON with this exact structure:
{
  "score": <number 0-100>,
  "summary": "<string>",
  "red_flags": [
    {
      "quote": "<exact text from document>",
      "explanation": "<plain English explanation>",
      "severity": "high" | "medium"
    }
  ]
}

Do not include any text outside the JSON structure.`;

export async function analyzeContract(text: string): Promise<ContractAnalysis> {
    try {
        // Verify API key is loaded
        if (!process.env.GEMINI_API_KEY) {
            throw new Error("GEMINI_API_KEY is not configured in environment variables");
        }

        // Try with the updated SDK initialization
        const model = genAI.getGenerativeModel({
            model: "gemini-3-flash-preview",
        });

        const result = await model.generateContent(
            LEGAL_AUDITOR_PROMPT + `\n\nAnalyze the following legal text:\n\n${text}`
        );

        const response = result.response;
        const analysisText = response.text();

        // Extract JSON from response (remove code blocks if present)
        let jsonText = analysisText.trim();
        if (jsonText.startsWith("```json")) {
            jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "");
        } else if (jsonText.startsWith("```")) {
            jsonText = jsonText.replace(/```\n?/g, "");
        }

        const analysis: ContractAnalysis = JSON.parse(jsonText);

        // Validate the response structure
        if (
            typeof analysis.score !== "number" ||
            typeof analysis.summary !== "string" ||
            !Array.isArray(analysis.red_flags)
        ) {
            throw new Error("Invalid response structure from AI");
        }

        // Ensure score is within bounds
        analysis.score = Math.max(0, Math.min(100, analysis.score));

        return analysis;
    } catch (error) {
        console.error("Gemini API error:", error);

        // Provide more detailed error information
        if (error instanceof Error) {
            console.error("Error details:", {
                message: error.message,
                stack: error.stack,
            });
        }

        throw new Error(
            `Failed to analyze contract: ${error instanceof Error ? error.message : "Unknown error"}`
        );
    }
}
