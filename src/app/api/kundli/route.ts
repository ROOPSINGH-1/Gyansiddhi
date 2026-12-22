import { NextResponse } from "next/server";
import { getKundli, Observer } from "@prisri/jyotish";
export const runtime = "nodejs";
export async function POST(req: Request) {
 try {
  const b = await req.json();
  const dt = new Date(String(b.date) + "T" + String(b.time) + ":00+05:30");
  const lat = Number(b.lat), lon = Number(b.lon);
  if (!Number.isFinite(dt.getTime()) || !Number.isFinite(lat) || !Number.isFinite(lon)) return NextResponse.json({error:"जन्म विवरण या स्थान सही नहीं है"},{status:400});
  // Observer's third argument is elevation in metres, not the birth timestamp.
  const observer = new Observer(lat, lon, 0);
  const kundli = getKundli(dt, observer, {
   ayanamsa: "lahiri",
   houseSystem: "whole_sign",
   includeChalit: true,
   includeReferenceCharts: true,
   includeSpecialLagnas: true,
   includeArudhas: true
  } as any);
  return NextResponse.json({
   success:true,
   calculationConfig:{ayanamsa:"Lahiri",houseSystem:"WholeSign"},
   birthDetails:{name:b.name,date:b.date,time:b.time,place:b.place,rawDate:dt.toISOString(),lat,lon},
   kundli
  });
 } catch(e:any) {
  return NextResponse.json({error:e instanceof Error?e.message:"कुंडली गणना में समस्या आई"},{status:500});
 }
}