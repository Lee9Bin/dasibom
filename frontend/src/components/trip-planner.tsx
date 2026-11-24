"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import type {Recommendations} from "@/lib/types";
import {PhotoImage} from "./photo";
import {buildCourse,coordinates,decodeCourse,distanceKm,encodeCourse,readDraft,recommendationPlaces,samePlace,type CoursePlace,type Draft,type ExperiencePage,type ResolvedPlace} from "@/lib/itinerary";

export function TripPlanner({regionCode,regionName,initial,initialPet=false}:{regionCode:string;regionName:string;initial:Recommendations|null;initialPet?:boolean}){
 const [pet,setPet]=useState(initialPet),[petPage,setPetPage]=useState<ExperiencePage|null>(null),[page,setPage]=useState(1),[petLoading,setPetLoading]=useState(false),[petError,setPetError]=useState(false);
 const [showShare,setShowShare]=useState(false);
 const [petType,setPetType]=useState("12");
 const [details,setDetails]=useState<Record<string,CoursePlace>>({}),[detailBusy,setDetailBusy]=useState<string|null>(null),[detailError,setDetailError]=useState<string|null>(null);
 const [refs,setRefs]=useState<string[]>([]),[duration,setDuration]=useState<"HALF"|"DAY">("HALF"),[message,setMessage]=useState(""),[restoring,setRestoring]=useState(false),[missing,setMissing]=useState<Record<string,string>>({});
 const [anchor,setAnchor]=useState(""),[includeStay,setIncludeStay]=useState(false),[limit,setLimit]=useState(8),[retry,setRetry]=useState(0);
 const request=useRef<AbortController|null>(null);const draftElement=useRef<HTMLDivElement>(null);
 const general=useMemo(()=>recommendationPlaces(initial,regionCode),[initial,regionCode]);
 const places=useMemo(()=>new Map([...general,...(petPage?.items??[]),...Object.values(details)].map(p=>[p.ref,p])),[general,petPage,details]);
 const candidates=(pet?(petPage?.items??[]):general).map(p=>details[p.ref]??p).filter(p=>includeStay||p.contenttypeid!=="32");
 const usable=candidates.filter(p=>coordinates(p));
 const draft=():Draft=>({version:1,regionCode,duration,refs});
 useEffect(()=>()=>request.current?.abort(),[]);
 useEffect(()=>{
  if(!pet)return;const controller=new AbortController();
  queueMicrotask(()=>{if(!controller.signal.aborted){setPetLoading(true);setPetError(false);}});
  fetch(`/api/v1/regions/${regionCode}/experiences?page=${page}&type=${petType}`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json() as ExperiencePage;if(d.status==="ERROR")throw Error();if(!controller.signal.aborted)setPetPage(d);}).catch(()=>{if(!controller.signal.aborted)setPetError(true);}).finally(()=>{if(!controller.signal.aborted)setPetLoading(false);});
  return()=>controller.abort();
 },[pet,page,regionCode,retry,petType]);
 useEffect(()=>{
  const controller=new AbortController();
  async function restore(){
   const shared=new URLSearchParams(location.search).get("course");let d:Draft|null=null;
   try{const raw=shared===null?localStorage.getItem(`dasibom:course:${regionCode}`):null;d=shared!==null?decodeCourse(shared,regionCode):raw?readDraft(raw,regionCode):null;if(!d){if(shared!==null||raw)setMessage("저장된 일정 또는 공유 링크 형식이 올바르지 않습니다.");return;}}
   catch{setMessage("브라우저 저장 공간을 읽지 못했습니다. 일정은 계속 만들 수 있어요.");return;}
   if(controller.signal.aborted)return;
   setRefs(d.refs);setDuration(d.duration);if(!d.refs.length)return;setRestoring(true);
   try{const r=await fetch(`/api/v1/regions/${regionCode}/course-places?refs=${encodeURIComponent(d.refs.join(','))}`,{signal:controller.signal});if(!r.ok)throw Error();const data=await r.json() as {items:ResolvedPlace[]};if(controller.signal.aborted)return;setDetails(current=>({...current,...Object.fromEntries(data.items.filter(v=>v.place).map(v=>[v.ref,v.place!]))}));setMissing(Object.fromEntries(data.items.filter(v=>v.status!=="LIVE").map(v=>[v.ref,v.status])));setMessage(data.items.some(v=>v.status!=="LIVE")?"일정은 복원했지만 일부 장소의 현재 정보를 확인하지 못했습니다. 다시 확인해 주세요.":shared?"공유 일정을 현재 관광정보로 확인했습니다. 이 브라우저에 보관하려면 일정 저장을 눌러 주세요.":"저장한 일정을 현재 관광정보로 다시 확인했습니다.");}
   catch{if(!controller.signal.aborted){setMissing(Object.fromEntries(d.refs.map(ref=>[ref,"ERROR"])));setMessage("저장한 장소를 확인하지 못했습니다. 일정은 보존했어요. 다시 확인해 주세요.");}}
   finally{if(!controller.signal.aborted){setRestoring(false);if(location.hash==="#course-draft")requestAnimationFrame(()=>draftElement.current?.scrollIntoView({block:"start"}));}}
  }
  void Promise.resolve().then(restore);return()=>controller.abort();
 },[regionCode]);
 async function condition(p:CoursePlace){request.current?.abort();const controller=new AbortController();request.current=controller;setDetailBusy(p.ref);setDetailError(null);
  try{const r=await fetch(`/api/v1/regions/${regionCode}/course-places?refs=${encodeURIComponent(p.ref)}`,{signal:controller.signal});if(!r.ok)throw Error();const data=await r.json() as {items:ResolvedPlace[]};const item=data.items[0];if(!item?.place)throw Error();if(!controller.signal.aborted)setDetails(current=>({...current,[p.ref]:item.place!}));}
  catch{if(!controller.signal.aborted)setDetailError(p.ref);}finally{if(!controller.signal.aborted)setDetailBusy(null);}
 }
 function add(p:CoursePlace){if(refs.length>=8){setMessage("한 일정에는 최대 8곳까지 담을 수 있어요.");return;}if(refs.includes(p.ref)||refs.some(ref=>{const current=places.get(ref);return current&&samePlace(current,p);})){setMessage("이미 담긴 장소입니다.");return;}setDetails(current=>({...current,[p.ref]:p}));setRefs([...refs,p.ref]);setMessage(`${p.title}을 일정에 담았어요. 동반 조건과 운영 시간을 확인해 주세요.`);}
 function create(){const first=usable.find(p=>p.ref===anchor)??usable[0];if(!first){setMessage("좌표가 확인된 장소가 부족합니다. 장소를 직접 담아 주세요.");return;}const selected=buildCourse(usable,first,regionCode,duration==="HALF"?3:4);setDetails(current=>({...current,...Object.fromEntries(selected.map(p=>[p.ref,p]))}));setRefs(selected.map(p=>p.ref));setMissing({});requestAnimationFrame(()=>draftElement.current?.scrollIntoView({behavior:"smooth",block:"start"}));setMessage(`${selected.length}곳으로 초안을 만들었어요. ${selected.length<(duration==="HALF"?3:4)?"후보가 적어 확인된 장소만 담았습니다. ":""}실제 동반 조건과 운영 시간은 방문 전에 확인해 주세요.`);}
 function move(index:number,delta:number){const next=[...refs];[next[index],next[index+delta]]=[next[index+delta],next[index]];setRefs(next);setMessage("방문 순서를 변경했어요. 변경 내용을 보관하려면 일정 저장을 눌러 주세요.");}
 function removeSaved(){try{localStorage.removeItem(`dasibom:course:${regionCode}`);window.dispatchEvent(new Event("dasibom:course"));setMessage("저장한 일정을 삭제했어요. 현재 편집 중인 내용은 남아 있습니다.");}catch{setMessage("저장한 일정을 삭제하지 못했습니다.");}}
 function save(){try{localStorage.setItem(`dasibom:course:${regionCode}`,JSON.stringify(draft()));window.dispatchEvent(new Event("dasibom:course"));setMessage("이 브라우저에 장소 선택과 순서를 저장했어요. 브라우저 데이터 삭제 시 함께 사라집니다.");}catch{setMessage("일정을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.");}}
 function courseUrl(){const url=new URL(`/regions/${regionCode}`,location.origin);url.searchParams.set("course",encodeCourse(draft()));url.hash="course-draft";return url.toString();}
 async function share(){setShowShare(true);try{await navigator.clipboard.writeText(courseUrl());setMessage("일정 링크를 복사했어요. 링크에는 장소 선택과 순서만 들어갑니다.");}catch{setMessage("자동 복사를 사용할 수 없습니다. 아래 일정 공유 링크를 선택해 복사해 주세요.");}}
 async function refresh(){if(!refs.length)return;setRestoring(true);try{const r=await fetch(`/api/v1/regions/${regionCode}/course-places?refs=${encodeURIComponent(refs.join(','))}`,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error();const d=await r.json() as {items:ResolvedPlace[]};setDetails(current=>({...current,...Object.fromEntries(d.items.filter(v=>v.place).map(v=>[v.ref,v.place!]))}));setMissing(Object.fromEntries(d.items.filter(v=>v.status!=="LIVE").map(v=>[v.ref,v.status])));setMessage(d.items.some(v=>v.status!=="LIVE")?"일부 장소의 현재 정보를 확인하지 못했습니다. 저장한 일정은 유지됩니다.":"현재 장소 정보와 동반 조건을 다시 확인했습니다.");}catch{setMessage("현재 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.");}finally{setRestoring(false);}}
 return <section id="course" className="wrap detail-section trip-planner"><div className="section-heading"><div><p className="eyebrow">YOUR OWN DAY</p><h2>내 조건에 맞춰, 하루를 잇다.</h2></div></div>
 <p className="muted">{regionName} 안에서 갈 곳을 고르고 순서를 바꿔보세요. 소요 시간과 영업시간은 방문 전에 확인해 주세요.</p>
 <div className="trip-toolbar"><button aria-pressed={!pet} onClick={()=>{setPet(false);setAnchor("");setLimit(8);}}>일반 장소</button><button aria-pressed={pet} onClick={()=>{setPet(true);setAnchor("");setLimit(8);}}>반려동물과 함께</button>{pet&&<label>장소 종류 <select aria-label="반려동물 장소 종류" value={petType} onChange={e=>{setPetType(e.target.value);setPage(1);setAnchor("");setIncludeStay(e.target.value==="32");}}><option value="12">관광지·산책</option><option value="14">문화시설</option><option value="28">레포츠</option><option value="39">음식점·카페</option><option value="32">숙박</option></select></label>}{!pet&&<label><input type="checkbox" checked={includeStay} onChange={e=>setIncludeStay(e.target.checked)}/> 숙박도 보기</label>}</div>
 {pet&&<p className="source-note">반려동물 여행 API에 등록된 장소입니다. 일부 구역 제한이 있을 수 있으므로 ‘동반 조건 확인’을 눌러 주세요. 미제공 조건은 허용을 뜻하지 않습니다.</p>}
 {pet&&petLoading?<p role="status">반려동물 장소를 확인하고 있어요…</p>:pet&&petError?<div role="status"><p>반려동물 관광정보 연결이 원활하지 않습니다.</p><button className="button" onClick={()=>setRetry(v=>v+1)}>장소 다시 불러오기</button></div>:<>
 <div className="trip-toolbar"><label>일정 길이 <select aria-label="일정 길이" value={duration} onChange={e=>setDuration(e.target.value as "HALF"|"DAY")}><option value="HALF">반나절 · 3곳 초안</option><option value="DAY">하루 · 4곳 초안</option></select></label><label>출발 장소 <select aria-label="출발 장소" value={usable.some(p=>p.ref===anchor)?anchor:usable[0]?.ref??""} onChange={e=>setAnchor(e.target.value)}>{usable.length?usable.map(p=><option key={p.ref} value={p.ref}>{p.title}</option>):<option value="">좌표가 확인된 장소 없음</option>}</select></label><button className="button" disabled={!usable.length||restoring} onClick={create}>가까운 순서로 초안 만들기</button></div>
 <p className="source-note">현재 표시한 후보에서 출발 장소와 가까운 곳부터 고릅니다. 최적 경로나 완주 가능한 시간표를 뜻하지 않습니다.</p>
 <div className="experience-grid">{candidates.slice(0,limit).map(p=><article key={p.ref} className="experience-card"><div className="experience-photo"><PhotoImage src={p.firstimage} alt={p.title}/></div><div className="experience-body"><h3>{p.title}</h3><p>{p.addr1}</p>{p.provider==="PET"&&<><button disabled={detailBusy===p.ref} onClick={()=>void condition(p)}>{detailBusy===p.ref?"확인 중…":p.conditionStatus==="NOT_REQUESTED"?"동반 조건 확인":"동반 조건 다시 확인"}</button>{detailError===p.ref||p.conditionStatus==="ERROR"?<p role="status">조건 정보를 불러오지 못했어요. 다시 확인해 주세요.</p>:p.conditions.length?<dl>{p.conditions.map(c=><div key={c.sourceField}><dt>{c.label}</dt><dd>{c.value}</dd></div>)}</dl>:<p className="source-note">동반 조건 {p.conditionStatus==="UNAVAILABLE"?"미제공 · 방문 전 확인 필요":"확인 필요"}</p>}</>}
 <div className="trip-actions"><button onClick={()=>add(p)} disabled={restoring||refs.includes(p.ref)}> {refs.includes(p.ref)?"담긴 장소":"코스에 담기"}</button><a href={`https://map.naver.com/p/search/${encodeURIComponent(regionName+" "+p.title)}`} target="_blank" rel="noopener noreferrer">지도에서 보기 ↗</a></div><small>출처: ⓒ한국관광공사 · 이용조건은 원문 확인 필요</small></div></article>)}</div>
 {!candidates.length&&<p className="empty-inline">현재 조건에 제공되는 장소가 없습니다.{!initial&&!pet&&" 관광정보 연결 상태도 확인해 주세요."}</p>}
 {!pet&&candidates.length>limit&&<button className="button" onClick={()=>setLimit(n=>n+8)}>후보 더 보기</button>}
 {pet&&petPage&&<div className="trip-toolbar"><button disabled={page===1} onClick={()=>setPage(n=>n-1)}>이전 장소</button><span>{page}페이지 · 원천 검색 결과 {petPage.total}곳</span><button disabled={!petPage.hasMore} onClick={()=>setPage(n=>n+1)}>다음 장소</button></div>}
 </>}
 <div id="course-draft" ref={draftElement} className="course-draft"><h3>내 {duration==="HALF"?"반나절":"하루"} 코스 <small>{refs.length}/8곳</small></h3><p className="source-note">번호는 방문 순서입니다. 구간 거리는 직선거리이며 자동차·도보 이동 시간과 다릅니다.</p>
 {restoring&&<p role="status">저장한 장소를 현재 정보로 확인하고 있어요…</p>}
 {!refs.length?<p>위에서 장소를 담거나 초안을 만들어보세요.</p>:<ol>{refs.map((ref,index)=>{const p=places.get(ref),previous=index?places.get(refs[index-1]):undefined;const km=p&&previous&&!missing[ref]&&!missing[refs[index-1]]?distanceKm(previous,p):null;return <li key={ref}><div><strong>{missing[ref]?"현재 정보 확인이 필요한 장소":p?.title??"장소 정보 확인 중"}</strong>{missing[ref]&&<p>{missing[ref]==="MISSING"?"현재 지역에서 제공되지 않는 장소입니다.":"연결 실패. 다시 확인해 주세요."}</p>}{p&&!missing[ref]&&<><p>{p.addr1}</p><small>{index===0?"직접 고른 출발 장소":km===null?"직선거리 확인 불가":`이전 장소에서 직선거리 ${km.toFixed(1)}km`} · 운영 시간 확인 필요{p.provider==="PET"?" · 동반 조건 확인 필요":" · 반려동물 동반 여부 미확인"}</small>{p.provider==="PET"&&p.conditions.length>0&&<details><summary>확인한 동반 조건</summary><dl>{p.conditions.map(c=><div key={c.sourceField}><dt>{c.label}</dt><dd>{c.value}</dd></div>)}</dl></details>}{p.tel&&<p>문의: {p.tel}</p>}</>}</div><div className="trip-actions"><button aria-label={`${index+1}번 장소 위로`} disabled={!index||restoring} onClick={()=>move(index,-1)}>↑</button><button aria-label={`${index+1}번 장소 아래로`} disabled={index===refs.length-1||restoring} onClick={()=>move(index,1)}>↓</button><button disabled={restoring} onClick={()=>{setRefs(refs.filter(r=>r!==ref));setMessage("코스에서 장소를 뺐어요. 변경 내용을 보관하려면 일정 저장을 눌러 주세요.");}}>빼기</button></div></li>;})}</ol>}
 <div className="trip-actions"><button className="button" disabled={!refs.length||restoring} onClick={save}>일정 저장</button><button disabled={!refs.length||restoring} onClick={()=>void share()}>일정 링크 복사</button><button disabled={!refs.length||restoring} onClick={()=>void refresh()}>장소·동반 조건 다시 확인</button></div>{showShare&&refs.length>0&&<label className="share-link">일정 공유 링크<input aria-label="일정 공유 링크" readOnly value={courseUrl()}/></label>}<button onClick={removeSaved}>저장한 일정 삭제</button><p className="source-note">저장은 이 브라우저에만 적용됩니다. 공유 링크를 열면 최신 정보를 다시 조회합니다.</p><p role="status" className="trip-message">{message}</p></div></section>;
}
