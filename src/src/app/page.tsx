"use client";
import { useMemo, useState } from "react";

const PLANETS: Record<string,string> = { Sun:"सूर्य",Moon:"चंद्र",Mars:"मंगल",Mercury:"बुध",Jupiter:"गुरु",Venus:"शुक्र",Saturn:"शनि",Rahu:"राहु",Ketu:"केतु" };
const SIGNS: Record<string,string> = { Aries:"मेष",Taurus:"वृषभ",Gemini:"मिथुन",Cancer:"कर्क",Leo:"सिंह",Virgo:"कन्या",Libra:"तुला",Scorpio:"वृश्चिक",Sagittarius:"धनु",Capricorn:"मकर",Aquarius:"कुंभ",Pisces:"मीन" };
const HOUSE_NAMES=["प्रथम","द्वितीय","तृतीय","चतुर्थ","पंचम","षष्ठ","सप्तम","अष्टम","नवम","दशम","एकादश","द्वादश"];
const HOUSE_TOPICS=["स्वभाव, शरीर, व्यक्तित्व","धन, वाणी, परिवार","पराक्रम, भाई-बहन, संचार","माता, घर, सुख, संपत्ति","शिक्षा, बुद्धि, संतान","ऋण, रोग, प्रतियोगिता","विवाह, साझेदारी","आयु, शोध, परिवर्तन","भाग्य, धर्म, गुरु, यात्रा","कर्म, नौकरी, व्यवसाय, प्रतिष्ठा","लाभ, आय, मित्र, इच्छाएँ","व्यय, विदेश, एकांत, मोक्ष"];
const fmt=(v:any)=>v==null||v===""?"—":v instanceof Date?v.toLocaleDateString("hi-IN"):String(v);
const dateFmt=(v:any)=>{if(!v)return "—";const d=new Date(v);return Number.isNaN(d.getTime())?fmt(v):d.toLocaleDateString("hi-IN",{day:"2-digit",month:"short",year:"numeric"});};
const list=(v:any)=>Array.isArray(v)?v:[];
function Card({title,children}:{title:string;children:React.ReactNode}){return <section className="card"><h2>{title}</h2>{children}</section>}
const SIGN_KEYS=["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const SIGN_HI=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुंभ","मीन"];
const PLANET_SHORT:Record<string,string>={Sun:"सू",Moon:"चं",Mars:"मं",Mercury:"बु",Jupiter:"गु",Venus:"शु",Saturn:"श",Rahu:"रा",Ketu:"के",Uranus:"यू",Neptune:"ने",Pluto:"प्ल"};
const signIndex=(v:any):number=>{if(typeof v==="number"&&v>=1&&v<=12)return v-1;const s=String(v??"").trim();const en=SIGN_KEYS.findIndex(x=>x.toLowerCase()===s.toLowerCase());if(en>=0)return en;return SIGN_HI.indexOf(s);};
const planetHouse=(p:any,k:any):number=>{const asc=signIndex(k?.ascendant?.rashiName??k?.ascendant?.sign??k?.ascendant?.rashi);const pos=signIndex(p?.rashiName??p?.signName??p?.rashi);if(asc>=0&&pos>=0)return (pos-asc+12)%12+1;const direct=Number(p?.house);return Number.isInteger(direct)&&direct>=1&&direct<=12?direct:0;};
function NorthChart({houses,planets,ascendant}:any){
 const spots=[[150,67],[75,37],[37,75],[75,150],[37,225],[75,263],[150,233],[225,263],[263,225],[225,150],[263,75],[225,37]];
 const lines=["M150 0 L300 150 L150 300 L0 150 Z","M0 0 L150 150 L300 0","M300 0 L150 150 L300 300","M300 300 L150 150 L0 300","M0 300 L150 150 L0 0"];
 const normalized=Object.entries(planets||{});
 return <div className="chartWrap"><svg viewBox="0 0 300 300" role="img" aria-label="उत्तर भारतीय जन्म कुंडली" className="northChart"><rect x="2" y="2" width="296" height="296" fill="#fffaf0" stroke="#8b5b25" strokeWidth="2"/>{lines.map((d,i)=><path key={i} d={d} fill="none" stroke="#8b5b25" strokeWidth="1.3"/>)}{spots.map(([x,y],i)=>{const h=houses[i]||{};const houseNo=i+1;const raw=h.rashiName||h.signName||h.rashi;const ascIdx=signIndex(ascendant?.rashiName??ascendant?.sign??ascendant?.rashi);const idx=signIndex(raw)>=0?signIndex(raw):(ascIdx>=0?(ascIdx+i)%12:-1);const label=idx>=0?SIGN_HI[idx]:"राशि?";const ps=normalized.filter(([name,p]:any)=>planetHouse(p,{ascendant})===houseNo).map(([name]:any)=>PLANET_SHORT[name]||name);return <g key={i}><text x={x} y={y-9} textAnchor="middle" fontSize="9" fill="#87551e">{houseNo} भाव</text><text x={x} y={y+3} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#35291d">{label}</text><text x={x} y={y+15} textAnchor="middle" fontSize="8" fill="#5d452d">{ps.join(" ")||"—"}</text></g>})}<text x="150" y="154" textAnchor="middle" fontSize="10" fill="#a16b2c">ॐ</text></svg></div>;
}
export default function Home(){
 const [pin,setPin]=useState(""); const [unlocked,setUnlocked]=useState(false);
 const [name,setName]=useState(""); const [date,setDate]=useState(""); const [time,setTime]=useState("06:00"); const [place,setPlace]=useState("");
 const [data,setData]=useState<any>(null); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
 const [tab,setTab]=useState("overview"); const [question,setQuestion]=useState(""); const [answer,setAnswer]=useState(""); const [savedProfiles,setSavedProfiles]=useState<any[]>([]); const [selectedProfile,setSelectedProfile]=useState(""); const [savedReports,setSavedReports]=useState<any[]>([]); const [selectedReport,setSelectedReport]=useState(""); const [profileStatus,setProfileStatus]=useState(""); const [printAll,setPrintAll]=useState(false);
 async function login(){setError("");try{const r=await fetch("https://yavdglnzzeqstbacweiw.supabase.co/functions/v1/gyansiddhi-access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"unlock",pin}),credentials:"include"});const j=await r.json();if(!r.ok||j.ok!==true)throw Error(j.error||"PIN सत्यापित नहीं हुआ");setUnlocked(true);await loadProfiles();await loadReports();}catch(e:any){setError(e.message||"प्रवेश नहीं हो पाया");}}
 const DATA_URL="https://yavdglnzzeqstbacweiw.supabase.co/functions/v1/gyansiddhi-data";
 async function profileCall(payload:any){const r=await fetch(DATA_URL,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"include",body:JSON.stringify(payload)});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.error||"प्रोफाइल सेवा उपलब्ध नहीं है");return j;}
 async function loadProfiles(){try{const j=await profileCall({action:"list"});setSavedProfiles(j.profiles||[]);setProfileStatus("");}catch(e:any){setProfileStatus(e.message||"सेव प्रोफाइल नहीं खुलीं");}}
 async function loadReports(){try{const j=await profileCall({action:"list_reports"});setSavedReports(j.reports||[]);}catch(e:any){setProfileStatus(e.message||"सुरक्षित रिपोर्ट नहीं खुलीं");}}
 async function saveProfile(){try{const g=await fetch("/api/geocode?q="+encodeURIComponent(place));const gj=await g.json();if(!g.ok)throw Error(gj.error||"जन्म स्थान नहीं मिला");const lat=gj.lat,lon=gj.lon;const j=await profileCall({action:"save",id:selectedProfile||undefined,full_name:name,birth_date:date,birth_time:time,birth_place:place,latitude:Number(lat),longitude:Number(lon)});setSavedProfiles(prev=>[j.profile,...prev.filter(x=>x.id!==j.profile.id)]);setSelectedProfile(j.profile.id);setProfileStatus("जन्म विवरण सुरक्षित हो गया।");}catch(e:any){setProfileStatus(e.message||"सेव नहीं हो पाया");}}
 function loadProfile(){const p=savedProfiles.find(x=>x.id===selectedProfile);if(!p)return;setName(p.full_name||"");setDate(String(p.birth_date||"").slice(0,10));setTime(String(p.birth_time||"").slice(0,5));setPlace(p.birth_place||"");setData(null);setProfileStatus("जन्म विवरण फॉर्म में लोड हो गया। अब कुंडली बनाएं।");}
 async function removeProfile(){if(!selectedProfile)return;try{await profileCall({action:"delete",id:selectedProfile});setSavedProfiles(prev=>prev.filter(x=>x.id!==selectedProfile));setSelectedProfile("");setProfileStatus("प्रोफाइल हटाई गई।");}catch(e:any){setProfileStatus(e.message||"हटाया नहीं जा सका");}}
 function printFullReport(){setPrintAll(true);window.setTimeout(()=>{window.print();setPrintAll(false);},350);}

 async function generate(){setBusy(true);setError("");setData(null);try{const g=await fetch("/api/geocode?q="+encodeURIComponent(place));const gj=await g.json();if(!g.ok)throw Error(gj.error||"जन्म स्थान नहीं मिला");const r=await fetch("/api/kundli",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,date,time,place,lat:gj.lat,lon:gj.lon})});const j=await r.json();if(!r.ok||!j.success)throw Error(j.error||"कुंडली गणना नहीं हो सकी");setData(j);setTab("overview");}catch(e:any){setError(e.message||"गणना में समस्या");}finally{setBusy(false);}}
 const k=data?.kundli||{}; const planets=k.planets||{}; const houses=useMemo<any[]>(()=>{const asc=signIndex(k.ascendant?.rashiName??k.ascendant?.sign??k.ascendant?.rashi);return Array.from({length:12},(_,i)=>({number:i+1,rashiName:asc>=0?SIGN_KEYS[(asc+i)%12]:"",planets:Object.entries(planets).filter(([,p]:any)=>planetHouse(p,k)===i+1).map(([n])=>n)}));},[k.ascendant,planets]);
 const report=useMemo(()=>{if(!data)return "";const lordMap:Record<string,string>={Aries:"Mars",Taurus:"Venus",Gemini:"Mercury",Cancer:"Moon",Leo:"Sun",Virgo:"Mercury",Libra:"Venus",Scorpio:"Mars",Sagittarius:"Jupiter",Capricorn:"Saturn",Aquarius:"Saturn",Pisces:"Jupiter"};const hi=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुंभ","मीन"];const ascIdx=signIndex(k.ascendant?.rashiName??k.ascendant?.sign??k.ascendant?.rashi);const entries=Object.entries(planets) as [string,any][];const rows=entries.map(([n,p])=>{const ix=signIndex(p?.rashiName??p?.signName??p?.rashi);const h=planetHouse(p,k);return "- "+(PLANETS[n]||n)+": "+(ix>=0?hi[ix]:"राशि उपलब्ध नहीं")+", "+(h?h+"वाँ भाव":"भाव उपलब्ध नहीं")+", "+fmt(p?.degree)+"° "+fmt(p?.minute)+"′"+(p?.isRetrograde?" (वक्री)":"")+(p?.nakshatra?", नक्षत्र "+p.nakshatra:"");});const houseRows=Array.from({length:12},(_,i)=>{const ix=ascIdx>=0?(ascIdx+i)%12:-1;const sign=ix>=0?SIGN_KEYS[ix]:"";const lord=lordMap[sign];const lordPos=lord?planets[lord]:null;const occupied=entries.filter(([n,p])=>planetHouse(p,k)===i+1).map(([n])=>PLANETS[n]||n);return "- "+(i+1)+"वाँ भाव ("+(ix>=0?hi[ix]:"लग्न राशि उपलब्ध नहीं")+"): "+HOUSE_TOPICS[i]+". भावेश: "+(PLANETS[lord]||"अज्ञात")+(lordPos?", "+(PLANETS[lord]||lord)+" "+(planetHouse(lordPos,k)||"—")+"वें भाव में":"; भावेश की स्थिति उपलब्ध नहीं")+". स्थित ग्रह: "+(occupied.join(", ")||"कोई नहीं")+".";
});const ds=list(k.dasha?.mahadashas);const current=ds.find((d:any)=>new Date(d.startTime).getTime()<=Date.now()&&new Date(d.endTime).getTime()>=Date.now());const antar=current&&list(current.antars).find((a:any)=>new Date(a.startTime).getTime()<=Date.now()&&new Date(a.endTime).getTime()>=Date.now());return ["# कुंडली-आधारित तथ्यात्मक वैदिक रिपोर्ट","","> यह रिपोर्ट उपलब्ध गणना-डेटा का व्यवस्थित ज्योतिषीय पठन है। इसमें अप्रमाणित स्कोर, निश्चित विवाह-वर्ष, धन-गारंटी या सरकारी नौकरी के दावे शामिल नहीं किए गए हैं।","", "## 1. जन्म आधार","- लग्न: "+(ascIdx>=0?hi[ascIdx]:"गणना डेटा में उपलब्ध नहीं")+".","- चंद्र राशि: "+(signIndex(planets.Moon?.rashiName)>=0?hi[signIndex(planets.Moon.rashiName)]:"उपलब्ध नहीं")+".","- जन्म नक्षत्र: "+fmt(planets.Moon?.nakshatra)+".","- गणना: लाहिड़ी अयनांश, Whole Sign भाव पद्धति.","","## 2. ग्रहों की वास्तविक स्थिति",...rows,"","## 3. बारह भाव और उनके स्वामी",...houseRows,"","## 4. वर्तमान विंशोत्तरी दशा",current?"- महादशा: "+(PLANETS[current.planet]||current.planet)+" ("+dateFmt(current.startTime)+" से "+dateFmt(current.endTime)+")."+(antar?" अंतर्दशा: "+(PLANETS[antar.planet]||antar.planet)+".":""):"- उपलब्ध दशा डेटा से वर्तमान महादशा निश्चित नहीं की जा सकी.","","## 5. व्याख्या की सीमाएँ","- भाव का फल केवल उसमें ग्रह होने या न होने से तय नहीं होता; भावेश, ग्रह-दृष्टि, योग, दशा, नवांश और अन्य वर्ग कुंडलियों का संयुक्त परीक्षण आवश्यक है।","- विवाह, करियर, स्वास्थ्य और धन के बारे में निश्चित निष्कर्ष देने से पहले संबंधित दशा, दृष्टि और वर्ग कुंडली की पुष्टि आवश्यक है।","- इस संस्करण में परस्पर विरोधी स्वचालित स्कोर और मनगढ़ंत समय-सीमाएँ हटाई गई हैं।","- स्वास्थ्य, निवेश, विवाह या कानूनी निर्णय केवल ज्योतिषीय व्याख्या के आधार पर न लें।"].join("\n");},[data,k,planets]);
 async function saveReport(){
  if(!data)return;
  const b=data.birthDetails||{};
  try{
   const j=await profileCall({action:"save_report",profile_id:selectedProfile||null,full_name:b.name||"",birth_date:String(b.date||""),birth_time:String(b.time||""),birth_place:String(b.place||""),latitude:Number(b.lat),longitude:Number(b.lon),kundli_data:data.kundli,report_markdown:report,report_error:data.reportError||""});
   setSavedReports(prev=>[j.report,...prev.filter(x=>x.id!==j.report.id)]);
   setSelectedReport(j.report.id);
   setProfileStatus("पूरी कुंडली रिपोर्ट सुरक्षित हो गई।");
  }catch(e:any){setProfileStatus(e.message||"रिपोर्ट सुरक्षित नहीं हो पाई");}
 }
 async function loadSavedReport(){
  if(!selectedReport)return;
  try{
   const j=await profileCall({action:"get_report",id:selectedReport});const r=j.report;
   const birth={name:r.full_name,date:String(r.birth_date).slice(0,10),time:String(r.birth_time).slice(0,5),place:r.birth_place,lat:r.latitude,lon:r.longitude};
   setName(birth.name);setDate(birth.date);setTime(birth.time);setPlace(birth.place);
   setData({success:true,birthDetails:birth,calculationConfig:{ayanamsa:"Lahiri",houseSystem:"WholeSign"},kundli:r.kundli_data,report:{formattedMarkdown:r.report_markdown||""},reportError:r.report_error||null});
   setTab("overview");setAnswer("");setQuestion("");setProfileStatus("सुरक्षित कुंडली रिपोर्ट लोड हो गई।");
  }catch(e:any){setProfileStatus(e.message||"रिपोर्ट लोड नहीं हो पाई");}
 }
 async function deleteSavedReport(){
  if(!selectedReport)return;
  try{await profileCall({action:"delete_report",id:selectedReport});setSavedReports(prev=>prev.filter(x=>x.id!==selectedReport));setSelectedReport("");setProfileStatus("सुरक्षित रिपोर्ट हटाई गई।");}
  catch(e:any){setProfileStatus(e.message||"रिपोर्ट हटाई नहीं जा सकी");}
 }
 function ask(){
  const q=question.trim();if(!q)return;
  const s=q.toLowerCase();
  const topics=[
   {keys:/नौकरी|करियर|व्यवसाय|बिजनेस|काम|कर्म|career|business|job|profession/,house:10,title:"करियर, नौकरी और व्यवसाय"},
   {keys:/धन|पैसा|आय|कमाई|बचत|wealth|money|finance/,house:2,title:"धन, बचत और आर्थिक स्थिति"},
   {keys:/विवाह|शादी|जीवनसाथी|प्रेम|love|marriage|relationship/,house:7,title:"विवाह और संबंध"},
   {keys:/संतान|शिक्षा|पढ़ाई|बच्चे|education|child/,house:5,title:"शिक्षा और संतान"},
   {keys:/स्वास्थ्य|रोग|बीमारी|health|सेहत/,house:6,title:"स्वास्थ्य और चुनौतियाँ"},
   {keys:/विदेश|यात्रा|भाग्य|धर्म|गुरु|foreign|travel/,house:9,title:"भाग्य, धर्म और यात्रा"},
   {keys:/घर|मकान|जमीन|संपत्ति|वाहन|property|home/,house:4,title:"घर, संपत्ति और सुख"},
   {keys:/भाई|बहन|साहस|कम्युनिकेशन|communication/,house:3,title:"पराक्रम और भाई-बहन"},
   {keys:/लाभ|मुनाफा|नेटवर्क|मित्र|income|gain/,house:11,title:"लाभ और आय"},
   {keys:/विदेशी|खर्च|मोक्ष|नींद|व्यय|expense/,house:12,title:"व्यय, विदेश और एकांत"},
   {keys:/स्वभाव|व्यक्तित्व|लग्न|जीवन|personality/,house:1,title:"स्वभाव और जीवन दिशा"},
   {keys:/गुप्त|अचानक|विरासत|रिसर्च|आयु|transformation/,house:8,title:"परिवर्तन, शोध और विरासत"}
  ];
  const topic=topics.find(x=>x.keys.test(s))||{house:1,title:"सामान्य कुंडली विश्लेषण"};
  const index=topic.house-1,h=houses[index]||{};
  const signOrder=["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
  const signHindi=["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुंभ","मीन"];
  const lords:Record<string,string>={Aries:"Mars",Taurus:"Venus",Gemini:"Mercury",Cancer:"Moon",Leo:"Sun",Virgo:"Mercury",Libra:"Venus",Scorpio:"Mars",Sagittarius:"Jupiter",Capricorn:"Saturn",Aquarius:"Saturn",Pisces:"Jupiter"};
  const rawSign=h.rashiName||h.signName||(typeof h.rashi==="number"?signOrder[(h.rashi-1+12)%12]:h.rashi);
  const sign=String(rawSign||"");
  const lord=lords[sign]||"";
  const lordData=lord?planets[lord]:null;
  const occupants=Object.entries(planets).filter(([,p]:any)=>planetHouse(p,k)===topic.house).map(([n,p]:any)=>(PLANETS[n]||n)+" — "+(SIGNS[p?.rashiName]||p?.rashiName||"राशि विवरण अनुपलब्ध")+(p?.isRetrograde?" (वक्री)":""));
  const moon=planets.Moon||{};
  const now=Date.now();
  const maha=list(k.dasha?.mahadashas).find((d:any)=>new Date(d.startTime).getTime()<=now&&new Date(d.endTime).getTime()>=now);
  const antar=maha&&list(maha.antars).find((a:any)=>new Date(a.startTime).getTime()<=now&&new Date(a.endTime).getTime()>=now);
  const dashaText=maha?"वर्तमान महादशा: "+(PLANETS[maha.planet]||maha.planet)+" ("+dateFmt(maha.startTime)+" से "+dateFmt(maha.endTime)+")"+(antar?"। अंतर्दशा: "+(PLANETS[antar.planet]||antar.planet):""):"वर्तमान चल रही दशा की तारीखें उपलब्ध गणना में नहीं मिलीं।";
  const remedies:Record<number,string>={
   10:"परंपरागत उपाय: प्रतिदिन कार्य शुरू करने से पहले सूर्य को जल अर्पित करें और रविवार को आदित्य हृदय स्तोत्र या ‘ॐ घृणि सूर्याय नमः’ का जप करें। नौकरी/व्यवसाय में नियमितता और वरिष्ठों के प्रति सम्मान रखें।",
   2:"परंपरागत उपाय: शुक्रवार को लक्ष्मी-नारायण का स्मरण करें, भोजन/अन्न का यथाशक्ति दान करें और वाणी में संयम रखें। आय-व्यय का लिखित बजट बनाएं।",
   7:"परंपरागत उपाय: शुक्रवार को स्वच्छता, संबंधों में पारदर्शिता और जीवनसाथी का सम्मान रखें। ‘ॐ शुं शुक्राय नमः’ का श्रद्धापूर्वक जप किया जा सकता है।",
   5:"परंपरागत उपाय: गुरुवार को गुरुजनों का सम्मान करें, विद्यार्थियों को पुस्तक/शिक्षा सामग्री दान करें और ‘ॐ बृं बृहस्पतये नमः’ का जप करें।",
   6:"परंपरागत उपाय: जरूरतमंदों की सेवा, स्वच्छ दिनचर्या और नियमित स्वास्थ्य-जाँच को प्राथमिकता दें। मंगलवार को हनुमान चालीसा का पाठ कर सकते हैं।",
   9:"परंपरागत उपाय: गुरुवार को गुरुजनों का आदर, पीली दाल का दान और अध्ययन/सेवा का संकल्प रखें।",
   4:"परंपरागत उपाय: माता का सम्मान, घर में शांति और सोमवार को शिव-स्मरण करें।",
   11:"परंपरागत उपाय: अपनी आय का कुछ भाग सेवा/दान में लगाएं और मित्रता व नेटवर्क में स्पष्टता रखें।",
   1:"परंपरागत उपाय: सूर्योदय के समय दिनचर्या, सूर्य को जल और नियमित साधना अपनाएं।"
  };
  const output=[
   "प्रश्न का विषय: "+topic.title,
   "1. संबंधित भाव: "+HOUSE_NAMES[index]+" भाव ("+topic.house+"वाँ)। विषय: "+HOUSE_TOPICS[index]+".",
   "2. भाव की राशि: "+(signHindi[signOrder.indexOf(sign)]||SIGNS[sign]||sign||"गणना में उपलब्ध नहीं")+".",
   "3. भावेश: "+(PLANETS[lord]||"भावेश निर्धारित नहीं")+(lordData?"। "+(PLANETS[lord]||lord)+" "+(lordData.house?lordData.house+"वें भाव में":"की स्थिति")+"; राशि "+(SIGNS[lordData.rashiName]||lordData.rashiName||"उपलब्ध नहीं")+"; नक्षत्र "+(lordData.nakshatra||"उपलब्ध नहीं")+".":"। भावेश की स्थिति उपलब्ध ग्रह-डेटा में नहीं मिली।"),
   "4. भाव में स्थित ग्रह: "+(occupants.join("; ")||"इस भाव में कोई ग्रह सूचीबद्ध नहीं है। खाली भाव का अर्थ यह नहीं कि उसका फल नहीं मिलता; भावेश, दृष्टि और दशा भी देखनी होती है."),
   "5. जन्म-कुंडली के सहायक संकेत: लग्न "+(SIGNS[k.ascendant?.rashiName]||k.ascendant?.rashiName||"अज्ञात")+"; चंद्र राशि "+(SIGNS[moon.rashiName]||moon.rashiName||"अज्ञात")+"; जन्म नक्षत्र "+(moon.nakshatra||"अज्ञात")+".",
   "6. वर्तमान दशा: "+dashaText,
   "7. व्यावहारिक दिशा: इस विषय में निर्णय लेते समय कुंडली को संकेतात्मक पारंपरिक पठन मानें। वास्तविक परिस्थितियों, कौशल, संसाधनों और विशेषज्ञ सलाह को प्राथमिकता दें।"
  ];
  if(remedies[topic.house])output.push("8. सरल पारंपरिक उपाय: "+remedies[topic.house]+" महंगे रत्न या बड़े खर्च वाले अनुष्ठान केवल इस उत्तर के आधार पर न करें।");
  output.push("सीमा: यह बिना बाहरी AI मॉडल के स्थानीय कुंडली-आधारित विश्लेषण है; यह हर योग, ग्रह-दृष्टि, अष्टकवर्ग और सभी वर्ग कुंडलियों का पूर्ण निर्णय नहीं करता। इसे निश्चित भविष्यवाणी न मानें।");
  setAnswer(output.join("\n\n"));
 }
 if(!unlocked)return <main className="shell"><header className="brand"><div className="om">ॐ</div><h1>ज्ञानसिद्धि</h1><p>वैदिक ज्योतिष • निजी ज्योतिष केंद्र</p></header><Card title="निजी प्रवेश"><p>अपना 6 अंकों का PIN दर्ज करें</p><input type="password" inputMode="numeric" maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="••••••"/><button disabled={pin.length!==6} onClick={login}>प्रवेश करें</button>{error&&<p className="error">{error}</p>}</Card></main>;
 const tabs=[["overview","सारांश"],["chart","जन्म कुंडली"],["planets","ग्रह स्थिति"],["houses","12 भाव"],["dasha","महादशा"],["vargas","D9 / D10"],["predictions","विस्तृत फलादेश"],["qa","प्रश्नोत्तर"]];
 return <main className="shell"><header className="top"><div><div className="smallbrand">ॐ ज्ञानसिद्धि</div><h1>जन्म कुंडली एवं फलादेश</h1><p>लाहिड़ी अयनांश • वैदिक पाराशरी पद्धति</p></div>{data&&<button className="outline" onClick={printFullReport}>पूरी रिपोर्ट PDF / प्रिंट</button>}</header>
 {printAll&&data&&<section className="printOnly">
 <h1>ॐ ज्ञानसिद्धि — सम्पूर्ण जन्म कुंडली रिपोर्ट</h1>
 <p><b>नाम:</b> {fmt(data.birthDetails?.name)}　 <b>जन्म तारीख:</b> {fmt(data.birthDetails?.date)}　 <b>समय:</b> {fmt(data.birthDetails?.time)}</p>
 <p><b>जन्म स्थान:</b> {fmt(data.birthDetails?.place)}　 <b>निर्देशांक:</b> {fmt(data.birthDetails?.lat)}, {fmt(data.birthDetails?.lon)}</p>
 <p>अयनांश: लाहिड़ी · भाव पद्धति: Whole Sign · रिपोर्ट तैयार: {new Date().toLocaleString("hi-IN")}</p>
 <h2>1. जन्म कुंडली (D1)</h2><NorthChart houses={houses} planets={planets} ascendant={k.ascendant}/>
 <h2>2. ग्रह स्थिति</h2><div className="tablewrap"><table><thead><tr><th>ग्रह</th><th>राशि</th><th>नक्षत्र</th><th>भाव</th><th>अंश</th><th>स्थिति</th></tr></thead><tbody>{Object.entries(planets).map(([n,p]:any)=><tr key={n}><td>{PLANETS[n]||n}</td><td>{SIGNS[p.rashiName]||fmt(p.rashiName)}</td><td>{fmt(p.nakshatra)}</td><td>{fmt(planetHouse(p,k)||"—")}</td><td>{fmt(p.degree)}° {fmt(p.minute)}′</td><td>{p.isRetrograde?"वक्री":fmt(p.dignity)}</td></tr>)}</tbody></table></div>
 <h2>3. सभी 12 भाव</h2><div className="housegrid">{houses.map((h:any,i:number)=>{const names=Array.isArray(h.planets)?h.planets.map((p:any)=>PLANETS[p]||p):Object.entries(planets).filter(([,p]:any)=>planetHouse(p,k)===i+1).map(([n])=>PLANETS[n]||n);const raw=h.rashiName||h.signName||h.rashi;const numeric=Number(raw);const signLabel=SIGNS[raw]||(Number.isInteger(numeric)&&numeric>=1&&numeric<=12?["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुंभ","मीन"][numeric-1]:fmt(raw));return <article className="house" key={i}><b>{HOUSE_NAMES[i]} भाव · {i+1}</b><strong>{signLabel}</strong><p>{HOUSE_TOPICS[i]}</p><p>ग्रह: {names.join(" • ")||"कोई ग्रह नहीं"}</p></article>})}</div>
 <h2>4. विंशोत्तरी महादशा, अंतर्दशा एवं प्रत्यंतरदशा</h2>{list(k.dasha?.mahadashas).length?list(k.dasha.mahadashas).map((d:any,i:number)=><article className="dasha" key={i}><b>{PLANETS[d.planet]||fmt(d.planet)} महादशा:</b> {dateFmt(d.startTime)} — {dateFmt(d.endTime)}{list(d.antars).map((a:any,j:number)=><p key={j}>　{PLANETS[a.planet]||fmt(a.planet)} अंतर्दशा: {dateFmt(a.startTime)} — {dateFmt(a.endTime)}{list(a.pratyantars).map((p:any,z:number)=><span key={z}>　|　{PLANETS[p.planet]||fmt(p.planet)} प्रत्यंतर: {dateFmt(p.startTime)} — {dateFmt(p.endTime)}</span>)}</p>)}</article>):<p>दशा डेटा उपलब्ध नहीं है।</p>}
 <h2>5. नवांश (D9)</h2><Varga title="नवांश कुंडली (D9)" chart={k.vargas?.d9}/>
 <h2>6. दशमांश (D10)</h2><Varga title="दशमांश कुंडली (D10)" chart={k.vargas?.d10}/><h2>6A. चंद्र कुंडली</h2><Varga title="चंद्र कुंडली" chart={k.chandraKundli}/><h2>6B. सूर्य कुंडली</h2><Varga title="सूर्य कुंडली" chart={k.suryaKundli}/>
 <h2>7. विस्तृत फलादेश एवं उपाय</h2>{report?<pre className="report">{report}</pre>:<p>विस्तृत रिपोर्ट उपलब्ध नहीं है। {data.reportError||""}</p>}
 <h2>8. प्रश्नोत्तर</h2>{answer?<><p><b>प्रश्न:</b> {question}</p><pre className="answer">{answer}</pre></>:<p>अभी कोई प्रश्नोत्तर तैयार नहीं किया गया।</p>}
 <p className="muted">नोट: ज्योतिषीय व्याख्या पारंपरिक मान्यताओं पर आधारित है, निश्चित या वैज्ञानिक रूप से प्रमाणित भविष्यवाणी नहीं। स्वास्थ्य, वित्त और कानूनी निर्णय में संबंधित विशेषज्ञ की सलाह प्राथमिक है।</p>
 </section>}
 <Card title="जन्म विवरण"><div className="savedRow"><label>पहले से सुरक्षित जन्म विवरण<select value={selectedProfile} onChange={e=>setSelectedProfile(e.target.value)}><option value="">नई कुंडली / प्रोफाइल चुनें</option>{savedProfiles.map((p:any)=><option key={p.id} value={p.id}>{p.full_name||"बिना नाम"} · {p.birth_date} · {p.birth_place}</option>)}</select></label><button type="button" className="outline" disabled={!selectedProfile} onClick={loadProfile}>लोड करें</button><button type="button" className="outline" disabled={!selectedProfile} onClick={removeProfile}>हटाएं</button></div><div className="savedRow"><label>सुरक्षित कुंडली रिपोर्ट<select value={selectedReport} onChange={e=>setSelectedReport(e.target.value)}><option value="">रिपोर्ट चुनें</option>{savedReports.map((r:any)=><option key={r.id} value={r.id}>{r.full_name||"बिना नाम"} · {r.birth_date} · {r.birth_place}</option>)}</select></label><button type="button" className="outline" disabled={!selectedReport} onClick={loadSavedReport}>रिपोर्ट खोलें</button><button type="button" className="outline" disabled={!selectedReport} onClick={deleteSavedReport}>रिपोर्ट हटाएं</button></div><div className="formgrid"><label>नाम<input value={name} onChange={e=>setName(e.target.value)} placeholder="नाम"/></label><label>जन्म तारीख<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>जन्म समय<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><label>जन्म स्थान<input value={place} onChange={e=>setPlace(e.target.value)} placeholder="शहर, जिला, राज्य"/></label></div><div className="actionRow"><button disabled={busy||!date||!place} onClick={generate}>{busy?"गणना हो रही है…":"कुंडली बनाएं"}</button><button type="button" className="outline" disabled={!date||!place} onClick={saveProfile}>जन्म विवरण सुरक्षित करें</button>{data&&<button type="button" className="outline" onClick={saveReport}>पूरी कुंडली रिपोर्ट सुरक्षित करें</button>}</div>{profileStatus&&<p className="muted">{profileStatus}</p>}{error&&<p className="error">{error}</p>}</Card>
 {data&&<><nav className="tabs">{tabs.map(([id,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}</nav>
 {tab==="overview"&&<><Card title="जन्म कुंडली का सार"><div className="stats"><div><small>लग्न</small><b>{SIGNS[k.ascendant?.rashiName||k.ascendant?.sign]||fmt(k.ascendant?.rashiName)}</b><span>{fmt(k.ascendant?.degree)}° {fmt(k.ascendant?.minute)}′</span></div><div><small>चंद्र राशि</small><b>{SIGNS[planets.Moon?.rashiName]||fmt(planets.Moon?.rashiName)}</b><span>{fmt(planets.Moon?.nakshatra)}</span></div><div><small>जन्म नक्षत्र</small><b>{fmt(planets.Moon?.nakshatra)}</b><span>चरण {fmt(planets.Moon?.nakshatraPada)}</span></div></div></Card><Card title="ग्रहों का संक्षिप्त विवरण"><div className="tablewrap"><table><thead><tr><th>ग्रह</th><th>राशि</th><th>भाव</th><th>अंश</th></tr></thead><tbody>{Object.entries(planets).map(([n,p]:any)=><tr key={n}><td>{PLANETS[n]||n}</td><td>{SIGNS[p.rashiName]||fmt(p.rashiName)}</td><td>{fmt(planetHouse(p,k)||"—")}</td><td>{fmt(p.degree)}° {fmt(p.minute)}′</td></tr>)}</tbody></table></div></Card></>}
 {tab==="chart"&&<Card title="उत्तर भारतीय जन्म कुंडली (D1)"><NorthChart houses={houses} planets={planets} ascendant={k.ascendant}/><div className="tablewrap"><table><thead><tr><th>ग्रह</th><th>राशि</th><th>Whole Sign भाव</th><th>अंश</th></tr></thead><tbody>{Object.entries(planets).map(([n,p]:any)=><tr key={n}><td>{PLANETS[n]||n}</td><td>{SIGNS[p.rashiName]||fmt(p.rashiName)}</td><td>{fmt(planetHouse(p,k)||"—")}</td><td>{fmt(p.degree)}° {fmt(p.minute)}′</td></tr>)}</tbody></table></div><p className="muted">भाव लग्न राशि और ग्रह की राशि से Whole Sign पद्धति में निकाले गए हैं।</p></Card>}
 {tab==="planets"&&<Card title="ग्रहों की विस्तृत स्थिति"><div className="tablewrap"><table><thead><tr><th>ग्रह</th><th>राशि</th><th>नक्षत्र</th><th>भाव</th><th>अंश</th><th>स्थिति</th></tr></thead><tbody>{Object.entries(planets).map(([n,p]:any)=><tr key={n}><td>{PLANETS[n]||n}</td><td>{SIGNS[p.rashiName]||fmt(p.rashiName)}</td><td>{fmt(p.nakshatra)}</td><td>{fmt(planetHouse(p,k)||"—")}</td><td>{fmt(p.degree)}° {fmt(p.minute)}′</td><td>{p.isRetrograde?"वक्री":fmt(p.dignity)}</td></tr>)}</tbody></table></div></Card>}
 {tab==="houses"&&<Card title="सभी 12 भाव"><div className="housegrid">{houses.map((h:any,i:number)=>{const names=Array.isArray(h.planets)?h.planets.map((p:any)=>PLANETS[p]||p):Object.entries(planets).filter(([,p]:any)=>planetHouse(p,k)===i+1).map(([n])=>PLANETS[n]||n);return <article className="house" key={i}><b>{HOUSE_NAMES[i]} भाव · {i+1}</b><strong>{SIGNS[h.rashiName||h.signName||h.rashi]||(Number.isInteger(Number(h.rashi))&&Number(h.rashi)>=1&&Number(h.rashi)<=12?["मेष","वृषभ","मिथुन","कर्क","सिंह","कन्या","तुला","वृश्चिक","धनु","मकर","कुंभ","मीन"][Number(h.rashi)-1]:fmt(h.rashiName||h.signName||h.rashi))}</strong><p>{HOUSE_TOPICS[i]}</p><p>ग्रह: {names.join(" • ")||"कोई ग्रह नहीं"}</p></article>})}</div></Card>}
 {tab==="dasha"&&<Card title="विंशोत्तरी महादशा एवं अंतर्दशा">{list(k.dasha?.mahadashas).length?list(k.dasha.mahadashas).map((d:any,i:number)=><article className="dasha" key={i}><div><b>{PLANETS[d.planet]||fmt(d.planet)} महादशा</b><span>{dateFmt(d.startTime)} — {dateFmt(d.endTime)}</span></div>{list(d.antars).length>0&&<details><summary>अंतर्दशा देखें ({d.antars.length})</summary><ul>{d.antars.map((a:any,j:number)=><li key={j}>{PLANETS[a.planet]||fmt(a.planet)}: {dateFmt(a.startTime)} — {dateFmt(a.endTime)}{list(a.pratyantars).length>0&&<ul>{a.pratyantars.map((p:any,z:number)=><li key={z}>{PLANETS[p.planet]||fmt(p.planet)}: {dateFmt(p.startTime)} — {dateFmt(p.endTime)}</li>)}</ul>}</li>)}</ul></details>}</article>):<p>दशा विवरण गणना परिणाम में उपलब्ध नहीं है।</p>}</Card>}
 {tab==="vargas"&&<><Varga title="नवांश कुंडली (D9)" chart={k.vargas?.d9}/><Varga title="दशमांश कुंडली (D10)" chart={k.vargas?.d10}/><Varga title="चंद्र कुंडली" chart={k.chandraKundli}/><Varga title="सूर्य कुंडली" chart={k.suryaKundli}/></>}
 {tab==="predictions"&&<Card title="विस्तृत वैदिक फलादेश एवं उपाय">{data.reportError&&<p className="error">{data.reportError}</p>}{report?<pre className="report">{report}</pre>:<p>इस जन्म विवरण के लिए विस्तृत रिपोर्ट उपलब्ध नहीं हो पाई। कृपया गणना दोबारा करें।</p>}<p className="muted">ज्योतिषीय निष्कर्ष पारंपरिक मान्यताओं पर आधारित हैं, निश्चित परिणाम या वैज्ञानिक रूप से प्रमाणित भविष्यवाणी नहीं।</p></Card>}
 {tab==="qa"&&<Card title="कुंडली आधारित प्रश्नोत्तर"><p>अपना प्रश्न लिखें। उत्तर उपलब्ध जन्म कुंडली, भाव स्थिति और रिपोर्ट के संदर्भ से तैयार होगा।</p><textarea value={question} onChange={e=>setQuestion(e.target.value)} rows={3} placeholder="जैसे: मेरे करियर और व्यवसाय के लिए कौन-सा समय अनुकूल है?"/><button onClick={ask} disabled={!question.trim()}>उत्तर देखें</button>{answer&&<pre className="answer">{answer}</pre>}</Card>}
 <Card title="गणना जानकारी"><p>अयनांश: लाहिड़ी · भाव पद्धति: Whole Sign</p><p>जन्म स्थान: {fmt(data.birthDetails?.place)} · निर्देशांक: {fmt(data.birthDetails?.lat)}, {fmt(data.birthDetails?.lon)}</p></Card></>}
 <footer>ज्ञानसिद्धि • वैदिक ज्योतिष</footer></main>;
}
function Varga({title,chart}:any){if(!chart)return <Card title={title}><p>यह कुंडली गणना परिणाम में उपलब्ध नहीं है।</p></Card>;const chartHouses=Array.isArray(chart.houses)?chart.houses:(chart.houses&&typeof chart.houses==="object"?Object.values(chart.houses):[]);return <Card title={title}><p>लग्न: {SIGNS[chart.ascendant?.rashiName]||fmt(chart.ascendant?.rashiName)}</p><NorthChart houses={chartHouses} planets={chart.planets||{}} ascendant={chart.ascendant}/><div className="tablewrap"><table><thead><tr><th>ग्रह</th><th>राशि</th><th>भाव</th></tr></thead><tbody>{Object.entries(chart.planets||{}).map(([n,p]:any)=><tr key={n}><td>{PLANETS[n]||n}</td><td>{SIGNS[p.rashiName]||fmt(p.rashiName)}</td><td>{fmt(p.house)}</td></tr>)}</tbody></table></div></Card>}
