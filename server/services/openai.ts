import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export interface TicketAnalysis {
  summary: string;
  keywords: string[];
  confidence: number;
  suggestions: string[];
  category: string;
  estimatedTime?: number;
}

export async function analyzeTicket(title: string, description: string): Promise<TicketAnalysis> {
  try {
    const prompt = `Analyze this hotel maintenance ticket and provide recommendations:

Title: ${title}
Description: ${description}

Please provide analysis in JSON format with:
- summary: brief analysis of the issue
- keywords: array of relevant keywords
- confidence: confidence score 0-1
- suggestions: array of troubleshooting steps
- category: IT/Engineering/Housekeeping/Reception/General
- estimatedTime: estimated resolution time in minutes

Respond with valid JSON only.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a hotel maintenance expert. Analyze tickets and provide actionable recommendations in JSON format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      summary: result.summary || "Analysis unavailable",
      keywords: result.keywords || [],
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      suggestions: result.suggestions || [],
      category: result.category || "General",
      estimatedTime: result.estimatedTime || null
    };
  } catch (error) {
    console.error("OpenAI analysis error:", error);
    throw new Error("AI analysis failed");
  }
}

export async function generateTroubleshootingSteps(keywords: string[], category: string): Promise<string[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a hotel maintenance expert. Generate step-by-step troubleshooting instructions."
        },
        {
          role: "user",
          content: `Generate troubleshooting steps for a ${category} issue with these keywords: ${keywords.join(", ")}. Respond with JSON array of steps.`
        }
      ],
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(response.choices[0].message.content || '{"steps": []}');
    return result.steps || [];
  } catch (error) {
    console.error("OpenAI troubleshooting error:", error);
    return ["Check basic connections", "Verify power supply", "Contact support if issue persists"];
  }
}
