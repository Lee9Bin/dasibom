import {z} from "zod";
import type {Place,Recommendations} from "./types";
export type Condition={label:string;value:string;sourceField:string};
export type CoursePlace=Place&{ref:string;provider:"PET"|"TOUR";regionCode:string;contenttypeid:string;tel?:string;conditions:Condition[];conditionStatus:string};
export type ExperiencePage={status:string;items:CoursePlace[];page:number;total:number;hasMore:boolean};
export type ResolvedPlace={ref:string;status:"LIVE"|"ERROR"|"MISSING";place?:CoursePlace};
export const draftSchema=z.object({version:z.literal(1),regionCode:z.string().regex(/^\d{5}$/),duration:z.enum(["HALF","DAY"]),refs:z.array(z.string().regex(/^(PET|TOUR):\d{1,12}$/)).max(8)}).strict().refine(d=>new Set(d.refs).size===d.refs.length);
export type Draft=z.infer<typeof draftSchema>;
export function readDraft(raw:unknown,code:string):Draft|null{if(typeof raw!=="string"||raw.length>1500)return null;try{const p=draftSchema.safeParse(JSON.parse(raw));return p.success&&p.data.regionCode===code?p.data:null;}catch{return null;}}
export function encodeCourse(draft:Draft){return btoa(JSON.stringify(draftSchema.parse(draft))).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");}
export function decodeCourse(value:string,code:string):Draft|null{if(value.length>2000||!/^[\w-]+$/.test(value))return null;try{return readDraft(atob(value.replaceAll("-","+").replaceAll("_","/")),code);}catch{return null;}}
export function coordinates(p:CoursePlace):[number,number]|null{if(!p.mapx?.trim()||!p.mapy?.trim())return null;const x=Number(p.mapx),y=Number(p.mapy);return Number.isFinite(x)&&Number.isFinite(y)&&x>=124&&x<=133&&y>=32&&y<=40?[x,y]:null;}
export function distanceKm(a:CoursePlace,b:CoursePlace):number|null{const ca=coordinates(a),cb=coordinates(b);if(!ca||!cb)return null;const rad=Math.PI/180,dy=(cb[1]-ca[1])*rad,dx=(cb[0]-ca[0])*rad;const h=Math.sin(dy/2)**2+Math.cos(ca[1]*rad)*Math.cos(cb[1]*rad)*Math.sin(dx/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,h)));}
export function samePlace(a:CoursePlace,b:CoursePlace){if(a.ref===b.ref)return true;return a.title.replace(/\s/g,"")===b.title.replace(/\s/g,"")&&a.addr1===b.addr1&&(distanceKm(a,b)??Infinity)<.05;}
export function buildCourse(candidates:CoursePlace[],anchor:CoursePlace,code:string,size:number):CoursePlace[]{
 if(anchor.regionCode!==code||!coordinates(anchor))return [];
 const out=[anchor];while(out.length<Math.min(8,size)){const last=out[out.length-1];const next=candidates.filter(p=>p.regionCode===code&&coordinates(p)&&!out.some(q=>samePlace(p,q))).sort((a,b)=>(distanceKm(last,a)??Infinity)-(distanceKm(last,b)??Infinity)||a.ref.localeCompare(b.ref))[0];if(!next)break;out.push(next);}return out;
}
export function recommendationPlaces(data:Recommendations|null,code:string):CoursePlace[]{return data?Object.entries(data.categories).flatMap(([type,c])=>c.items.map(p=>({...p,ref:`TOUR:${p.contentid}`,provider:"TOUR" as const,regionCode:code,contenttypeid:type==="FOOD"?"39":type==="STAY"?"32":"12",conditions:[],conditionStatus:"NOT_APPLICABLE"}))):[];}
