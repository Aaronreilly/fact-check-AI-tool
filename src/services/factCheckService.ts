import { NewsPost, VerificationResult } from "../types";
import Groq from "groq-sdk";
import { cleanText } from "./processingService";

const apiKey = (import.meta.env.VITE_GROQ_API_KEY as string) || process.env.GROQ_API_KEY || "";

let client: Groq | null = null;
if (apiKey) {
  client = new Groq({ apiKey, dangerouslyAllowBrowser: true });
  console.log("Groq API initialized in factCheckService.");
} else {
  console.warn("Groq API key not provided. Groq features are disabled in factCheckService.");
}

const ensureClient = () => {
  if (!client) throw new Error("Groq API key is not configured. Set VITE_GROQ_API_KEY in .env.");
};

/**
 * Helper function to extract JSON from markdown code blocks or plain JSON
 */
function parseJSONResponse(content: string): any {
  try {
    // Try direct parsing first
    return JSON.parse(content);
  } catch (e) {
    // If that fails, try to extract JSON from markdown code blocks
    const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch && jsonMatch[1]) {
      try {
        return JSON.parse(jsonMatch[1].trim());
      } catch (innerError) {
        console.error("Failed to parse extracted JSON:", innerError);
        throw e;
      }
    }
    throw e;
  }
}

export async function extractClaim(text: string): Promise<string> {
  try {
    if (!client) {
      console.warn("Skipping claim extraction because OpenAI API is not configured.");
      return text;
    }

    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: "You are a claim extraction expert. Extract concise, factual claims."
        },
        {
          role: "user",
          content: `Extract the single most important factual claim from this news snippet. If there are multiple, pick the one most likely to be misinformation. Return ONLY the claim string.\n\nSnippet: ${text}`
        }
      ]
    });

    return response.choices[0].message.content?.trim() || text;
  } catch (error) {
    console.error("Error extracting claim:", error);
    return text;
  }
}

export async function verifyClaim(post: NewsPost, factChecks: NewsPost[]): Promise<NewsPost> {
  const claim = post.content;
  let potentialMatches: NewsPost[] = [];

  // 1. Simple Keyword Match (Fast) - Only if we have local fact checks
  if (factChecks.length > 0) {
    const claimWords = claim.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    potentialMatches = factChecks.filter(fc => {
      const fcContent = fc.content.toLowerCase();
      const matchCount = claimWords.filter(word => fcContent.includes(word)).length;
      return matchCount >= 3; // At least 3 significant words match
    });
  }

  // 2. Intelligent Comparison (OpenAI)
  if (!client) {
    console.warn("Skipping OpenAI verification because API key is not configured.");
    return { ...post, status: 'TRUE', explanation: "No AI verification available; local keyword matching only." };
  }

  try {
    const response = await client.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: `You are a professional fact-checker. Verify this CLAIM.
      
CLAIM: ${claim}
      
${potentialMatches.length > 0 ? `
INTERNAL FACT-CHECKS (Check these first):
${potentialMatches.map((fc, i) => `${i+1}. [Source: ${fc.source}] ${fc.content} (URL: ${fc.link || 'N/A'})`).join('\n')}
` : 'No internal fact-checks available for this specific claim.'}

INSTRUCTIONS:
1. If internal fact-checks are provided, see if they confirm or refute the claim.
2. Use your knowledge to find the most recent and official information to verify the claim, especially if internal checks are missing or inconclusive.
3. Look for reports from official government portals (like PIB), reputable news agencies, or established fact-checking organizations.
4. Determine a verdict: TRUE (verified), or FALSE (misinformation, conflicting reports, or not enough info).

Return a JSON object with:
{
  "verdict": "TRUE" | "FALSE",
  "confidence": number (0-1),
  "explanation": string (detailed reasoning with sources),
  "matchedSource": string (name of the primary source found),
  "matchedUrl": string (URL of the primary source found)
}`
        }
      ]
    });

    const result = parseJSONResponse(response.choices[0].message.content || "{}");
    
    return {
      ...post,
      status: result.verdict === 'TRUE' ? 'TRUE' : 'FALSE',
      confidence: result.confidence || 0.5,
      explanation: result.explanation,
      metadata: {
        ...post.metadata,
        factCheckSource: result.matchedSource,
        factCheckUrl: result.matchedUrl
      }
    };
  } catch (error) {
    console.error("Error verifying claim with Groq:", error);
    return { ...post, status: 'FALSE', explanation: "Verification failed due to a technical error." };
  }
}
