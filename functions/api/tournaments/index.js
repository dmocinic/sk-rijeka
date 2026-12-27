import { json } from "../../_shared.js";
export async function onRequestGet({env}) {
  try {
    if (!env.NEWS_DB) throw new Error("NEWS_DB binding nedostaje");
    const {results=[]}=await env.NEWS_DB.prepare(`SELECT id,slug,title,summary,start_at,end_at,location_name,competition_type,status,registration_deadline,registration_url,invitation_path,results_path,results_url,cover_image_path FROM tournaments WHERE published=1 ORDER BY start_at ASC`).all();
    return json({items:results});
  } catch(e) { console.error("tournaments list",e); return json({error:"Nije moguće dohvatiti turnire."},500); }
}
