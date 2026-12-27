import { json } from "../../_shared.js";
export async function onRequestGet({env,params}) {
  try {
    if (!env.NEWS_DB) throw new Error("NEWS_DB binding nedostaje");
    const slug=String(params.slug||"");
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return json({error:"Nevaljana oznaka turnira."},400);
    const item=await env.NEWS_DB.prepare(`SELECT id,slug,title,summary,description,start_at,end_at,location_name,location_address,maps_url,competition_type,status,registration_deadline,registration_url,invitation_path,results_path,results_url,cover_image_path FROM tournaments WHERE published=1 AND slug=?`).bind(slug).first();
    return item?json({item}):json({error:"Turnir nije pronađen."},404);
  } catch(e) { console.error("tournaments detail",e); return json({error:"Nije moguće dohvatiti turnir."},500); }
}
