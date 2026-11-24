import Link from "next/link";
import {Suspense} from "react";
import { notFound } from "next/navigation";
import type {Metadata} from "next";
import { ArrowLeft,ArrowUpRight,MapPin,CalendarDays,Info } from "lucide-react";
import { getRegion,getPhotos,getCrowd,getRecommendations } from "@/lib/api";
import {themeName} from "@/lib/types";
import {PhotoImage} from "@/components/photo";
import {Reactions} from "@/components/reactions";
import {PhotoGallery} from "@/components/photo-gallery";
import {MetricPanel} from "@/components/metric-panel";
import {TripPlanner} from "@/components/trip-planner";
import {Recommendations} from "@/components/recommendations";
export async function generateMetadata({params}:{params:Promise<{code:string}>}):Promise<Metadata>{const code=(await params).code;const [r,photos]=await Promise.all([getRegion(code,false),/^\d{5}$/.test(code)?getPhotos(code):null]);const photo=photos?.items[0];return {title:r?`${r.name}, ${r.tagline}`:"지역 여행",description:r?.tagline,alternates:{canonical:`/regions/${code}`},openGraph:{url:`/regions/${code}`,images:photo?[{url:photo.url,alt:photo.title}]:[{url:"/opengraph-image"}]}};}
export default async function RegionPage({params,searchParams}:{params:Promise<{code:string}>;searchParams:Promise<{experience?:string}>}){
 const {code}=await params;if(!/^\d{5}$/.test(code))notFound();const regionBase=await getRegion(code,false);if(!regionBase)notFound();
 const region=regionBase;const initialPet=(await searchParams).experience==="PET";
 const photos=getPhotos(code),recommendations=getRecommendations(code),crowd=getCrowd(code);
 const policy=region.populationStatus==="DECLINING"?"인구감소지역":region.populationStatus==="INTEREST"?"인구감소 관심지역":null;
 return <main id="main" className="detail-main"><div className="wrap detail-top"><Link className="back-link" href="/explore"><ArrowLeft size={16}/> 지역 둘러보기</Link><span className="eyebrow">{themeName(region.theme)}</span></div><section className="detail-hero wrap"><div className="detail-title"><p className="eyebrow"><MapPin size={14}/>{region.areaName}</p><h1>{region.name}</h1><p>{region.tagline}</p><div className="policy-badges">{policy&&<span>{policy}</span>}{region.halfPrice&&<span>반값여행 참여지역</span>}</div><Suspense fallback={<span className="muted small">저장·공유 준비 중…</span>}><ShareSection promise={photos} code={code} name={region.name} tagline={region.tagline}/></Suspense></div><Suspense fallback={<div className="detail-photo section-loading">지역 사진을 불러오고 있어요.</div>}><HeroPhoto promise={photos} name={region.name}/></Suspense></section>
 <nav className="section-nav wrap" aria-label="지역 상세 섹션"><a href="#metrics">여행 수요</a><a href="#places">여기도 좋아요</a><a href="#photos">사진 산책</a><a href="#quiet">한적한 날짜</a><a href="#course">내 코스</a></nav>
 <section id="metrics" className="wrap detail-section"><div className="section-heading"><div><p className="eyebrow">17 TOURISM SIGNALS</p><h2>이 동네의 여행 관심과 수요.</h2></div><span className="muted small">관광 서비스 12개 + 문화자원 5개 수요 지표</span></div><MetricPanel key={code} code={code}/></section>
 <section id="places" className="wrap detail-section"><div className="section-heading"><div><p className="eyebrow">YOU MAY ALSO LIKE</p><h2>여기도 좋아요.</h2></div><span className="muted small">출처: ⓒ한국관광공사 · 실시간 조회</span></div><Suspense fallback={<SectionLoading text="여행 장소를 불러오고 있어요."/>}><PlaceSection promise={recommendations} name={region.name} code={code}/></Suspense></section>
 <Suspense fallback={<div className="wrap section-loading">코스 후보를 준비하고 있어요…</div>}><TripSection promise={recommendations} name={region.name} code={code} initialPet={initialPet}/></Suspense>
 <section id="photos" className="wrap detail-section"><div className="section-heading"><div><p className="eyebrow">A WALK THROUGH PHOTOGRAPHS</p><h2>한 장씩, 동네 산책.</h2></div><span className="muted small">최근 관광사진 중 장소마다 대표 사진을 한 장씩 골랐어요.</span></div><Suspense fallback={<SectionLoading text="장소별 대표 사진을 고르고 있어요."/>}><GallerySection promise={photos} code={code}/></Suspense><p className="source-note">출처: ⓒ한국관광콘텐츠랩 · 이용조건은 <a href="https://korean.visitkorea.or.kr/photogallery/main.do" target="_blank" rel="noopener noreferrer">원문에서 확인</a>해 주세요.</p></section>
 <Suspense fallback={<div id="quiet" className="wrap detail-section"><SectionLoading text="한적한 방문일을 확인하고 있어요."/></div>}><CrowdSection promise={crowd} code={code}/></Suspense>
 <section id="data" className="wrap data-note"><Info size={23}/><div><h3>여행의 근거도, 투명하게.</h3><p>지역·사진·관광지·17개 수요 지표·집중률을 화면 요청 때 한국관광공사 OpenAPI에서 조회합니다. 공공 API 응답을 서비스 DB에 저장하지 않으며, 원천 데이터가 비어 있으면 임의 점수를 만들지 않습니다.</p><Link href="/methodology">출처와 선정 방식 살펴보기 <ArrowUpRight size={15}/></Link></div></section></main>;
}

function SectionLoading({text}:{text:string}){return <div className="section-loading" role="status">{text}</div>;}
async function HeroPhoto({promise,name}:{promise:ReturnType<typeof getPhotos>;name:string}){const photo=(await promise)?.items[0];return <div className="detail-photo"><PhotoImage src={photo?.url} alt={photo?.title??name} priority/><div className="photo-caption">{photo?.photoType==="AWARD"&&<b>한국관광공사 관광사진 수상작</b>}{photo?.title}<span>{photo?.source} · {photo?.photographer||"촬영자 정보 없음"}</span></div></div>;}
async function PlaceSection({promise,name,code}:{promise:ReturnType<typeof getRecommendations>;name:string;code:string}){return <Recommendations data={await promise} regionName={name} regionCode={code}/>;}
async function GallerySection({promise,code}:{promise:ReturnType<typeof getPhotos>;code:string}){return <PhotoGallery regionCode={code} initial={await promise}/>;}
async function CrowdSection({promise,code}:{promise:ReturnType<typeof getCrowd>;code:string}){
 const crowd=await promise;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).replaceAll("-","");
 const target=crowd?.items.find(d=>/^\d{8}$/.test(d.baseYmd)&&d.baseYmd>=today&&Number.isFinite(Number(d.cnctrRate))&&d.cnctrRate!=="")?.tAtsNm;
 const unique=new Map((crowd?.items??[]).filter(d=>d.tAtsNm===target).map(d=>[d.baseYmd,d]));
 const forecasts=Array.from(unique.values()).filter(d=>/^\d{8}$/.test(d.baseYmd)&&d.baseYmd>=today&&d.cnctrRate!==""&&Number.isFinite(Number(d.cnctrRate))).sort((a,b)=>a.baseYmd.localeCompare(b.baseYmd)).slice(0,30);
 const alternate=forecasts.length||code==="51130"?null:await getCrowd("51130");
 const alternateAvailable=alternate?.items.some(d=>/^\d{8}$/.test(d.baseYmd)&&d.baseYmd>=today&&d.cnctrRate!==""&&Number.isFinite(Number(d.cnctrRate)))??false;
 const quietDays=[...forecasts].sort((a,b)=>Number(a.cnctrRate)-Number(b.cnctrRate)).slice(0,3);
 const values=forecasts.map(d=>Number(d.cnctrRate));const min=values.length?Math.min(...values):0,max=values.length?Math.max(...values):1;
 return <> {quietDays.length>0&&<div className="wrap notice"><strong>여유로운 여행 추천일</strong><p>{quietDays.map(d=>`${d.baseYmd.slice(4,6)}월 ${d.baseYmd.slice(6)}일 (${Number(d.cnctrRate).toFixed(1)})`).join(" · ")}</p>{crowd?.fetchedAt&&<small>실시간 조회: {new Date(crowd.fetchedAt).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</small>}</div>}
 <section id="quiet" className="wrap detail-section quiet-section"><div><p className="eyebrow"><CalendarDays size={15}/> 30-DAY FORECAST</p><h2>한적한 방문일 찾기.</h2><p>{forecasts.length?`${target??"지원 관광지"}의 향후 30일 집중률 예측이에요.`:crowd?"이 지역의 예측 제공 여부를 확인했어요.":"예측 제공 여부를 확인하지 못했어요."}<br/>{forecasts.length?"색이 옅고 숫자가 낮은 날일수록 여유롭습니다.":crowd?"자료가 없으면 확인된 다른 지역으로 이동할 수 있어요.":"잠시 후 다시 확인해 주세요."}</p><span className="source-note">출처: ⓒ한국관광공사 · 상대적 예측값이며 실제 방문객 수가 아닙니다.<br/>당일 현장 상황과 다를 수 있어요.</span></div><div>{forecasts.length?<><div className="calendar-grid">{forecasts.map(d=>{const level=Math.min(4,Math.floor((Number(d.cnctrRate)-min)/Math.max(1,max-min)*5));return <div key={`${d.baseYmd}-${d.tAtsNm}`} className={`calendar-cell heat-${level}`} title={`${d.tAtsNm}: ${d.cnctrRate}`}><span>{d.baseYmd.slice(4,6)}.{d.baseYmd.slice(6)}</span><strong>{Number(d.cnctrRate).toFixed(1)}</strong></div>})}</div><p className="muted small">옅은 색일수록 한적 · 진한 색일수록 집중 · 출처: ⓒ한국관광공사</p></>:<div className="empty-inline"><CalendarDays size={28}/><p>{crowd?"이 지역은 현재 제공되는 미래 집중률 예측이 없습니다.":"집중률 정보 연결이 원활하지 않습니다. 잠시 후 다시 확인해 주세요."}</p><Link className="button" href={alternateAvailable?"/regions/51130#quiet":"/explore"}>{alternateAvailable?"예측이 제공되는 원주시 보기":"다른 지역 둘러보기"} <ArrowUpRight size={15}/></Link></div>}</div></section></>;
}

async function ShareSection({promise,code,name,tagline}:{promise:ReturnType<typeof getPhotos>;code:string;name:string;tagline:string}){const photo=(await promise)?.items[0];return <Reactions code={code} name={name} tagline={tagline} imageUrl={photo?.url}/>;}
async function TripSection({promise,code,name,initialPet}:{promise:ReturnType<typeof getRecommendations>;code:string;name:string;initialPet:boolean}){return <TripPlanner key={code} regionCode={code} regionName={name} initial={await promise} initialPet={initialPet}/>;}
