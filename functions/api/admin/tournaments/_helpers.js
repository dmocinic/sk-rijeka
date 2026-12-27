import {slugify} from "../../../_shared.js";
export const columns=["slug","title","summary","description","start_at","end_at","location_name","location_address","maps_url","competition_type","status","registration_deadline","registration_url","invitation_path","results_path","results_url","cover_image_path","published"];
const statuses=new Set(["announced","registration_open","registration_closed","ongoing","completed","cancelled"]);
const string=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
const optional=(v,max)=>v==null||v===""?null:string(v,max);
const iso=(v)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().replace(".000Z","Z")===v;
const url=(v)=>{if(v==null)return true;try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
const asset=(v)=>v==null||(/^\/turniri\/[a-z0-9-]+\/[a-zA-Z0-9._/-]+$/.test(v)&&!v.includes("..")&&!v.includes("//"));
export function validateTournament(input){
 if(!input||typeof input!=="object"||Array.isArray(input))return {error:"Nevaljani podaci."};
 const title=string(input.title,180),slug=slugify(input.slug||title);
 if(!title||!slug)return {error:"Naziv i slug su obavezni."};
 if(!iso(input.start_at)||!iso(input.end_at)||Date.parse(input.end_at)<Date.parse(input.start_at))return {error:"Datumi moraju biti valjani UTC ISO 8601 (YYYY-MM-DDTHH:mm:ssZ), a završetak ne smije prethoditi početku."};
 const status=input.status??"announced";
 if(!statuses.has(status))return {error:"Nevaljan status."};
 const published=input.published===true||input.published===1?1:0;
 if(input.published!==undefined&&![true,false,0,1].includes(input.published))return {error:"Nevaljana vrijednost published."};
 const v={slug,title,summary:string(input.summary,500),description:string(input.description,12000),start_at:input.start_at,end_at:input.end_at,location_name:string(input.location_name,200),location_address:optional(input.location_address,300),maps_url:optional(input.maps_url,1000),competition_type:optional(input.competition_type,120),status,registration_deadline:optional(input.registration_deadline,30),registration_url:optional(input.registration_url,1000),invitation_path:optional(input.invitation_path,500),results_path:optional(input.results_path,500),results_url:optional(input.results_url,1000),cover_image_path:optional(input.cover_image_path,500),published};
 for(const k of ["maps_url","registration_url","results_url"])if(!url(v[k]))return {error:`Nevaljan URL: ${k}`};
 for(const k of ["invitation_path","results_path","cover_image_path"])if(!asset(v[k]))return {error:`Nevaljana putanja: ${k}`};
 if(v.registration_deadline&&!iso(v.registration_deadline))return {error:"Rok prijave mora biti UTC ISO 8601."};
 return {value:v};
}
export function mutationAllowed(request){const origin=request.headers.get("Origin");if(!origin)return false;try{return new URL(origin).origin===new URL(request.url).origin}catch{return false}}
export async function readBody(request){if(!(request.headers.get("content-type")||"").toLowerCase().startsWith("application/json"))return {error:"Očekuje se application/json."};const length=Number(request.headers.get("content-length"));if(Number.isFinite(length)&&length>32768)return {error:"Zahtjev je prevelik."};try{const text=await request.text();if(text.length>32768)return {error:"Zahtjev je prevelik."};return {value:JSON.parse(text)}}catch{return {error:"Nevaljan JSON."}}}
export function dbError(e,json){console.error("Admin tournaments",e);return json({ok:false,message:"Pogreška pri obradi turnira."},500)}
