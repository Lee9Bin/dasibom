"use client";
import Link from "next/link";
import {useEffect,useState,useRef} from "react";
import { ArrowUpRight } from "lucide-react";
import type { Region } from "@/lib/types";
import { themeName } from "@/lib/types";
import { PhotoImage } from "./photo";
export function RegionCard({region,index=0,themeEvidence,experience}:{region:Region;experience?:string;index?:number;themeEvidence?:{theme:string;label:string;value:number}}){
 const card=useRef<HTMLAnchorElement>(null);
 const [current,setCurrent]=useState(region);
 useEffect(()=>{if(region.heroPhoto||!card.current)return;const controller=new AbortController();const observer=new IntersectionObserver(entries=>{if(!entries.some(e=>e.isIntersecting))return;observer.disconnect();fetch(`/api/v1/regions/${region.code}`,{signal:controller.signal}).then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted&&data?.code===region.code)setCurrent(data);}).catch(()=>{});},{rootMargin:"120px"});observer.observe(card.current);return()=>{observer.disconnect();controller.abort();};},[region]);
 return <Link prefetch={false} ref={card} href={`/regions/${current.code}${experience==="PET"?"?experience=PET#course":""}`} className="region-card"><div className="card-image"><PhotoImage src={current.heroPhoto?.url} alt={current.heroPhoto?.title??current.name} sizes="(max-width:700px) 90vw, 33vw"/><span className="card-tag">{themeName(themeEvidence?.theme??current.theme)}</span><span className="card-number">{String(index+1).padStart(2,"0")}</span></div><div className="card-body"><div><span className="eyebrow">{current.areaName}</span><h3>{current.name}<ArrowUpRight size={23}/></h3><p>{current.tagline}</p>{themeEvidence&&<p className="small">{themeEvidence.label} · {themeEvidence.value.toFixed(1)}</p>}</div></div>{current.heroPhoto&&<span className="card-credit">{current.heroPhoto.source} · {current.heroPhoto.photographer||"촬영자 정보 없음"}</span>}</Link>;
}
