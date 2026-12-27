import {json} from "../../../_shared.js";
import {requireAdmin} from "../../_admin-auth.js";
import {columns,validateTournament,mutationAllowed,readBody,dbError} from "./_helpers.js";
export async function onRequestGet(c){
 const denied=await requireAdmin(c,json);if(denied)return denied;
 if(!c.env.NEWS_DB)return json({ok:false,message:"NEWS_DB nije konfiguriran."},500);
 try{const {results=[]}=await c.env.NEWS_DB.prepare("SELECT * FROM tournaments ORDER BY start_at DESC,id DESC LIMIT 200").all();return json({ok:true,tournaments:results})}catch(e){return dbError(e,json)}
}
export async function onRequestPost(c){
 const denied=await requireAdmin(c,json);if(denied)return denied;
 if(!mutationAllowed(c.request))return json({ok:false,message:"Nedopušten izvor zahtjeva."},403);
 if(!c.env.NEWS_DB)return json({ok:false,message:"NEWS_DB nije konfiguriran."},500);
 const body=await readBody(c.request);if(body.error)return json({ok:false,message:body.error},400);
 const checked=validateTournament(body.value);if(checked.error)return json({ok:false,message:checked.error},400);
 const v=checked.value;
 try{
  const exists=await c.env.NEWS_DB.prepare("SELECT id FROM tournaments WHERE slug=?").bind(v.slug).first();
  if(exists)return json({ok:false,message:"Slug već postoji."},409);
  const marks=columns.map(()=>"?").join(",");
  const row=await c.env.NEWS_DB.prepare(`INSERT INTO tournaments (${columns.join(",")},updated_at) VALUES (${marks},CURRENT_TIMESTAMP) RETURNING *`).bind(...columns.map(k=>v[k])).first();
  return json({ok:true,tournament:row},201);
 }catch(e){if(String(e).includes("UNIQUE"))return json({ok:false,message:"Slug već postoji."},409);return dbError(e,json)}
}
