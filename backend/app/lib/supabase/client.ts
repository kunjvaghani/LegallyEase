import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_PROJECT_KEY || "";
const supabaseKey = process.env.NEXT_PUBLIC_ANON_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseKey);

// Optional: Function to store analysis history
export async function saveAnalysisHistory(
    userId: string,
    contractText: string,
    analysis: any
) {
    const { data, error } = await supabase.from("analysis_history").insert({
        user_id: userId,
        contract_text: contractText,
        analysis_result: analysis,
        created_at: new Date().toISOString(),
    });

    if (error) {
        console.error("Error saving analysis:", error);
        throw error;
    }

    return data;
}
