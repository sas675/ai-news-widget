// Collects AI news headlines from public RSS/Atom feeds and writes public/news.json.
// Only headline, link, source and time are stored (no article text).
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "news.json");
const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_ITEMS = 120;

// aiOnly: feed is general tech news, so keep only headlines that mention AI.
const FEEDS = [
  { name: "Google News", url: "https://news.google.com/rss/search?q=%22artificial+intelligence%22+OR+OpenAI+OR+Anthropic+OR+%22AI+model%22+when:1d&hl=en-US&gl=US&ceid=US:en", useItemSource: true },
  { name: "TechCrunch", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "The Verge", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
  { name: "VentureBeat", url: "https://venturebeat.com/category/ai/feed/" },
  { name: "MIT Technology Review", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed" },
  { name: "Ars Technica", url: "https://arstechnica.com/ai/feed/" },
  { name: "OpenAI", url: "https://openai.com/news/rss.xml" },
  { name: "Hacker News (AI)", url: "https://hnrss.org/newest?q=AI+OR+LLM+OR+OpenAI+OR+Anthropic&points=50", aiOnly: true },
];

const AI_RE = /\b(ai|a\.i\.|artificial intelligence|llm|gpt|openai|anthropic|claude|gemini|deepmind|nvidia|chatbot|machine learning|neural|copilot|agentic|agents?)\b/i;

const decode = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

const tag = (block, name) => {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
};

export function parseFeed(xml) {
  const out = [];
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  for (const b of blocks) {
    const title = tag(b, "title");
    let link = tag(b, "link");
    if (!link) {
      const m = b.match(/<link[^>]*href=["']([^"']+)["']/i);
      link = m ? decode(m[1]) : "";
    }
    const date = tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date");
    const itemSource = tag(b, "source");
    const t = Date.parse(date);
    if (title && link && !Number.isNaN(t)) out.push({ title, url: link, publishedAt: t, itemSource });
  }
  return out;
}

async function load(feed) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(feed.url, {
      signal: ctrl.signal,
      headers: { "user-agent": "ai-news-widget/1.0 (+RSS headline reader)", accept: "application/rss+xml, application/atom+xml, text/xml, */*" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parseFeed(await res.text());
    return items
      .filter((i) => !feed.aiOnly || AI_RE.test(i.title))
      .map((i) => {
        let title = i.title;
        let source = feed.name;
        if (feed.useItemSource && i.itemSource) {
          source = i.itemSource;
          const suffix = ` - ${i.itemSource}`;
          if (title.endsWith(suffix)) title = title.slice(0, -suffix.length);
        }
        return { title, url: i.url, source, publishedAt: i.publishedAt };
      });
  } catch (e) {
    console.warn(`! ${feed.name}: ${e.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const norm = (t) => t.toLowerCase().replace(/[^a-z0-9가-힣]+/g, " ").trim();

export function merge(previous, fresh, now = Date.now()) {
  const seen = new Set();
  const all = [...fresh, ...previous]
    .filter((i) => i.publishedAt >= now - WINDOW_MS && i.publishedAt <= now + 10 * 60 * 1000 && /^https:\/\//.test(i.url))
    .sort((a, b) => b.publishedAt - a.publishedAt);
  const out = [];
  for (const i of all) {
    const key = norm(i.title).slice(0, 80);
    if (seen.has(key) || seen.has(i.url)) continue;
    seen.add(key); seen.add(i.url);
    out.push(i);
    if (out.length >= MAX_ITEMS) break;
  }
  return out;
}

async function main() {
  let previous = [];
  try { previous = JSON.parse(await readFile(OUT, "utf8")).items || []; } catch {}
  const results = await Promise.all(FEEDS.map(load));
  const ok = results.filter(Boolean).length;
  console.log(`feeds ok: ${ok}/${FEEDS.length}`);
  if (ok === 0) { console.error("all feeds failed; keeping previous file"); process.exit(1); }
  const items = merge(previous, results.flat());
  await writeFile(OUT, JSON.stringify({ updatedAt: Date.now(), items }, null, 1) + "\n");
  console.log(`wrote ${items.length} items`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
