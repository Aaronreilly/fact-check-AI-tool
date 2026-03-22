import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import dotenv from "dotenv";
import Parser from 'rss-parser';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = parseInt(process.env.PORT || '3000', 10);
  const parser = new Parser();

  const INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi'
  ];

  // In-memory buffers for collected data
  let postBuffer: any[] = [];
  let factCheckBuffer: any[] = [];
  
  // SSE Clients
  let sseClients: any[] = [];

  const broadcastPosts = (newPosts: any[]) => {
    const data = JSON.stringify(newPosts);
    sseClients.forEach(client => {
      client.res.write(`data: ${data}\n\n`);
    });
  };

  const NEWS_FEEDS = [
    // GENERAL INDIA
    { name: 'Google News India', category: 'National', language: 'English', url: 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en' },
    { name: 'The Hindu', category: 'National', language: 'English', url: 'https://www.thehindu.com/news/national/feeder/default.rss' },
    { name: 'Times of India', category: 'National', language: 'English', url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms' },
    { name: 'India Today', category: 'National', language: 'English', url: 'https://www.indiatoday.in/rss/1206578' },
    { name: 'NDTV Top Stories', category: 'National', language: 'English', url: 'https://www.ndtv.com/rss/top-stories' },
    
    // TAMIL
    { name: 'Google News Tamil', category: 'Regional', language: 'Tamil', url: 'https://news.google.com/rss?hl=ta&gl=IN&ceid=IN:ta' },
    { name: 'Daily Thanthi', category: 'Regional', language: 'Tamil', url: 'https://www.dailythanthi.com/rss/News/TamilNadu' },
    { name: 'Oneindia Tamil', category: 'Regional', language: 'Tamil', url: 'https://tamil.oneindia.com/rss/tamil-news-fb.xml' },
    { name: 'Dinamalar', category: 'Regional', language: 'Tamil', url: 'https://www.dinamalar.com/rss/main.asp' },
    { name: 'Vikatan', category: 'Regional', language: 'Tamil', url: 'https://www.vikatan.com/rss/news' },
    
    // HINDI
    { name: 'Google News Hindi', category: 'Regional', language: 'Hindi', url: 'https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi' },
    { name: 'NDTV Khabar', category: 'Regional', language: 'Hindi', url: 'https://khabar.ndtv.com/rss/top-stories' },
    { name: 'Dainik Bhaskar', category: 'Regional', language: 'Hindi', url: 'https://www.bhaskar.com/rss/1001' },
    { name: 'Jagran', category: 'Regional', language: 'Hindi', url: 'https://rss.jagran.com/rss/news/national.xml' },

    // TELUGU
    { name: 'Google News Telugu', category: 'Regional', language: 'Telugu', url: 'https://news.google.com/rss?hl=te&gl=IN&ceid=IN:te' },
    { name: 'Sakshi Telugu', category: 'Regional', language: 'Telugu', url: 'https://www.sakshi.com/rss/home.xml' },
    
    // MALAYALAM
    { name: 'Google News Malayalam', category: 'Regional', language: 'Malayalam', url: 'https://news.google.com/rss?hl=ml&gl=IN&ceid=IN:ml' },
    { name: 'Manorama Online', category: 'Regional', language: 'Malayalam', url: 'https://www.manoramaonline.com/rss/news/latest-news.xml' },

    // KANNADA
    { name: 'Google News Kannada', category: 'Regional', language: 'Kannada', url: 'https://news.google.com/rss?hl=kn&gl=IN&ceid=IN:kn' },
    { name: 'Prajavani', category: 'Regional', language: 'Kannada', url: 'https://www.prajavani.net/rss.xml' },

    // MARATHI
    { name: 'Google News Marathi', category: 'Regional', language: 'Marathi', url: 'https://news.google.com/rss?hl=mr&gl=IN&ceid=IN:mr' },
    { name: 'Loksatta', category: 'Regional', language: 'Marathi', url: 'https://www.loksatta.com/feed/' },

    // BENGALI
    { name: 'Google News Bengali', category: 'Regional', language: 'Bengali', url: 'https://news.google.com/rss?hl=bn&gl=IN&ceid=IN:bn' },
    { name: 'Anandabazar Patrika', category: 'Regional', language: 'Bengali', url: 'https://www.anandabazar.com/rss/national.xml' },

    // GUJARATI
    { name: 'Google News Gujarati', category: 'Regional', language: 'Gujarati', url: 'https://news.google.com/rss?hl=gu&gl=IN&ceid=IN:gu' },
    { name: 'Divya Bhaskar', category: 'Regional', language: 'Gujarati', url: 'https://www.divyabhaskar.co.in/rss/1001' },

    // PUNJABI
    { name: 'Google News Punjabi', category: 'Regional', language: 'Punjabi', url: 'https://news.google.com/rss?hl=pa&gl=IN&ceid=IN:pa' },
    { name: 'Jagbani', category: 'Regional', language: 'Punjabi', url: 'https://jagbani.punjabkesari.in/rss/news/national.xml' }
  ];

  const FACT_CHECK_FEEDS = [
    { name: 'Alt News', url: 'https://www.altnews.in/feed/', language: 'Hindi/English' },
    { name: 'Boom Live', url: 'https://www.boomlive.in/rss.xml', language: 'Regional' },
    { name: 'Factly', url: 'https://factly.in/feed/', language: 'English' },
    { name: 'PIB Fact Check', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Langid=1', language: 'English/Hindi' },
    { name: 'Vishvas News', url: 'https://www.vishvasnews.com/feed/', language: 'Hindi' },
    { name: 'Newschecker', url: 'https://newschecker.in/feed/', language: 'Regional' }
  ];

  const SUPPLEMENTARY_FEEDS = [
    { name: 'OpIndia', url: 'https://www.opindia.com/feed/', language: 'English/Hindi' },
    { name: 'Postcard News', url: 'https://postcard.news/feed/', language: 'English' }
  ];

  const fetchRSS = async (feeds: any[], isFactCheck = false, isSupplementary = false) => {
    const allItems: any[] = [];
    // Use a smaller concurrency to avoid overwhelming the network/OS
    const batchSize = 10;
    
    for (let i = 0; i < feeds.length; i += batchSize) {
      const batch = feeds.slice(i, i + batchSize);
      const results = await Promise.all(batch.map(async (feedInfo) => {
        let retries = 1; // Reduced retries to speed up cycle
        let response;
        
        while (retries >= 0) {
          try {
            response = await axios.get(feedInfo.url, { 
              timeout: 8000, // Reduced timeout
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
                'Accept': 'application/rss+xml, application/xml, text/xml, */*'
              },
              validateStatus: (status) => status < 500
            });
            break;
          } catch (err: any) {
            if (retries > 0 && (!err.response || err.response.status >= 500)) {
              retries--;
              await new Promise(r => setTimeout(r, 500));
              continue;
            }
            return [];
          }
        }
        
        if (!response || response.status !== 200) return [];

        // Yield to event loop before parsing
        await new Promise(resolve => setTimeout(resolve, 0));

        try {
          const originalXml = response.data;
          let xml = typeof originalXml === 'string' ? originalXml : JSON.stringify(originalXml);

          // Basic cleanup
          xml = xml.trim();
          const firstTagIndex = xml.indexOf('<');
          if (firstTagIndex > 0) xml = xml.substring(firstTagIndex);
          
          let feed;
          try {
            feed = await parser.parseString(xml);
          } catch (parseError) {
            // Minimal recovery for common issues
            let safeXml = xml.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "");
            safeXml = safeXml.replace(/&(?!(amp|lt|gt|quot|apos|#\d+|#x[a-f\d]+);)/g, '&amp;');
            
            try {
              feed = await parser.parseString(safeXml);
            } catch (e) {
              // Regex fallback
              const items: any[] = [];
              const itemRegex = /<item>([\s\S]*?)<\/item>/g;
              let match;
              while ((match = itemRegex.exec(xml)) !== null && items.length < 20) {
                const content = match[1];
                const t = content.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
                const l = content.match(/<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
                const d = content.match(/<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i);
                if (t || d) {
                  items.push({
                    title: t ? t[1].trim() : "",
                    link: l ? l[1].trim() : "",
                    contentSnippet: d ? d[1].trim() : "",
                    pubDate: new Date().toUTCString()
                  });
                }
              }
              if (items.length > 0) feed = { items };
              else return [];
            }
          }
          
          if (feed && feed.items) {
            return feed.items.map((item: any) => {
              try {
                const pubDate = item.pubDate || item.isoDate || item.date;
                let timestamp = new Date();
                if (pubDate) {
                  const parsed = new Date(pubDate);
                  if (!isNaN(parsed.getTime())) timestamp = parsed;
                }

                return {
                  id: `${isFactCheck ? 'fc' : 'rss'}-${Math.random().toString(36).substring(7)}`,
                  content: `${item.title || ""} ${item.contentSnippet || item.content || ""}`.trim(),
                  language: feedInfo.language || "English",
                  timestamp,
                  source: feedInfo.name,
                  category: feedInfo.category || 'General',
                  status: "TRUE",
                  location: INDIAN_STATES[Math.floor(Math.random() * INDIAN_STATES.length)],
                  link: item.link || "",
                  metadata: {
                    isRss: true,
                    originalTitle: item.title,
                    originalDescription: item.contentSnippet || item.content
                  }
                };
              } catch (err) {
                console.error("Error processing item:", err);
                return null;
              }
            }).filter(item => item !== null);
          }
          return [];
        } catch (err) {
          return [];
        }
      }));
      allItems.push(...results.flat());
    }

    return allItems;
  };

  const fetchNewsPosts = async () => {
    try {
      const rssPosts = await fetchRSS(NEWS_FEEDS, false);
      // Increase batch size to handle more languages
      return rssPosts.slice(0, 300);
    } catch (err) {
      console.error("[COLLECTOR] RSS fetch failed:", err);
      return [];
    }
  };

  const fetchFactChecks = async () => {
    try {
      const verified = await fetchRSS(FACT_CHECK_FEEDS, true);
      const supplementary = await fetchRSS(SUPPLEMENTARY_FEEDS, false, true);
      return [...verified, ...supplementary];
    } catch (err) {
      console.error("[COLLECTOR] Fact-Check fetch failed:", err);
      return [];
    }
  };

  // Background collector
  const collectData = async () => {
    try {
      console.log("[COLLECTOR] Starting collection cycle...");
      // 1. Collect News
      const news = await fetchNewsPosts();
      if (news && news.length > 0) {
        const newsMap = new Map();
        const existingLinks = new Set(postBuffer.map(p => p.link));
        const trulyNew: any[] = [];

        postBuffer.forEach(p => {
          if (p && p.content) {
            const key = p.link || p.content.substring(0, 100);
            newsMap.set(key, p);
          }
        });

        news.forEach(p => {
          if (p && p.content) {
            const key = p.link || p.content.substring(0, 100);
            if (!existingLinks.has(p.link)) {
              trulyNew.push(p);
            }
            newsMap.set(key, p);
          }
        });
        
        postBuffer = Array.from(newsMap.values())
          .sort((a: any, b: any) => {
            const tA = a.timestamp?.getTime() || 0;
            const tB = b.timestamp?.getTime() || 0;
            return tB - tA;
          })
          .slice(0, 2000);

        if (trulyNew.length > 0) {
          console.log(`[COLLECTOR] Broadcasting ${trulyNew.length} new posts`);
          broadcastPosts(trulyNew.slice(0, 50)); // Limit broadcast size
        }
      }

      // 2. Collect Fact-Checks
      const factChecks = await fetchFactChecks();
      if (factChecks && factChecks.length > 0) {
        const fcMap = new Map();
        factCheckBuffer.forEach(p => {
          if (p && p.content) {
            const key = p.link || p.content.substring(0, 100);
            fcMap.set(key, p);
          }
        });
        factChecks.forEach(p => {
          if (p && p.content) {
            const key = p.link || p.content.substring(0, 100);
            fcMap.set(key, p);
          }
        });
        
        factCheckBuffer = Array.from(fcMap.values())
          .sort((a: any, b: any) => {
            const tA = a.timestamp?.getTime() || 0;
            const tB = b.timestamp?.getTime() || 0;
            return tB - tA;
          })
          .slice(0, 1000);
      }
      console.log(`[COLLECTOR] Cycle complete. News: ${postBuffer.length}, Fact-Checks: ${factCheckBuffer.length}`);
    } catch (err) {
      console.error("[COLLECTOR] Fatal error in collection cycle:", err);
    }
  };

  const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS) || 20000;

  // Start background collection with a timeout loop to avoid overlapping cycles
  const runCollector = async () => {
    try {
      await collectData();
    } catch (err) {
      console.error("[COLLECTOR] Unhandled error in runCollector:", err);
    } finally {
      // Schedule next run at a frequent, configurable interval
      setTimeout(runCollector, POLL_INTERVAL_MS);
    }
  };
  runCollector();

  // --- API Routes ---

  app.get("/api/posts/stream", (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.flushHeaders();

    const clientId = Date.now();
    const newClient = { id: clientId, res };
    sseClients.push(newClient);

    // Send initial burst of recent data
    res.write(`data: ${JSON.stringify(postBuffer.slice(0, 20))}\n\n`);

    // Keep-alive heartbeat every 30s
    const heartbeat = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 30000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients = sseClients.filter(c => c.id !== clientId);
    });
  });

  app.get("/api/posts", (req, res) => {
    const start = Date.now();
    const count = Math.min(parseInt(req.query.count as string) || 20, 500);
    const posts = postBuffer.slice(0, count);
    res.json(posts);
    const duration = Date.now() - start;
    if (duration > 1000) {
      console.warn(`[API] /api/posts took ${duration}ms to respond for ${count} items`);
    }
  });

  app.get("/api/fact-checks", (req, res) => {
    res.json(factCheckBuffer);
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", bufferSize: postBuffer.length });
  });

  // --- Vite Middleware ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`[SERVER] Server running on port ${PORT}`);
    console.log(`[SERVER] Ready to accept connections`);
  });

  // Graceful shutdown handling
  process.on('SIGTERM', () => {
    console.log('[SERVER] SIGTERM received, shutting down gracefully...');
    process.exit(0);
  });
}

startServer();
