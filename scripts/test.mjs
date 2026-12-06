import assert from "node:assert/strict";
import { parseFeed, merge } from "./fetch-news.mjs";

const rss = `<rss><channel>
<item><title><![CDATA[Big &amp; new AI model - Reuters]]></title><link>https://ex.com/a</link><pubDate>Sun, 06 Dec 2026 10:00:00 GMT</pubDate><source url="https://reuters.com">Reuters</source></item>
<item><title>Old story</title><link>https://ex.com/b</link><pubDate>Fri, 04 Dec 2026 10:00:00 GMT</pubDate></item>
<item><title>Bad date</title><link>https://ex.com/c</link><pubDate>nope</pubDate></item>
</channel></rss>`;
const atom = `<feed><entry><title>Atom item</title><link href="https://ex.com/d"/><updated>2026-12-06T09:00:00Z</updated></entry></feed>`;

const a = parseFeed(rss);
assert.equal(a.length, 2);
assert.equal(a[0].title, "Big & new AI model - Reuters");
assert.equal(a[0].itemSource, "Reuters");
const b = parseFeed(atom);
assert.equal(b[0].url, "https://ex.com/d");

const now = Date.parse("2026-12-06T11:00:00Z");
const items = [
  { title: "Same Headline!", url: "https://x.com/1", source: "A", publishedAt: now - 3600e3 },
  { title: "same headline", url: "https://y.com/2", source: "B", publishedAt: now - 7200e3 },
  { title: "Too old", url: "https://x.com/3", source: "A", publishedAt: now - 25 * 3600e3 },
  { title: "Insecure", url: "http://x.com/4", source: "A", publishedAt: now - 60e3 },
  { title: "Newest", url: "https://x.com/5", source: "A", publishedAt: now - 60e3 },
  null,
];
const m = merge([], items, now);
assert.deepEqual(m.map((i) => i.title), ["Newest", "Same Headline!"]);
console.log("all tests passed");
