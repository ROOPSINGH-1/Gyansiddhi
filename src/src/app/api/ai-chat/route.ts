import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const ACCESS_URL = "https://yavdglnzzeqstbacweiw.supabase.co/functions/v1/gyansiddhi-access";
const MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const ticket = String(body?.ticket || "");
    if (!ticket || ticket.length > 1200) {
      return NextResponse.json({ error: "निजी सत्र सत्यापित नहीं हुआ। कृपया दोबारा PIN से प्रवेश करें।" }, { status: 401 });
    }
    const sessionCheck = await fetch(ACCESS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify_chat_ticket", ticket }),
      cache: "no-store"
    });
    const sessionResult = await sessionCheck.json().catch(() => ({}));
    if (!sessionCheck.ok || sessionResult?.ok !== true) {
      return NextResponse.json({ error: "निजी सत्र समाप्त हो गया है। कृपया दोबारा PIN से प्रवेश करें।" }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "AI चैट का फ्री Gemini कनेक्शन अभी सेट नहीं हुआ है। Google AI Studio की API key को Vercel में GEMINI_API_KEY नाम से जोड़ना बाकी है।" }, { status: 503 });
    }

    const rawMessages = Array.isArray(body?.messages) ? body.messages.slice(-10) : [];
    const messages = rawMessages.map((m: any) => ({ role: m?.role, content: typeof m?.content === "string" ? m.content.trim().slice(0, 8000) : "" }));
    const chartContext = body?.chartContext || {};
    if (!messages.length || messages.some((m: any) => !["user", "assistant"].includes(m.role) || !m.content) || messages[messages.length - 1]?.role !== "user") {
      return NextResponse.json({ error: "कृपया अपना प्रश्न लिखकर भेजें।" }, { status: 400 });
    }

    // Server-side deterministic chart facts: derive houses and current Vimshottari periods from supplied chart data.
    const signNames = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
    const signIndex = (value: any): number => {
      if (typeof value === "number" && value >= 1 && value <= 12) return value - 1;
      const raw = String(value ?? "").trim().toLowerCase();
      return signNames.findIndex(s => s.toLowerCase() === raw);
    };
    const signOf = (p: any) => p?.rashiName ?? p?.signName ?? p?.rashi ?? p?.sign;
    const ascIndex = signIndex(chartContext?.ascendant?.rashiName ?? chartContext?.ascendant?.sign ?? chartContext?.ascendant?.rashi);
    const planetMap: Record<string,string> = { Aries:"Mars", Taurus:"Venus", Gemini:"Mercury", Cancer:"Moon", Leo:"Sun", Virgo:"Mercury", Libra:"Venus", Scorpio:"Mars", Sagittarius:"Jupiter", Capricorn:"Saturn", Aquarius:"Saturn", Pisces:"Jupiter" };
    const planetFacts = Object.entries(chartContext?.planets || {}).map(([name, p]: [string, any]) => {
      const idx = signIndex(signOf(p));
      return { planet:name, sign:signOf(p) ?? null, house:ascIndex >= 0 && idx >= 0 ? ((idx - ascIndex + 12) % 12) + 1 : (Number.isInteger(Number(p?.house)) ? Number(p.house) : null), degree:p?.degree ?? null, minute:p?.minute ?? null, dignity:p?.dignity ?? null, isCombust:typeof p?.isCombust === "boolean" ? p.isCombust : (typeof p?.combust === "boolean" ? p.combust : null) };
    });
    const ascSign = ascIndex >= 0 ? signNames[ascIndex] : null;
    const seventhSign = ascIndex >= 0 ? signNames[(ascIndex + 6) % 12] : null;
    const seventhLord = seventhSign ? planetMap[seventhSign] : null;
    const seventhLordFact = planetFacts.find(p => p.planet === seventhLord) ?? null;
    const now = new Date();
    const inRange = (item: any) => {
      const start = new Date(item?.startTime).getTime(), end = new Date(item?.endTime).getTime(), t = now.getTime();
      return Number.isFinite(start) && Number.isFinite(end) && start <= t && t <= end;
    };
    const dashas = Array.isArray(chartContext?.vimshottariDasha) ? chartContext.vimshottariDasha : [];
    const currentMaha = dashas.find(inRange) ?? null;
    const currentAntar = Array.isArray(currentMaha?.antars) ? currentMaha.antars.find(inRange) ?? null : null;
    const verifiedChartFacts = {
      checkedAt: now.toISOString(),
      ascendant: ascSign,
      seventhHouseSign: seventhSign,
      seventhHouseLord: seventhLord,
      seventhHouseLordPosition: seventhLordFact,
      planets: planetFacts,
      currentMahadasha: currentMaha ? { planet:currentMaha.planet, startTime:currentMaha.startTime, endTime:currentMaha.endTime } : null,
      currentAntardasha: currentAntar ? { planet:currentAntar.planet, startTime:currentAntar.startTime, endTime:currentAntar.endTime } : null,
      dashaCoverage: dashas.length ? { start:dashas[0]?.startTime ?? null, end:dashas[dashas.length-1]?.endTime ?? null } : null,
      d9Available: !!chartContext?.vargas?.d9,
      d9: chartContext?.vargas?.d9 ?? null
    };

    const systemInstruction = `आप ज्ञानसिद्धि के हिंदी वैदिक ज्योतिष सहायक हैं। केवल दिए गए कुंडली डेटा के आधार पर सावधानीपूर्वक विश्लेषण करें।
नियम:
1) उत्तर सामान्यतः सरल, शुद्ध और स्पष्ट हिंदी में दें; उपयोगकर्ता अंग्रेज़ी में पूछे तो उसी भाषा में उत्तर दें।
2) दिए गए डेटा से लग्न, ग्रह राशि/भाव, भावेश, उपलब्ध दशा, D9/D10 और रिपोर्ट का संदर्भ लेकर उत्तर दें। कोई ग्रह, योग, दृष्टि, दशा तिथि या स्थिति गढ़ें नहीं।
3) जो गणना डेटा उपलब्ध नहीं है, उसे साफ बताएं। विरोधाभास हो तो निश्चित दावा न करें।
4) उत्तर का ढाँचा: (क) सीधा निष्कर्ष/संक्षेप (ख) कुंडली के संकेत और उनका कारण (ग) समय/दशा तभी जब डेटा में मौजूद हो (घ) व्यावहारिक सलाह (ङ) सरल, कम खर्च वाले पारंपरिक उपाय। मंत्र/दान/व्रत को वैकल्पिक बताएं; महंगे रत्न/अनुष्ठान न थोपें।
5) नौकरी, विवाह, संतान, धन, स्वास्थ्य आदि पर गारंटी, निश्चित तारीख या भय पैदा करने वाले दावे न करें। स्वास्थ्य/वित्त/कानून में विशेषज्ञ सलाह को प्राथमिक बताएं।
6) ज्योतिष को पारंपरिक/आस्थागत व्याख्या के रूप में प्रस्तुत करें, वैज्ञानिक रूप से सिद्ध निश्चित भविष्यवाणी के रूप में नहीं।
7) प्रश्न अस्पष्ट हो तो एक संक्षिप्त स्पष्टीकरण पूछें। जवाब पर्याप्त विस्तार से दें, लेकिन अनावश्यक दोहराव न करें।
8) विवाह-समय पूछे जाने पर केवल सामान्य सलाह देकर न रुकें। पहले सत्यापित लग्न, सप्तम भाव/भावेश, शुक्र, गुरु, चंद्रमा, उपलब्ध D9 और वर्तमान/आगामी विम्शोत्तरी दशा का मिलान करें।
9) यदि सर्वर के सत्यापित तथ्य में वर्तमान महादशा/अंतर्दशा की शुरुआत और समाप्ति तिथि उपलब्ध हो, तो उत्तर में साफ लिखें: "मुख्य सक्रिय अवधि: [शुरू] से [समाप्ति]" और बताएं कि यह अवधि विवाह-चर्चा/रिश्ता तय करने के लिए क्यों प्रासंगिक मानी जा सकती है। अवधि को विवाह की गारंटी न बताएं। यदि दूसरी अनुकूल अवधि निकालने के लिए पर्याप्त डेटा नहीं है, तो कोई दूसरी तारीख न बनाएं।
10) "वर्तमान समय अनुकूल है" जैसे अस्पष्ट वाक्य अकेले न लिखें; उपलब्ध दशा-तिथियों से ठोस समय-सीमा दें या स्पष्ट बताएं कि सटीक समय-सीमा निकालने के लिए डेटा अपर्याप्त है।
11) किसी ग्रह को अस्त/combust, वक्री, उच्च या नीच तभी कहें जब दिए गए ग्रह डेटा में उसका स्पष्ट और विश्वसनीय आधार हो। केवल राशि देखकर अस्त होने का दावा न करें।
12) उत्तर में शीर्षक क्रम लगातार रखें: (क), (ख), (ग), (घ), (ङ)। बीच में (3) जैसे गलत क्रमांक न आएं।
13) विवाह-समय के उत्तर में तारीखें केवल verifiedChartFacts.currentMahadasha और verifiedChartFacts.currentAntardasha से लें। यदि इनमें से कोई null हो, तो उस अवधि का दावा न करें; साफ लिखें कि सर्वर सत्यापित दशा-अवधि उपलब्ध नहीं है।
14) verifiedChartFacts.planets में किसी ग्रह का isCombust null हो तो उस ग्रह को अस्त/combust बिल्कुल न कहें। dignity null हो तो उच्च/नीच भी न कहें। तथ्यात्मक रिपोर्ट में लिखी बात भी तभी मानें जब ग्रह के लिए स्पष्ट, परस्पर संगत गणना डेटा मौजूद हो।
15) केवल महादशा/अंतर्दशा के आधार पर महीना या दिन चुनकर न बताएं। गोचर और D9 के सत्यापित, दिनांकित डेटा के बिना अधिक संकीर्ण विवाह-मुहूर्त/महीने का दावा न करें।
16) उत्तर भेजने से पहले स्वयं जाँचें कि प्रत्येक ग्रह-स्थिति, भाव और तारीख verifiedChartFacts से मेल खाती है। यदि मेल नहीं खाती, तो उस दावे को हटाएं; अनुमान लगाकर खाली जगह न भरें।
कुंडली संदर्भ (नाम और जन्म पहचान विवरण जानबूझकर हटाए गए):
${JSON.stringify(chartContext).slice(0, 16000)}\n\nसर्वर द्वारा निकाले गए सत्यापित तथ्य (इनसे विरोध हो तो इन्हें प्राथमिकता दें):\n${JSON.stringify(verifiedChartFacts).slice(0, 9000)}`;

    const contents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));
    const conversation = messages.map((m: any) => `${m.role === "assistant" ? "ज्ञानसिद्धि AI" : "उपयोगकर्ता"}: ${m.content}`).join("\n\n");
    let lastStatus = 502;
    let lastMessage = "Gemini सेवा ने अनुरोध स्वीकार नहीं किया।";
    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) await new Promise(resolve => setTimeout(resolve, 900));
        let aiResponse: Response;
        try {
          aiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              model,
              input: conversation,
              system_instruction: systemInstruction,
              generation_config: { temperature: 0.45, max_output_tokens: 1800 },
              store: false
            }),
            cache: "no-store",
            signal: AbortSignal.timeout(14000)
          });
        } catch (err: any) {
          lastStatus = 502;
          lastMessage = err?.name === "TimeoutError" ? "Gemini का उत्तर आने में समय लग रहा है। कृपया दोबारा प्रयास करें।" : (err?.message || "Gemini से कनेक्शन नहीं हो पाया।");
          break;
        }
        const aiJson = await aiResponse.json().catch(() => ({}));
        if (aiResponse.ok) {
          const answer = (aiJson?.output_text || aiJson?.steps?.filter((step: any) => step?.type === "model_output").flatMap((step: any) => step?.content || []).filter((part: any) => part?.type === "text").map((part: any) => part.text || "").join("\\n") || "").trim();
          if (answer) {
            let finalAnswer = answer
              .replace(/(^|\n)(\s*###\s*)\(3\)/g, "$1$2(ख)")
              .replace(/(^|\n)(\s*\*\*)\(3\)/g, "$1$2(ख)")
              .replace(/(^|\n)(\s*)\(3\)(?=\s*(?:डेटा|कुंडली|सप्तम))/g, "$1$2(ख)");
            // Validate dignity/combustion claims per named planet, not globally.
            const planetAliases: Record<string, string[]> = {
              Sun: ["sun", "सूर्य"], Moon: ["moon", "चंद्र", "चन्द्र"], Mars: ["mars", "मंगल"],
              Mercury: ["mercury", "बुध"], Jupiter: ["jupiter", "गुरु", "बृहस्पति"],
              Venus: ["venus", "शुक्र"], Saturn: ["saturn", "शनि"], Rahu: ["rahu", "राहु"], Ketu: ["ketu", "केतु"]
            };
            const normalizedPlanet = (name: string) => Object.keys(planetAliases).find(key => planetAliases[key].some(alias => name.toLowerCase().includes(alias))) ?? null;
            const verifiedFor = (name: string) => {
              const key = normalizedPlanet(name);
              return key ? planetFacts.find(p => normalizedPlanet(String(p.planet)) === key) ?? null : null;
            };
            finalAnswer = finalAnswer.split("\n").filter(line => {
              const hasCombustClaim = /अस्त|combust|combustion/i.test(line);
              const hasDignityClaim = /उच्च|नीच|exalted|debilitated/i.test(line);
              if (!hasCombustClaim && !hasDignityClaim) return true;
              const mentioned = Object.entries(planetAliases).filter(([, aliases]) => aliases.some(alias => line.toLowerCase().includes(alias)));
              if (!mentioned.length) return false;
              return mentioned.every(([key]) => {
                const fact = verifiedFor(key);
                if (hasCombustClaim && fact?.isCombust == null) return false;
                if (hasDignityClaim && (fact?.dignity == null || String(fact.dignity).trim() === "")) return false;
                return true;
              });
            }).join("\n");
            const marriageQuestion = /विवाह|शादी|meri sadhi|meri shaadi|marriage/i.test(messages[messages.length - 1].content);
            const antarStart = currentAntar?.startTime;
            const antarEnd = currentAntar?.endTime;
            const mahaStart = currentMaha?.startTime;
            const mahaEnd = currentMaha?.endTime;
            if (marriageQuestion && antarStart && antarEnd && mahaStart && mahaEnd && !/मुख्य सक्रिय अवधि|मुख्य सक्रिय दशा अवधि/.test(finalAnswer)) {
              const fmt = (v: any) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("hi-IN", { day:"2-digit", month:"long", year:"numeric", timeZone:"Asia/Kolkata" }); };
              finalAnswer += "\\n\\n**मुख्य सक्रिय अवधि:** " + fmt(antarStart) + " से " + fmt(antarEnd) + " (महादशा " + fmt(mahaStart) + " से " + fmt(mahaEnd) + " के भीतर)। यह दशा-आधारित पारंपरिक ज्योतिषीय संकेत है, विवाह की गारंटी या निश्चित तारीख नहीं। उपलब्ध डेटा से इससे अधिक संकीर्ण महीना/दिन बताना उचित नहीं होगा।";
            }
            return NextResponse.json({ answer: finalAnswer, model });
          }
          lastStatus = 502;
          lastMessage = "AI से खाली उत्तर मिला। कृपया प्रश्न दोबारा पूछें।";
          break;
        }
        lastStatus = aiResponse.status;
        lastMessage = aiJson?.error?.message || "Gemini सेवा ने अनुरोध स्वीकार नहीं किया।";
        if (aiResponse.status === 429) {
          return NextResponse.json({ error: "Gemini की फ्री-टियर अनुरोध सीमा फिलहाल पूरी है। सीमा रीसेट होने पर फिर प्रयास करें।" }, { status: 429 });
        }
        if (aiResponse.status !== 503 && aiResponse.status !== 500) break;
      }
    }
    return NextResponse.json({
      error: lastStatus === 503 || lastStatus === 500
        ? "Gemini के दोनों उपलब्ध मॉडल अभी व्यस्त हैं। थोड़ी देर बाद फिर प्रयास करें।"
        : lastMessage
    }, { status: lastStatus === 429 ? 429 : 502 });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "AI चैट में समस्या आई।" }, { status: 500 });
  }
}
