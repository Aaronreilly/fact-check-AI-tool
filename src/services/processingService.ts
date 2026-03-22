import { NewsPost } from "../types";

/**
 * 1. Pre-Processing Layer (Text Optimization & Fluff Removal)
 */

export function removeURLs(text: string): string {
  return text.replace(/https?:\/\/\S+/g, "");
}

export function cleanText(text: string): string {
  // Remove HTML tags
  let cleaned = text.replace(/<\/?[^>]+(>|$)/g, "");
  
  // Remove noise (symbols, links, excessive whitespace)
  cleaned = cleaned.replace(/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]+/g, " ");
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  
  // Remove common fluff/noise words
  const fluff = ["CLICK HERE", "READ MORE", "WATCH NOW", "SHOCKING", "MUST SEE", "BREAKING NEWS", "EXCLUSIVE", "JUST IN"];
  fluff.forEach(f => {
    const regex = new RegExp(f, "gi");
    cleaned = cleaned.replace(regex, "");
  });

  return cleaned.trim();
}

/**
 * 2. Claim Extraction & Relevance Filter
 */

export function extractClaim(title: string, description: string): string {
  // Combine title and description for context
  const combined = `${title}. ${description}`;
  const cleaned = cleanText(removeURLs(combined));
  
  // If the text is short, just return it. Otherwise, take a larger chunk.
  if (cleaned.length < 300) return cleaned;
  
  const sentences = cleaned.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 10);
  if (sentences.length > 0) {
    // Take more sentences for better context
    return sentences.slice(0, 4).join(". ") + ".";
  }
  return cleaned.substring(0, 300) + "...";
}

export function isRelevantClaim(text: string): boolean {
  // User wants all news, so we only filter out extremely short or empty content
  return text.length > 10;
}

/**
 * 3. Deduplication Layer (with Frequency Count)
 */

const MAX_HASHES = 5000;
let postHashes = new Map<string, number>(); // Map of hash to frequency
let hashOrder: string[] = []; // Order of insertion for sliding window

export function clearHashes() {
  postHashes = new Map<string, number>();
  hashOrder = [];
}

function generateHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString();
}

export function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export function compareSimilarity(text1: string, text2: string): number {
  const s1 = new Set(text1.split(" "));
  const s2 = new Set(text2.split(" "));
  const intersection = new Set([...s1].filter(x => s2.has(x)));
  const union = new Set([...s1, ...s2]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

export function detectDuplicatePost(newPostContent: string, existingPosts: NewsPost[]): { isDuplicate: boolean, frequency: number } {
  const normalized = normalizeText(newPostContent);
  const hash = generateHash(normalized);
  
  // Check exact hash
  if (postHashes.has(hash)) {
    const freq = (postHashes.get(hash) || 0) + 1;
    postHashes.set(hash, freq);
    return { isDuplicate: true, frequency: freq };
  }

  // Check similarity > 85%
  const recentPosts = existingPosts.slice(0, 100);
  for (const post of recentPosts) {
    if (compareSimilarity(normalized, normalizeText(post.content)) > 0.85) {
      const freq = (post.frequency || 1) + 1;
      // Update the frequency in the hash map for this content too
      const existingHash = generateHash(normalizeText(post.content));
      postHashes.set(existingHash, freq);
      return { isDuplicate: true, frequency: freq };
    }
  }

  // Add to sliding window
  postHashes.set(hash, 1);
  hashOrder.push(hash);
  if (hashOrder.length > MAX_HASHES) {
    const oldestHash = hashOrder.shift();
    if (oldestHash) postHashes.delete(oldestHash);
  }

  return { isDuplicate: false, frequency: 1 };
}

/**
 * Main Pipe Optimization Method
 */
export async function optimizePipe(posts: NewsPost[], existingPosts: NewsPost[] = []): Promise<NewsPost[]> {
  if (!posts || posts.length === 0) return [];
  
  const optimized: NewsPost[] = [];
  
  for (const post of posts) {
    try {
      // 1. Claim Extraction & Fluff Removal
      const title = post.metadata?.originalTitle || post.content;
      const desc = post.metadata?.originalDescription || "";
      const claim = extractClaim(title, desc);
      
      // 2. Relevance Filter
      if (!isRelevantClaim(claim)) continue;
      
      // 3. Deduplication & Frequency
      const { isDuplicate, frequency } = detectDuplicatePost(claim, [...existingPosts, ...optimized]);
      
      if (isDuplicate) {
        // Find the existing post and update its frequency
        const existing = [...existingPosts, ...optimized].find(p => compareSimilarity(normalizeText(p.content), normalizeText(claim)) > 0.85);
        if (existing) {
          existing.frequency = frequency;
        }
        continue;
      }

      // 4. Priority Scoring
      let priority = 1;
      const source = post.source.toLowerCase();
      if (source.includes("hindu") || source.includes("ndtv") || source.includes("reuters")) {
        priority = 4;
      } else if (source.includes("google")) {
        priority = 3;
      }
      
      const enrichedPost: NewsPost = {
        ...post,
        content: claim, // Use the extracted claim
        frequency,
        metadata: {
          ...post.metadata,
          priority: Math.min(5, priority)
        }
      };

      optimized.push(enrichedPost);
    } catch (error) {
      console.error("Error optimizing post:", post.id || "unknown", error);
      continue; // Skip this post and continue with the next one
    }
  }
  
  return optimized;
}
