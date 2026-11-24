"use client";
import {useState} from "react";
import {ArrowUpRight,MapPin} from "lucide-react";
import {PhotoImage} from "./photo";
import {safeTourImage,type Recommendations as RecommendationData} from "@/lib/types";
const tabs=[{id:"ATTRACTION" as const,label:"관광지"},{id:"FOOD" as const,label:"음식점"},{id:"STAY" as const,label:"숙박"}];
export function Recommendations({data,regionName,regionCode}:{data:RecommendationData|null;regionName:string;regionCode:string}){
 const [current,setCurrent]=useState(data),[loading,setLoading]=useState(false);
 async function retry(){setLoading(true);try{const r=await fetch(`/api/v1/regions/${regionCode}/recommendations`,{signal:AbortSignal.timeout(30000)});if(r.ok)setCurrent(await r.json());}catch{/* Keep the existing error state and allow another retry. */}finally{setLoading(false);}}
 const [limit,setLimit]=useState(8);
 const [selected,setSelected]=useState<(typeof tabs)[number]["id"]>("ATTRACTION");const category=current?.categories[selected];const failed=!category||category.status==="ERROR";
 return <><div className="category-tabs">{tabs.map(t=><button key={t.id} aria-pressed={selected===t.id} onClick={()=>{setSelected(t.id);setLimit(8);}}>{t.label}<small>{current?.categories[t.id].available??"—"}</small></button>)}</div>
 {category?.items.length?<div className="place-grid recommendation-grid">{category.items.slice(0,limit).map((p,index)=><article className="place-card" key={`${selected}-${p.contentid}`}><div className="place-image"><PhotoImage src={safeTourImage(p.firstimage)} alt={p.title}/><span className="place-rank">{String(index+1).padStart(2,"0")}</span></div><div><h3>{p.title}</h3><p><MapPin size={13}/>{p.addr1||regionName}</p><a href={`https://map.naver.com/p/search/${encodeURIComponent(p.title+" "+regionName)}`} target="_blank" rel="noopener noreferrer">지도에서 보기 <ArrowUpRight size={14}/></a><small>출처: ⓒ한국관광공사 · 이용조건은 원문 확인 필요</small></div></article>)}</div>:failed?<div className="empty-inline" role="status"><p>관광정보 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.</p><button className="button" disabled={loading} onClick={()=>void retry()}>{loading?"불러오는 중…":"다시 불러오기"}</button></div>:<p className="empty-inline">이 카테고리에는 현재 제공되는 관광정보가 없습니다.</p>}
 {category&&limit<category.items.length&&<button className="button more-regions" onClick={()=>setLimit(v=>v+12)}>장소 더 보기 ({Math.min(limit,category.items.length)}/{category.items.length})</button>}
 {category&&category.available!==undefined&&category.available>category.shown&&<p className="source-note">공공 API 검색 결과 {category.available.toLocaleString()}곳 중 조회수 기준 상위 {category.shown}곳을 보여드립니다.</p>}</>;
}
