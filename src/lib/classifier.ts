const WEATHER_KEYWORDS = [
  "天气", "气温", "温度", "下雨", "下雪", "刮风", "多云", "晴天", "阴天",
  "降雨", "降水", "风力", "风向", "湿度", "紫外线", "空气质量", "雾霾",
  "打雷", "暴雨", "台风", "寒潮", "带伞", "穿衣", "穿什么", "冷不冷",
  "热不热", "凉快", "暖和", "晴", "雨", "雪", "风", "雷", "雾", "霜",
  "天气预报", "气象", "降水概率", "最高温", "最低温", "温差",
];

const FOLLOWUP_MARKERS = ["呢", "怎么样", "如何", "咋样", "啥样", "那 "];
const TIME_WORDS = ["今天", "明天", "后天", "大后天", "昨天", "前天"];

export function classifyQuestionType(userText: string): "weather" | "normal" {
  for (const kw of WEATHER_KEYWORDS) {
    if (userText.includes(kw)) return "weather";
  }
  const hasTime = TIME_WORDS.some((w) => userText.includes(w));
  const hasMarker = FOLLOWUP_MARKERS.some((m) => userText.includes(m));
  if (hasTime && hasMarker) return "weather";
  return "normal";
}

export function parseTimeKeyword(userInput: string): number {
  if (userInput.includes("明天")) return 1;
  if (userInput.includes("后天")) return 2;
  return 0;
}
