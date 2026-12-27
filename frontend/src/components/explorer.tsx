"use client";
import { useState,useMemo,useCallback,useRef,useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Search, SlidersHorizontal, Map, LayoutGrid, X } from "lucide-react";
import {useQuery} from "@tanstack/react-query";
import { themes,type Region,type ThemeDiscovery } from "@/lib/types";
import { RegionCard } from "./region-card";
import {areaGroup,areaMatches,integratedAreaName,nameMatches} from "@/lib/region-search";
const RegionMap=dynamic(()=>import("./region-map"),{ssr:false,loading:()=> <div className="map-loading">지도를 불러오고 있어요…</div>});
// Do not accept clicks on server-rendered filters before the event handlers exist.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
export function Explorer({regions,mapRegions,visitorDataAsOf}:{regions:Region[];mapRegions:Region[];visitorDataAsOf?:string}){
 const ready=useSyncExternalStore(subscribe,clientReady,serverReady);
 const params=useSearchParams();const q=(params.get("q")??"").trim(),theme=params.get("theme")??"",area=areaGroup(params.get("area")??""),policy=params.get("policy")??"";
 const experience=params.get("experience")??"";
 const [view,setView]=useState<"grid"|"map">("grid");const search=useRef<HTMLInputElement>(null);
 const [limit,setLimit]=useState(12);
 const themeQuery=useQuery({queryKey:["theme",theme],enabled:!!theme,retry:false,gcTime:0,refetchOnWindowFocus:false,queryFn:async({signal})=>{const response=await fetch(`/api/v1/themes/${encodeURIComponent(theme)}`,{signal});if(!response.ok)throw Error("theme unavailable");const data=await response.json() as ThemeDiscovery;if(data.status==="ERROR")throw Error("theme unavailable");return data;}});
 const evidence=themeQuery.data;
 const themeValues=useMemo(()=>new globalThis.Map(evidence?.items.map(item=>[item.code,item.value])??[]),[evidence]);
 const themeLoading=!!theme&&themeQuery.isPending,themeError=!!theme&&themeQuery.isError,themeEmpty=!!theme&&evidence?.status==="UNAVAILABLE";
 const matches=useCallback((r:Region)=>nameMatches(r,q)&&(!theme||themeValues.has(r.code))&&areaMatches(r,area)&&(!policy||(policy==="HALF_PRICE"?r.halfPrice:r.populationStatus===policy)),[q,theme,area,policy,themeValues]);
 const visible=useMemo(()=>regions.filter(matches).sort((a,b)=>theme?(themeValues.get(b.code)??0)-(themeValues.get(a.code)??0):0),[regions,matches,theme,themeValues]);const visibleMap=useMemo(()=>mapRegions.filter(matches),[mapRegions,matches]);
 const shown=visible.slice(0,limit);
 // The filters run on the client. Read the URL at click time because another
 // selection can arrive before useSearchParams has re-rendered.
 function update(key: "area"|"theme"|"policy"|"q"|"experience", value:string) {
   const next = new URL(window.location.href);
   const toggle = key === "policy" || key === "experience";
   if (!value || (toggle && next.searchParams.get(key) === value)) next.searchParams.delete(key);
   else next.searchParams.set(key,value);
   window.history.replaceState(null, "", next);
   setLimit(12);
 }
 function reset() {
   if (search.current) search.current.value = "";
   window.history.replaceState(null, "", "/explore");
   setLimit(12);
 }
 const areas=Array.from(new globalThis.Map(regions.map(r=>[areaGroup(r.areaCode),areaGroup(r.areaCode)==="12"?integratedAreaName:r.areaName])).entries());
 return <><fieldset disabled={!ready} aria-label="지역 검색과 필터" className="explore-fields"><div className="explore-controls"><form onSubmit={e=>{e.preventDefault();if(search.current){search.current.value=search.current.value.trim();update("q",search.current.value);}}} className="search-box"><Search size={18}/><input aria-label="지역 검색" ref={search} key={q} defaultValue={q} placeholder="어느 동네가 궁금하세요?"/><button type="submit">검색</button></form><label className="area-filter"><SlidersHorizontal size={16}/><select aria-label="시도 선택" value={area} onChange={e=>update("area",e.target.value)}><option value="">모든 시도</option>{areas.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label></div><div className="theme-tabs" aria-label="여행 테마">{themes.map(t=><button key={t.id} onClick={()=>update("theme",t.id)} aria-pressed={theme===t.id} className={theme===t.id?"selected":""}>{t.name}</button>)}</div><div className="trip-toolbar"><button aria-pressed={experience==="PET"} onClick={()=>update("experience","PET")}>반려동물 장소 살펴보기</button><span className="small">지역 목록은 그대로입니다. 지역을 열면 반려동물 장소와 조건을 확인할 수 있어요.</span></div><div className="policy-tabs" aria-label="지역 정책 필터">{[{id:"DECLINING",name:"인구감소지역",count:89},{id:"INTEREST",name:"관심지역",count:18},{id:"HALF_PRICE",name:"반값여행",count:25}].map(t=><button key={t.id} onClick={()=>update("policy",t.id)} aria-pressed={policy===t.id}>{t.name} <small>{t.count}</small></button>)}</div></fieldset>{theme&&<div className="theme-evidence" role="status">{themeLoading?<p>전국 지역의 공식 수요 지표를 확인하고 있어요…</p>:themeError?<><p>테마 지표 연결이 원활하지 않습니다.</p><button className="button" onClick={()=>void themeQuery.refetch()}>다시 불러오기</button></>:themeEmpty?<p>조회 기간에 이 테마의 수요 지표가 제공되지 않았습니다. 다른 테마를 선택해 주세요.</p>:evidence&&<><strong>{evidence.label} 기준 탐색 · {evidence.baseYm?.slice(0,4)}년 {evidence.baseYm?.slice(4)}월</strong><p>{evidence.rule} 전국 {evidence.totalRegions}개 서비스 지역 중 {evidence.availableCount}개 지역의 지표를 확인했습니다.{evidence.status==="PARTIAL"&&" 미제공·미연결 지역은 포함하지 않았습니다."}</p><small>여행지 품질이나 개인 취향 적합도를 보장하는 점수가 아닙니다. {evidence.source}</small></>}</div>}<div className="results-heading"><p><strong>{themeLoading||themeError?"확인 중":`${visible.length}개`}</strong> 지역 <span> · 서비스 지역 코드 기준</span></p><div className="view-toggle"><button aria-label="목록으로 보기" aria-pressed={view==="grid"} onClick={()=>setView("grid")}><LayoutGrid size={18}/></button><button aria-label="지도로 보기" aria-pressed={view==="map"} onClick={()=>setView("map")}><Map size={18}/></button></div></div>{themeLoading||themeError||themeEmpty?null:visible.length===0?<div className="empty-state"><Search size={30}/><h2>아직 발견하지 못한 동네예요</h2><p>다른 지역명이나 테마로 찾아보세요.</p><button className="button" onClick={reset}><X size={16}/> 필터 초기화</button></div>:<>{view==="map"&&<><RegionMap regions={visibleMap}/><p className="muted small">서비스 지역 기준 경계(2025.12) · 방문량이 적을수록 숨은 점수(0~100)가 높고 녹색이 진합니다. 회색은 방문량 자료가 없는 지역입니다.{visitorDataAsOf&&` 방문 데이터 기준일 ${visitorDataAsOf}.`} 경계 출처: 통계청 SGIS·vuski/admdongkor, CC BY 4.0.</p></>}<div className="card-grid">{shown.map((r,i)=><RegionCard key={`${theme}-${r.code}`} region={r} index={i} experience={experience} themeEvidence={theme&&evidence?{theme,label:evidence.label,value:themeValues.get(r.code)!}:undefined}/>)}</div>{shown.length<visible.length&&<button className="button more-regions" onClick={()=>setLimit(v=>v+24)}>지역 더 보기 ({shown.length}/{visible.length})</button>}</>}</>;
}
