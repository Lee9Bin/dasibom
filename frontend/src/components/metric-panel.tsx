"use client";
import {useEffect,useRef,useState} from "react";
import type {MetricsResponse} from "@/lib/types";
import {RadarChart} from "./radar-chart";
export function MetricPanel({code}:{code:string}){
 const [open,setOpen]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(false),[data,setData]=useState<MetricsResponse|null>(null);const controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 async function load(){controller.current?.abort();const request=new AbortController();controller.current=request;setLoading(true);setError(false);
  try{const r=await fetch(`/api/v1/regions/${code}/metrics`,{signal:AbortSignal.any([request.signal,AbortSignal.timeout(30000)])});if(!r.ok)throw Error();const next=await r.json() as MetricsResponse;if(!request.signal.aborted)setData(next);}
  catch{if(!request.signal.aborted)setError(true);}finally{if(!request.signal.aborted)setLoading(false);}
 }
 function toggle(){if(open){setOpen(false);controller.current?.abort();setLoading(false);}else{setOpen(true);if(!data)void load();}}
 return <div><button className="button" aria-expanded={open} aria-controls={`metrics-${code}`} onClick={toggle}>{open?"지표 접기":"여행 수요 지표 보기"}</button>{!open&&<p className="source-note">펼치면 한국관광공사의 17개 수요 지표를 현재 제공 자료로 조회합니다.</p>}{open&&<div id={`metrics-${code}`}>{loading?<p className="section-loading" role="status">관광 수요 지표를 확인하고 있어요…</p>:error?<p role="status">지표 연결이 원활하지 않습니다.</p>:<RadarChart data={data}/>} {!loading&&(error||data?.status==="ERROR")&&<button className="button" onClick={()=>void load()}>지표 다시 불러오기</button>}</div>}</div>;
}
