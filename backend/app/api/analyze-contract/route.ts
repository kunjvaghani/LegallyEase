import { NextRequest, NextResponse } from "next/server";
import { analyzeContract } from "@/app/lib/ai/gemini";
import { analyzeMock } from "@/app/lib/ai/mock";

// Toggle this to use mock analyzer for testing
const USE_MOCK = false;

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { text } = body;

        // Validation
        if (!text || typeof text !== "string") {
            return NextResponse.json(
                { error: "Text field is required and must be a string" },
                { status: 400 }
            );
        }

        if (text.length < 50) {
            return NextResponse.json(
                { error: "Text is too short. Please provide at least 50 characters of legal text." },
                { status: 400 }
            );
        }

        if (text.length > 50000) {
            return NextResponse.json(
                { error: "Text is too long. Maximum 50,000 characters allowed." },
                { status: 400 }
            );
        }

        // Analyze the contract
        const analysis = USE_MOCK
            ? await analyzeMock(text)
            : await analyzeContract(text);

        // Return response with CORS headers for extension
        return NextResponse.json(analysis, {
            status: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type",
            },
        });
    } catch (error) {
        console.error("API Error:", error);
        return NextResponse.json(
            {
                error: "Failed to analyze contract",
                details: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 }
        );
    }
}

// Handle preflight OPTIONS request for CORS
export async function OPTIONS() {
    return NextResponse.json(
        {},
        {
            status: 200,
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type",
            },
        }
    );
}
