import Groq from "groq-sdk";
import { NewsPost, Fact, VerificationResult } from "../types";

const groqApiKey = (import.meta.env.VITE_GROQ_API_KEY as string) || (process.env.GROQ_API_KEY || "");

let client: Groq | null = null;
if (groqApiKey) {
  client = new Groq({ apiKey: groqApiKey, dangerouslyAllowBrowser: true });
  console.log("Groq initialized with API key.");
} else {
  console.warn("Groq API key is not set. AI features will be disabled. Set VITE_GROQ_API_KEY in .env.");
}

const ensureClient = () => {
  if (!client) throw new Error("Groq API key is not configured. AI calls are disabled.");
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

/**
 * Helper to handle Groq API calls with exponential backoff for rate limit errors.
 */
async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const isRateLimit = error?.message?.includes("429") || error?.status === 429 || error?.code === "rate_limit_exceeded";
    if (isRateLimit && retries > 0) {
      console.warn(`[GROQ] Rate limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return withRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

/**
 * Step 1: Optimization - Strip fluff and extract core factual claims.
 * This is crucial for high throughput as it reduces the tokens sent to the verification step.
 */
export async function optimizePost(post: NewsPost): Promise<string[]> {
  ensureClient();
  try {
    const response = await withRetry(() => client!.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: "Extract only the core factual claims from this news post. Remove all conversational fluff, hashtags, and emotional language. Translate to English if necessary. Return as a JSON array of strings."
        },
        {
          role: "user",
          content: `Post: "${post.content}"`
        }
      ]
    }));

    const content = response.choices[0]?.message?.content;
    if (!content) return [];

    const parsed = parseJSONResponse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Optimization error:", error);
    return [];
  }
}

/**
 * Step 2: Verification - Cross-reference claims against verified facts.
 */
export async function verifyClaims(
  post: NewsPost,
  claims: string[],
  facts: Fact[]
): Promise<VerificationResult> {
  ensureClient();
  const factContext = facts.map(f => f.claim).join("\n");

  try {
    const response = await withRetry(() => client!.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are a professional fact-checker specializing in Indian news and regional languages.
      
      INSTRUCTIONS:
      1. Support all Indian languages for the input claims.
      2. ALWAYS provide your reasoning and matched facts in English.
      3. Cross-reference the claims against the internal database.
      4. Determine if any claim is misinformation.
      5. Provide a confidence score (0.0 to 1.0).
      6. List the specific facts that matched.
      
      Return a JSON object with keys: isMisinformation (boolean), confidence (number), reasoning (string), matchedFacts (array of strings).`
        },
        {
          role: "user",
          content: `Claims to verify:
      ${claims.map((c, i) => `${i + 1}. ${c}`).join("\n")}
      
      Internal Verified Facts Database (Check these first):
      ${factContext}`
        }
      ]
    }));

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("No response from Groq");

    const result = parseJSONResponse(content);
    
    return {
      postId: post.id,
      isMisinformation: result.isMisinformation || false,
      confidence: result.confidence || 0,
      reasoning: result.reasoning || "Unable to verify",
      originalClaims: [post.content],
      optimizedClaims: claims,
      matchedFacts: result.matchedFacts || [],
      sources: [],
    };
  } catch (error) {
    console.error("Verification error:", error);
    return {
      postId: post.id,
      isMisinformation: false,
      confidence: 0,
      reasoning: "Error during verification pipeline.",
      originalClaims: [post.content],
      optimizedClaims: claims,
      matchedFacts: [],
      sources: [],
    };
  }
}

/**
 * AI Chat Assistant with history support.
 */
export async function chatWithAI(message: string, history: {role: 'user' | 'model', parts: {text: string}[]}[], contextPost?: NewsPost) {
  ensureClient();
  try {
    // Convert Gemini history format to Groq format
    const messages: Groq.Chat.CompletionMessageParam[] = [
      {
        role: "system",
        content: `You are an expert AI Fact-Checker for Indian news. 
        ${contextPost ? `You are currently discussing this specific news item: "${contextPost.content}" from ${contextPost.source}.` : ""}
        Your goal is to provide accurate, evidence-based information. 
        
        CRITICAL INSTRUCTIONS:
        1. Support all Indian languages (Hindi, Tamil, Telugu, Bengali, Marathi, etc.) for user input.
        2. ALWAYS provide your response in English, regardless of the language used by the user.
        3. Be helpful, professional, and objective.
        4. Cite sources when possible (mention fact-checking organizations like Alt News, Boom Live, Factly, etc.).`
      }
    ];

    // Add history
    for (const h of history) {
      messages.push({
        role: h.role === 'model' ? 'assistant' : 'user',
        content: h.parts.map(p => p.text).join(' ')
      });
    }

    // Add current message
    messages.push({
      role: "user",
      content: message
    });

    const response = await withRetry(() => client!.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: messages
    }));

    const text = response.choices[0]?.message?.content || "I'm sorry, I couldn't process that request.";

    return {
      text: text,
      sources: [],
      result: {
        isMisinformation: text.toLowerCase().includes("misinformation") || text.toLowerCase().includes("false"),
        confidence: 0.8,
        explanation: text,
        matchedFacts: []
      }
    };
  } catch (error) {
    console.error("Chat error:", error);
    return {
      text: "I encountered an error while trying to find information. Please try again later.",
      sources: []
    };
  }
}
