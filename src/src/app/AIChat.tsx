"use client";

import { FormEvent, useMemo, useState } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };

export default function AIChat({ kundli, houses, report }: { kundli: any; houses: any[]; report: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");

  const chartContext = useMemo(() => {
    const planets = kundli?.planets || {};
    const houseDetails = (houses || []).map((h: any, i: number) => ({ house: i + 1, sign: h?.rashiName || h?.signName || h?.rashi || "", occupants: h?.planets || [] }));
    return {
      calculation: "Vedic sidereal astrology, Lahiri ayanamsa, Whole Sign houses",
      ascendant: kundli?.ascendant || null,
      planets,
      houses: houseDetails,
      vimshottariDasha: kundli?.dasha?.mahadashas || [],
      vargas: { d9: kundli?.vargas?.d9 || null, d10: kundli?.vargas?.d10 || null },
      factualReport: report?.slice(0, 10000) || ""
    };
  }, [kundli, houses, report]);

  async function send(e?: FormEvent, suggested?: string) {
    e?.preventDefault();
    const prompt = (suggested ?? input).trim();
    if (!prompt || busy) return;
    if (!consent) { setError("AI से प्रश्न भेजने से पहले डेटा-साझाकरण की सहमति दें।"); return; }
    const next: ChatMessage[] = [...messages, { role: "user", content: prompt }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const ticketResponse = await fetch("https://yavdglnzzeqstbacweiw.supabase.co/functions/v1/gyansiddhi-access", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ action: "chat_ticket" }) });
      const ticketResult = await ticketResponse.json();
      if (!ticketResponse.ok || !ticketResult.ok || !ticketResult.ticket) throw new Error(ticketResult.error || "निजी सत्र सत्यापित नहीं हुआ। दोबारा PIN से प्रवेश करें।");
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ messages: next.slice(-10), chartContext, ticket: ticketResult.ticket })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "AI उत्तर उपलब्ध नहीं है।");
      setMessages([...next, { role: "assistant", content: result.answer }]);
    } catch (err: any) {
      setMessages(messages);
      setError(err?.message || "कनेक्शन में समस्या आई।");
    } finally {
      setBusy(false);
    }
  }

  return <section className="card">
    <h2>ज्ञानसिद्धि AI ज्योतिष सहायक</h2>
    <p>अपनी कुंडली के आधार पर करियर, व्यवसाय, विवाह, धन, दशा, ग्रह-योग और पारंपरिक उपायों के बारे में विस्तार से पूछें। यह बाहरी AI मॉडल है; पुराने नियम-आधारित उत्तर की जगह संदर्भ सहित संवाद करेगा।</p>
    <div style={{background:"#fff8e9",border:"1px solid #ead8b5",borderRadius:10,padding:12,margin:"12px 0",fontSize:13,lineHeight:1.6}}>
      <b>गोपनीयता:</b> आपके प्रश्न के साथ कुंडली के ग्रह, भाव और दशा का डेटा Google Gemini को भेजा जाएगा। नाम, जन्मतिथि, जन्म समय और जन्मस्थान नहीं भेजे जाते। Google के Free Tier पर prompts और responses का उपयोग Google अपने उत्पादों को बेहतर बनाने के लिए कर सकता है। इसलिए अत्यंत निजी जानकारी न लिखें।
      <label style={{display:"flex",gap:9,alignItems:"flex-start",marginTop:10,cursor:"pointer"}}>
        <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} style={{width:18,height:18,marginTop:2}}/>
        <span>मैं समझता/समझती हूँ और अपनी कुंडली का सीमित ज्योतिषीय डेटा Google Gemini को भेजने की सहमति देता/देती हूँ।</span>
      </label>
    </div>
    {messages.length===0 ? <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"14px 0"}}>
      {["मेरी कुंडली में करियर और व्यवसाय के मुख्य संकेत विस्तार से बताएं।","वर्तमान महादशा और अंतर्दशा का प्रभाव समझाएं।","विवाह और संबंधों के लिए किन भावों और दशाओं को देखना चाहिए?","मेरी कुंडली के अनुसार सरल और कम खर्च वाले पारंपरिक उपाय बताएं।"].map(q=><button type="button" className="outline" key={q} onClick={()=>send(undefined,q)} disabled={!consent||busy} style={{whiteSpace:"normal",textAlign:"left"}}>{q}</button>)}
    </div> : <div aria-live="polite" style={{display:"grid",gap:12,maxHeight:440,overflowY:"auto",padding:"8px 0"}}>
      {messages.map((m,i)=><div key={i} style={{justifySelf:m.role==="user"?"end":"stretch",maxWidth:m.role==="user"?"88%":"100%",background:m.role==="user"?"#f1e5d2":"#f7f7f7",borderRadius:12,padding:12,whiteSpace:"pre-wrap",lineHeight:1.65}}><b>{m.role==="user"?"आप":"ज्ञानसिद्धि AI"}</b><div>{m.content}</div></div>)}
      {busy&&<p className="muted">AI कुंडली का संदर्भ देखकर उत्तर तैयार कर रहा है…</p>}
    </div>}
    <form onSubmit={send} style={{display:"grid",gap:8,marginTop:12}}>
      <textarea value={input} onChange={e=>setInput(e.target.value)} rows={3} maxLength={2000} placeholder="अपना प्रश्न विस्तार से लिखें…" disabled={busy}/>
      <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
        <button type="submit" disabled={!input.trim()||busy||!consent}>{busy?"उत्तर तैयार हो रहा है…":"प्रश्न भेजें"}</button>
        <button type="button" className="outline" onClick={()=>{setMessages([]);setError("");}} disabled={busy||messages.length===0}>नई बातचीत</button>
      </div>
    </form>
    {error&&<p className="error">{error}</p>}
    <p className="muted" style={{fontSize:12}}>AI उत्तर पारंपरिक ज्योतिषीय व्याख्या है, निश्चित भविष्यवाणी नहीं। स्वास्थ्य, वित्त, कानूनी या जीवन के बड़े निर्णय केवल AI/ज्योतिष के आधार पर न लें।</p>
  </section>;
}
