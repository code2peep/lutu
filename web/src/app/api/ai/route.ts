import { NextResponse } from "next/server";

const DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions";
const AI_MAX_OUTPUT_TOKENS = 4096;

const SYSTEM_PROMPT = `你是「路途」自驾游AI助手。你的专长是：
1. 自驾游路线规划（中国境内为主）
2. 营地和景点推荐
3. 旅途费用预估
4. 生成旅途文案（适合朋友圈、小红书）
5. 自驾安全建议

回答要简洁实用，用中文。路线建议要包含具体地名、预计里程和时间。
文案要有感染力，适合社交媒体分享。`;

export async function POST(request: Request) {
  try {
    const { message, type, history = [] } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "请输入内容" }, { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "AI 服务未配置" }, { status: 500 });
    }

    let userPrompt = message;

    if (type === "route") {
      userPrompt = `请帮我规划一条自驾路线：${message}。请包含：推荐路线、每日行程安排、预计总里程和时间、沿途值得停留的景点/营地、注意事项。`;
    } else if (type === "copywriting") {
      userPrompt = `请帮我写一段自驾游旅途文案，主题是：${message}。要求：适合发朋友圈或小红书，有感染力，带emoji，200字以内。`;
    } else if (type === "recommend") {
      userPrompt = `我在${message}附近自驾游，请推荐：1.值得去的景点 2.适合露营的营地 3.当地特色美食 4.需要注意的事项。`;
    }

    // 构建消息历史（保留最近5轮对话）
    const recentHistory = history.slice(-10); // 最多保留5轮（10条消息）
    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...recentHistory,
      { role: "user", content: userPrompt },
    ];

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages,
        max_tokens: AI_MAX_OUTPUT_TOKENS,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("DeepSeek API error:", errorData);
      return NextResponse.json({ error: "AI 服务暂时不可用" }, { status: 502 });
    }

    const data = await response.json();
    const choice = data.choices?.[0];
    const content = choice?.message?.content || "抱歉，没有生成回复";
    const reply = choice?.finish_reason === "length"
      ? `${content}\n\n（回答已达到当前长度上限，可以继续追问“继续”。）`
      : content;

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("AI API error:", error);
    return NextResponse.json({ error: "请求失败，请稍后重试" }, { status: 500 });
  }
}
