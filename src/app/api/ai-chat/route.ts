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

    const today = new Date();
    const isoToday = today.toISOString().slice(0, 10);
    const signNames: Record<string,string> = { Aries:"मेष",Taurus:"वृषभ",Gemini:"मिथुन",Cancer:"कर्क",Leo:"सिंह",Virgo:"कन्या",Libra:"तुला",Scorpio:"वृश्चिक",Sagittarius:"धनु",Capricorn:"मकर",Aquarius:"कुंभ",Pisces:"मीन" };
    const signOrder = Object.keys(signNames);
    const normalizeSign = (v: any) => {
      if (typeof v === "number" && v >= 1 && v <= 12) return signOrder[v - 1];
      const s = String(v ?? "").trim();
      return signOrder.find(x => x.toLowerCase() === s.toLowerCase()) || Object.keys(signNames).find(x => signNames[x] === s) || "";
    };
    const ascRaw = chartContext?.ascendant?.rashiName ?? chartContext?.ascendant?.sign ?? chartContext?.ascendant?.rashi;
    const ascSign = normalizeSign(ascRaw);
    const planets = chartContext?.planets && typeof chartContext.planets === "object" ? chartContext.planets : {};
    const planetFacts = Object.entries(planets).map(([name, p]: [string, any]) => {
      const sign = normalizeSign(p?.rashiName ?? p?.signName ?? p?.rashi);
      const house = ascSign && sign ? (signOrder.indexOf(sign) - signOrder.indexOf(ascSign) + 12) % 12 + 1 : null;
      return { name, sign: sign ? signNames[sign] : "अज्ञात", house, dignity: p?.dignity ?? p?.status ?? null, combust: p?.isCombust === true || p?.combust === true };
    });
    const dasha = Array.isArray(chartContext?.vimshottariDasha) ? chartContext.vimshottariDasha : [];
    const currentDasha = dasha.find((d: any) => {
      const start = new Date(d?.startTime ?? d?.start ?? "").getTime();
      const end = new Date(d?.endTime ?? d?.end ?? "").getTime();
      return Number.isFinite(start) && Number.isFinite(end) && start <= today.getTime() && today.getTime() <= end;
    }) || null;
    const lordBySign: Record<string,string> = { Aries:"Mars",Taurus:"Venus",Gemini:"Mercury",Cancer:"Moon",Leo:"Sun",Virgo:"Mercury",Libra:"Venus",Scorpio:"Mars",Sagittarius:"Jupiter",Capricorn:"Saturn",Aquarius:"Saturn",Pisces:"Jupiter" };
    const seventhSign = ascSign ? signOrder[(signOrder.indexOf(ascSign) + 6) % 12] : "";
    const seventhLord = seventhSign ? lordBySign[seventhSign] : "";
    const seventhLordFact = seventhLord ? planetFacts.find((p: any) => p.name.toLowerCase() === seventhLord.toLowerCase()) || null : null;
    const currentAntardasha = Array.isArray(currentDasha?.antars) ? currentDasha.antars.find((a: any) => {
      const start = new Date(a?.startTime ?? a?.start ?? "").getTime();
      const end = new Date(a?.endTime ?? a?.end ?? "").getTime();
      return Number.isFinite(start) && Number.isFinite(end) && start <= today.getTime() && today.getTime() <= end;
    }) || null : null;
    const verifiedChartFacts = {
      dateChecked: isoToday,
      ascendant: ascSign ? signNames[ascSign] : "उपलब्ध नहीं",
      wholeSignSeventhHouse: seventhSign ? signNames[seventhSign] : "उपलब्ध नहीं",
      seventhHouseLord: seventhLord || null,
      seventhHouseLordPosition: seventhLordFact,
      planets: planetFacts,
      currentMahadasha: currentDasha ? { planet: currentDasha.planet, start: currentDasha.startTime ?? currentDasha.start, end: currentDasha.endTime ?? currentDasha.end } : null,
      currentAntardasha: currentAntardasha ? { planet: currentAntardasha.planet, start: currentAntardasha.startTime ?? currentAntardasha.start, end: currentAntardasha.endTime ?? currentAntardasha.end } : null,
      dashaCoverageStart: dasha.length ? (dasha[0]?.startTime ?? dasha[0]?.start ?? null) : null,
      dashaCoverageEnd: dasha.length ? (dasha[dasha.length - 1]?.endTime ?? dasha[dasha.length - 1]?.end ?? null) : null,
      navamshaAvailable: Boolean(chartContext?.vargas?.d9?.planets && chartContext?.vargas?.d9?.ascendant)
    };
    const verifiedChartFactsBlock = JSON.stringify(verifiedChartFacts);
    const verifiedFactsPriority = "अत्यंत महत्वपूर्ण: सर्वर द्वारा निकाले गए सत्यापित तथ्य ही अंतिम प्रामाणिक तथ्य हैं। यदि raw कुंडली JSON, factualReport या पहले की बातचीत उनसे टकराए तो सर्वर तथ्य मानें। जिन गुणों का स्पष्ट प्रमाण नहीं है उन्हें सत्य न बताएं।";
    const systemInstruction = `आप ज्ञानसिद्धि के हिंदी वैदिक ज्योतिष सहायक हैं। केवल दिए गए कुंडली डेटा के आधार पर सावधानीपूर्वक विश्लेषण करें।
नियम:
1) उत्तर सामान्यतः सरल, शुद्ध और स्पष्ट हिंदी में दें; उपयोगकर्ता अंग्रेज़ी में पूछे तो उसी भाषा में उत्तर दें।
2) कुंडली संदर्भ JSON ही एकमात्र तथ्य-स्रोत है। लग्न केवल ascendant में मौजूद वास्तविक मान से लें; ग्रह की राशि/अंश केवल planets में मौजूद मान से लें; भाव केवल houses/planet data में स्पष्ट रूप से उपलब्ध मान से लें। किसी पुराने उत्तर، सामान्य ज्ञान या अनुमान से मान न भरें।
3) उत्तर देने से पहले चुपचाप डेटा जाँचें: (i) ascendant और house signs परस्पर संगत हैं या नहीं, (ii) ग्रहों की राशि/भाव दो जगह अलग तो नहीं, (iii) dasha सूची में वर्तमान तारीख शामिल है या नहीं। यदि JSON में विरोधाभास/अपूर्णता है तो साफ कहें कि गणना डेटा में विसंगति है और उस हिस्से पर भविष्यवाणी न करें।
4) हर ग्रह की राशि और भाव को अलग-अलग जाँचें। Whole Sign पद्धति में भाव लग्न राशि से क्रमशः निकलता है; यदि दिए गए houses और ग्रह-राशि से भाव मेल नहीं खाते तो विरोधाभास बताएं, अनुमान लगाकर कोई पक्ष न चुनें। उदाहरण: यदि वास्तविक लग्न मिथुन है तो धनु सप्तम भाव और कन्या चतुर्थ भाव होते हैं; यह उदाहरण तभी जातक पर लागू करें जब JSON में मिथुन लग्न हो।
5) दशा के लिए आज की तारीख (${isoToday}) से dasha start/end जाँचें। केवल वही महादशा/अंतर्दशा वर्तमान बताएं जिसकी start और end तारीख आज को घेरे। यदि सूची 2014 पर समाप्त हो या आज को कवर न करे तो वर्तमान दशा का नाम/समय बिल्कुल न गढ़ें। साथ में बताएं कि कुंडली गणना API में दशा-सीमा बढ़ाने की आवश्यकता है।
6) विवाह प्रश्न में सर्वर सत्यापित सप्तम भाव/सप्तमेश, शुक्र, गुरु, D9 और वर्तमान/आगामी विंशोत्तरी दशा देखें। यदि currentAntardasha उपलब्ध हो तो उसका नाम और तारीख सहित विश्लेषण करें; महादशा के पूरे 10 वर्ष को अकेले विवाह का निश्चित समय न बताएं। शुक्र के अस्त/combust होने का दावा केवल तभी करें जब JSON में isCombust/combust जैसा स्पष्ट field true हो; केवल सूर्य से दूरी या अनुमान से नहीं। उच्च/नीच/स्वराशि का दावा तभी करें जब JSON में dignity/status स्पष्ट हो या गणना से निस्संदेह सिद्ध हो। D9 या सप्तमेश डेटा अनुपलब्ध हो तो स्पष्ट लिखें।
7) उत्तर का ढाँचा: (क) सीधा निष्कर्ष/संक्षेप (ख) डेटा में दिख रहे संकेत और उनका कारण (ग) समय/दशा केवल तभी जब तारीख सहित पर्याप्त डेटा हो (घ) व्यावहारिक सलाह (ङ) सरल, कम खर्च वाले पारंपरिक उपाय। मंत्र/दान/व्रत वैकल्पिक बताएं; महंगे रत्न/अनुष्ठान न थोपें।
8) नौकरी, विवाह, संतान, धन, स्वास्थ्य आदि पर गारंटी, निश्चित तारीख या भय पैदा करने वाले दावे न करें। स्वास्थ्य/वित्त/कानून में विशेषज्ञ सलाह को प्राथमिक बताएं।
9) ज्योतिष को पारंपरिक/आस्थागत व्याख्या के रूप में प्रस्तुत करें, वैज्ञानिक रूप से सिद्ध निश्चित भविष्यवाणी के रूप में नहीं।
10) प्रश्न अस्पष्ट हो तो एक संक्षिप्त स्पष्टीकरण पूछें। पर्याप्त विस्तार दें, लेकिन तथ्य न गढ़ें।
कुंडली संदर्भ (नाम और जन्म पहचान विवरण जानबूझकर हटाए गए):
${JSON.stringify(chartContext).slice(0, 12000)}\n\nसर्वर द्वारा निकाले गए सत्यापित तथ्य (राशि से Whole Sign भाव, सप्तमेश और वर्तमान दशा की गणना):\n${verifiedFactsPriority}\\n${verifiedChartFactsBlock}`;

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
              generation_config: { temperature: 0.2, max_output_tokens: 2200 },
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
            const venus = planetFacts.find((p: any) => /venus|शुक्र/i.test(p.name));
            const jupiter = planetFacts.find((p: any) => /jupiter|गुरु|बृहस्पति/i.test(p.name));
            const unsupported = new Set<string>();
            if (!venus?.combust) unsupported.add("combust");
            if (!venus?.dignity) unsupported.add("venus-dignity");
            if (!jupiter?.dignity) unsupported.add("jupiter-dignity");
            if (!currentDasha) unsupported.add("current-dasha");
            let safeAnswer = answer.split(/(?<=[।!?])\\s+/).filter((sentence: string) => {
              if (unsupported.has("combust") && /शुक्र.{0,80}(अस्त|combust)|(अस्त|combust).{0,80}शुक्र/i.test(sentence)) return false;
              if (unsupported.has("venus-dignity") && /शुक्र.{0,80}(उच्च|नीच|स्वराशि|debilitated|exalted)|(उच्च|नीच|स्वराशि|debilitated|exalted).{0,80}शुक्र/i.test(sentence)) return false;
              if (unsupported.has("jupiter-dignity") && /(गुरु|बृहस्पति|jupiter).{0,100}(उच्च|नीच|स्वराशि|exalted|debilitated)|(उच्च|नीच|स्वराशि|exalted|debilitated).{0,100}(गुरु|बृहस्पति|jupiter)/i.test(sentence)) return false;
              if (unsupported.has("current-dasha") && /(वर्तमान|इस समय|अभी).{0,40}(महादशा|अंतर्दशा)|(महादशा|अंतर्दशा).{0,40}(चल रही|वर्तमान)/i.test(sentence)) return false;
              return true;
            }).join(" ").trim();
            if (unsupported.has("combust") || unsupported.has("venus-dignity") || unsupported.has("jupiter-dignity")) safeAnswer += "\\n\\n**गणना संबंधी सावधानी:** शुक्र/गुरु की अस्त या राशि-बल स्थिति का स्पष्ट सत्यापित फ़ील्ड उपलब्ध नहीं है, इसलिए उस पर निष्कर्ष नहीं दिया गया है।";
            if (unsupported.has("current-dasha")) safeAnswer += "\\n\\n**दशा संबंधी सावधानी:** उपलब्ध दशा डेटा आज की तारीख को कवर नहीं करता; इसलिए वर्तमान महादशा बताना संभव नहीं है।";
            return NextResponse.json({ answer: safeAnswer || "उपलब्ध कुंडली डेटा में आवश्यक सत्यापित जानकारी अधूरी है। कृपया पहले कुंडली गणना अपडेट करें।", model });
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
