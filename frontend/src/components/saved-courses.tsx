"use client";
import {useSyncExternalStore} from "react";
import Link from "next/link";
import {readDraft} from "@/lib/itinerary";
import type {Region} from "@/lib/types";
function subscribe(cb:()=>void){window.addEventListener("storage",cb);window.addEventListener("dasibom:course",cb);return()=>{window.removeEventListener("storage",cb);window.removeEventListener("dasibom:course",cb);};}
function snapshot(){try{return JSON.stringify(Object.keys(localStorage).filter(k=>/^dasibom:course:\d{5}$/.test(k)).sort().map(k=>[k,localStorage.getItem(k)]));}catch{return "[]";}}
export function SavedCourses({regions}:{regions:Region[]}){const raw=useSyncExternalStore(subscribe,snapshot,()=>"[]");const rows=JSON.parse(raw) as [string,string][];const drafts=rows.map(([key,value])=>readDraft(value,key.split(':')[2])).filter(d=>d&&d.refs.length);return <section className="saved-courses"><h2>저장한 일정</h2>{drafts.length?<ul>{drafts.map(d=>{const region=regions.find(r=>r.code===d!.regionCode);return <li key={d!.regionCode}><Link href={`/regions/${d!.regionCode}#course-draft`}>{region?`${region.areaName} ${region.name}`:d!.regionCode} · {d!.duration==="HALF"?"반나절":"하루"} · {d!.refs.length}곳 ↗</Link></li>;})}</ul>:<p className="muted">지역 상세에서 만든 일정을 저장하면 여기에 모입니다.</p>}</section>;}
