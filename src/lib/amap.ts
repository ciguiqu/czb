import { env } from "./env";

/** IP 归属地：调用高德 IP 定位接口，失败返回空串 */
export async function getIpLocation(): Promise<string> {
  if (!env.AMAP_WEATHER_KEY) return "";
  try {
    const r = await fetch(
      `https://restapi.amap.com/v3/ip?key=${env.AMAP_WEATHER_KEY}`,
      { signal: AbortSignal.timeout(5000) }
    );
    const g = await r.json();
    if (g.status === "1") {
      const province = Array.isArray(g.province) ? g.province[0] || "" : g.province || "";
      const city = Array.isArray(g.city) ? g.city[0] || "" : g.city || "";
      return `${province} ${city}`.trim();
    }
    return "";
  } catch {
    return "";
  }
}

/** 停用词表：问句里常见的非地名词汇，全部去掉后剩下的就是候选地名 */
const STOP_WORDS = [
  // 时间词
  "天气", "今天", "明天", "后天", "昨天", "现在", "未来", "此刻", "最近", "大概",
  "今日", "明日", "昨日", "早上", "上午", "中午", "下午", "晚上", "凌晨",
  // 疑问词
  "怎么样", "如何", "如何是好", "哪里", "哪儿", "什么", "怎么", "为什么",
  "多少", "几", "时候", "查询", "看看", "了解", "介绍", "告诉", "请问",
  // 常用口语
  "有什么", "好玩的", "好吃的", "好看的", "推荐", "推荐一下", "地方",
  "我想", "我要", "我在", "我们", "你好", "谢谢", "一个", "一些", "这个",
  "那个", "可以", "可以的", "可以吗", "好的", "好吧", "哦哦", "嗯",
  "哪里有", "在哪", "在哪儿",
  // 天气词
  "气温", "温度", "下雨", "下雪", "刮风", "多云", "晴", "阴", "几度",
];

/** 提取出的候选词如果是这些，直接判定为非地名 */
const NON_LOCATION_WORDS = new Set([
  "", "的", "了", "吗", "呢", "啊", "吧", "嘛", "哦", "呀", "哎",
  "好玩", "好吃", "好看", "推荐", "地方", "时候", "天气", "今天",
]);

/** 候选词包含这些关键词，直接判定为非地名（校园文案等） */
const NON_LOCATION_KEYWORDS = [
  "社团", "协会", "招新", "志愿", "校园", "书籍", "图书馆",
  "摆书", "整理", "报名", "面试", "文案", "模板", "生成",
];

export function extractCandidateLocation(input: string): string | null {
  let c = input.trim();
  for (const w of STOP_WORDS) c = c.replaceAll(w, "");
  c = c.replace(/[，。？！、,.!?\s]/g, "").trim();
  if (!c || /^\d+$/.test(c)) return null;

  // 候选词如果是常见非地名词，返回 null
  if (NON_LOCATION_WORDS.has(c)) return null;

  // 候选词包含校园文案等关键词，直接判定非地名
  for (const kw of NON_LOCATION_KEYWORDS) {
    if (c.includes(kw)) return null;
  }

  // 候选词太长（超过4字）大概率不是地名，是整句被误提取
  if (c.length > 4) return null;

  return c;
}

export interface VerifiedLocation {
  name: string;      // 标准城市名，如"成都市"
  adcode: string;    // 高德 adcode
  address: string;   // 完整地址
}

/** 用高德 geocode 确认候选词，返回标准格式 */
export async function verifyLocation(candidate: string): Promise<VerifiedLocation | null> {
  if (!env.AMAP_WEATHER_KEY || !candidate) return null;
  const cleaned = candidate.replace(/^中国\s*/, "").replace(/\s+/g, "").trim();
  if (!cleaned) return null;
  try {
    const url = `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(
      cleaned
    )}&output=json&key=${env.AMAP_WEATHER_KEY}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
    const data = await r.json();
    if (data.status !== "1" || !data.geocodes?.length) return null;
    const g = data.geocodes[0];
    const addr: string = g.formatted_address || "";
    if (!addr) return null;

    // 校验：候选词至少要有2个字出现在高德返回的地址里，否则视为模糊误匹配
    const overlap = [...cleaned].filter((ch) => addr.includes(ch)).length;
    if (overlap < Math.min(2, cleaned.length)) return null;

    const m = addr.match(/([\u4e00-\u9fa5]{2,8}市)/);
    return {
      name: m ? m[1] : addr,
      adcode: g.adcode,
      address: addr,
    };
  } catch {
    return null;
  }
}

/** 用 adcode 查天气（已确认的城市，无需重复 geocode） */
export async function getWeatherByAdcode(
  adcode: string,
  cityName: string,
  dateOffset = 0
): Promise<string> {
  if (!env.AMAP_WEATHER_KEY) return "请配置高德天气 API Key";
  try {
    const wUrl = `https://restapi.amap.com/v3/weather/weatherInfo?city=${adcode}&extensions=all&output=json&key=${env.AMAP_WEATHER_KEY}`;
    const w = await (await fetch(wUrl, { signal: AbortSignal.timeout(5000) })).json();
    if (w.status !== "1" || !w.forecasts?.length)
      return `无法获取 ${cityName} 的天气`;
    const casts = w.forecasts[0].casts;
    if (dateOffset < 0 || dateOffset >= casts.length)
      return `暂不支持查询未来第 ${dateOffset + 1} 天的天气`;
    const c = casts[dateOffset];
    const label = ["今天", "明天", "后天"][dateOffset] || "";
    return `${c.date}（${label}）：白天${c.dayweather}，夜间${c.nightweather}，温度${c.nighttemp}°C~${c.daytemp}°C，风力${c.daypower}级`;
  } catch (e: any) {
    return `获取天气失败：${String(e.message || e).slice(0, 30)}`;
  }
}

/** 兼容旧调用：字符串地址先 geocode 再查天气 */
export async function getWeatherInfo(
  location: string,
  dateOffset = 0
): Promise<string> {
  const v = await verifyLocation(location);
  if (v) return getWeatherByAdcode(v.adcode, v.name, dateOffset);
  return `无法识别位置：${location}`;
}
