import {json} from "../../../_shared.js";
import {requireAdmin} from "../../_admin-auth.js";
import {columns,validateTournament,mutationAllowed,readBody,dbError} from "./_helpers.js";
export async function onRequestPut(c){
 const denied=await requireAdmin(c,json);if(denied)return denied;
 if(!mutationAllowed(c.request))return json({ok:false,message:"Nedopušten izvor zahtjeva."},403);
 if(!c.env.NEWS_DB)return json({ok:false,message:"NEWS_DB nije konfiguriran."},500);
 const id=Number(c.params.id);if(!Number.isSafeInteger(id)||id<=0)return json({ok:false,message:"Nevaljan ID."},400);
 const body=await readBody(c.request);if(body.error)return json({ok:false,message:body.error},400);
 const checked=validateTournament(body.value);if(checked.error)return json({ok:false,message:checked.error},400);
 const v=checked.value;
 try{
  const conflict=await c.env.NEWS_DB.prepare("SELECT id FROM tournaments WHERE slug=? AND id<>?").bind(v.slug,id).first();
  if(conflict)return json({ok:false,message:"Slug već postoji."},409);
  const assigns=columns.map(k=>`${k}=?`).join(",");
  const row=await c.env.NEWS_DB.prepare(`UPDATE tournaments SET ${assigns},updated_at=CURRENT_TIMESTAMP WHERE id=? RETURNING *`).bind(...columns.map(k=>v[k]),id).first();
  return row?json({ok:true,tournament:row}):json({ok:false,message:"Turnir nije pronađen."},404);
 }catch(e){if(String(e).includes("UNIQUE"))return json({ok:false,message:"Slug već postoji."},409);return dbError(e,json)}
}
// Trajno brisanje nije omogućeno. Za povlačenje objave PUT s published=false.
