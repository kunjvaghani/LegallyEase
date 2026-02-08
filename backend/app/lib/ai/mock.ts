// Backup: Mock analyzer for testing (no API needed)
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

export async function analyzeMock(text: string): Promise<ContractAnalysis> {
    // Simple keyword-based mock analysis for testing
    const riskKeywords = {
        high: [
            "arbitration",
            "waive",
            "class action",
            "jury trial",
            "indemnify",
            "at our sole discretion",
        ],
        medium: [
            "modify",
            "change",
            "without notice",
            "terminate",
            "suspend",
            "automatic renewal",
        ],
    };

    const foundFlags: RedFlag[] = [];
    let score = 30; // Base score

    // Search for high severity keywords
    riskKeywords.high.forEach((keyword) => {
        if (text.toLowerCase().includes(keyword.toLowerCase())) {
            score += 15;
            const context = extractContext(text, keyword);
            foundFlags.push({
                quote: context,
                explanation: `This clause contains "${keyword}" which may limit your legal rights.`,
                severity: "high",
            });
        }
    });

    // Search for medium severity keywords
    riskKeywords.medium.forEach((keyword) => {
        if (text.toLowerCase().includes(keyword.toLowerCase())) {
            score += 8;
            const context = extractContext(text, keyword);
            if (!foundFlags.find((f) => f.quote === context)) {
                foundFlags.push({
                    quote: context,
                    explanation: `This clause mentions "${keyword}" which could affect your agreement.`,
                    severity: "medium",
                });
            }
        }
    });

    score = Math.min(100, score);

    return {
        score,
        summary:
            foundFlags.length > 0
                ? `This document contains ${foundFlags.length} potentially concerning clause(s) including ${foundFlags.map((f) => f.severity).join(", ")} severity issues.`
                : "This document appears to have standard terms with minimal concerning clauses.",
        red_flags: foundFlags.slice(0, 5), // Limit to 5
    };
}

function extractContext(text: string, keyword: string): string {
    const lowerText = text.toLowerCase();
    const index = lowerText.indexOf(keyword.toLowerCase());

    if (index === -1) return keyword;

    // Extract ~100 chars around the keyword
    const start = Math.max(0, index - 50);
    const end = Math.min(text.length, index + keyword.length + 50);

    let context = text.substring(start, end).trim();

    // Clean up
    if (start > 0) context = "..." + context;
    if (end < text.length) context = context + "...";

    return context;
}
