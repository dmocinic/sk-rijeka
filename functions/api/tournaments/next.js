import { json } from "../../_shared.js";
export async function onRequestGet({env}) {
  try {
    if (!env.NEWS_DB) throw new Error("NEWS_DB binding nedostaje");
    const now=new Date().toISOString().replace(/\.\d{3}Z$/,"Z");
    const item=await env.NEWS_DB.prepare(`SELECT id,slug,title,summary,start_at,end_at,location_name,competition_type,status,registration_deadline,registration_url,invitation_path,results_path,results_url,cover_image_path FROM tournaments WHERE published=1 AND status!='cancelled' AND end_at>=? ORDER BY start_at ASC LIMIT 1`).bind(now).first();
    return json({item:item||null});
  } catch(e) { console.error("tournaments next",e); return json({error:"Nije moguće dohvatiti sljedeći turnir."},500); }
}
