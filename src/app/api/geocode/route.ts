export async function GET(req: Request) {
 const q = new URL(req.url).searchParams.get("q") || "";
 if (!q.trim()) return Response.json({error:"जन्म स्थान डालें"},{status:400});
 try {
  const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q="+encodeURIComponent(q),{headers:{"User-Agent":"GyanSiddhiAstrology/1.0"}});
  const a = await r.json();
  if (!a?.length) return Response.json({error:"स्थान नहीं मिला"},{status:404});
  return Response.json({lat:Number(a[0].lat),lon:Number(a[0].lon),display_name:a[0].display_name});
 } catch { return Response.json({error:"स्थान खोजने में समस्या आई"},{status:502}); }
}