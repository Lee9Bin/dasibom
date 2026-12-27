import Link from "next/link";
import {Suspense} from "react";
import { notFound } from "next/navigation";
import type {Metadata} from "next";
import { ArrowLeft,ArrowUpRight,MapPin,CalendarDays,Info } from "lucide-react";
import { getRegion,getPhotos,getCrowd,getRecommendations } from "@/lib/api";
import { forecastDays } from "@/lib/forecast";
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
 <section id="photos" className="wrap detail-section"><div className="section-heading"><div><p className="eyebrow">A WALK THROUGH PHOTOGRAPHS</p><h2>한 장씩, 동네 산책.</h2></div><span className="muted small">사진 아래에서 작품명과 촬영 시기를 확인하세요.</span></div><Suspense fallback={<SectionLoading text="장소별 대표 사진을 고르고 있어요."/>}><GallerySection promise={photos} code={code}/></Suspense><p className="source-note">출처: ⓒ한국관광콘텐츠랩 · 이용조건은 <a href="https://korean.visitkorea.or.kr/photogallery/main.do" target="_blank" rel="noopener noreferrer">원문에서 확인</a>해 주세요.</p></section>
 <Suspense fallback={<div id="quiet" className="wrap detail-section"><SectionLoading text="한적한 방문일을 확인하고 있어요."/></div>}><CrowdSection promise={crowd} name={region.name} anchor={region.anchorPlace}/></Suspense>
 <section id="data" className="wrap data-note"><Info size={23}/><div><h3>여행의 근거도, 투명하게.</h3><p>지역·사진·관광지·17개 수요 지표·집중률을 화면 요청 때 한국관광공사 OpenAPI에서 조회합니다. 공공 API 응답을 서비스 DB에 저장하지 않으며, 원천 데이터가 비어 있으면 임의 점수를 만들지 않습니다.</p><Link href="/methodology">출처와 선정 방식 살펴보기 <ArrowUpRight size={15}/></Link></div></section></main>;
}

function SectionLoading({text}:{text:string}){return <div className="section-loading" role="status">{text}</div>;}
async function HeroPhoto({promise,name}:{promise:ReturnType<typeof getPhotos>;name:string}){const photo=(await promise)?.items[0];return <div className="detail-photo"><PhotoImage src={photo?.url} alt={photo?.title??name} priority/><div className="photo-caption">{photo?.photoType==="AWARD"&&<b>한국관광공사 관광사진 수상작</b>}{photo?.title}<span>{photo?.source} · {photo?.photographer||"촬영자 정보 없음"}</span></div></div>;}
async function PlaceSection({promise,name,code}:{promise:ReturnType<typeof getRecommendations>;name:string;code:string}){return <Recommendations data={await promise} regionName={name} regionCode={code}/>;}
async function GallerySection({promise,code}:{promise:ReturnType<typeof getPhotos>;code:string}){return <PhotoGallery regionCode={code} initial={await promise}/>;}
async function CrowdSection({promise,name,anchor}:{
  promise: ReturnType<typeof getCrowd>; name: string; anchor: string | null
}) {
  const crowd = await promise;
  const {target, forecasts, quietDays} = forecastDays(crowd?.items ?? []);
  const values = forecasts.map(d => Number(d.cnctrRate));
  const min = values.length ? Math.min(...values) : 0, max = values.length ? Math.max(...values) : 0;
  const subject = !anchor ? name : anchor.startsWith(name.slice(0,-1) + " ") ? anchor : `${name} ${anchor}`;
  return <section id="quiet" className="wrap detail-section quiet-section">
    <div>
      <p className="eyebrow"><CalendarDays size={15}/> 30-DAY FORECAST</p>
      <h2>한적한 방문일 찾기.</h2>
      {target ? <>
        <p><strong>{target}</strong> 한 곳의 집중률을 비교했어요. {forecasts.length === 30 ? "오늘부터 30일간의 예측입니다." : `향후 30일 중 예측이 있는 ${forecasts.length}일을 보여드려요.`}</p>
        <div className="notice forecast-notice">
          <strong>{target} 기준 추천일</strong>
          <ol>{quietDays.map(d => <li key={d.baseYmd}>
            <time dateTime={d.baseYmd.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3")}>{d.baseYmd.slice(4,6)}월 {d.baseYmd.slice(6)}일</time>
            <span>집중률 {Number(d.cnctrRate).toFixed(1)}</span>
          </li>)}</ol>
          {crowd?.fetchedAt && <small>조회 시각 {new Date(crowd.fetchedAt).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</small>}
        </div>
      </> : <p>한국관광공사는 관광지별로 향후 30일의 집중률을 예측합니다.</p>}
      <p className="source-note">출처 ⓒ한국관광공사<br/>집중률은 방문객이 얼마나 몰릴지 나타내는 상대적인 값으로 당일 상황과 다를 수 있어요.</p>
    </div>
    {target ? <div>
      <div className="calendar-grid">{forecasts.map(d => {
        const level = Math.min(4,Math.floor((Number(d.cnctrRate)-min)/Math.max(1,max-min)*5));
        return <div key={d.baseYmd} className={`calendar-cell heat-${level}`} title={`${target} 집중률 ${d.cnctrRate}`}>
          <span>{d.baseYmd.slice(4,6)}.{d.baseYmd.slice(6)}</span>
          <strong>{Number(d.cnctrRate).toFixed(1)}</strong>
        </div>;
      })}</div>
      <p className="muted small">색이 옅고 숫자가 낮을수록 한적할 것으로 예상돼요.</p>
    </div> : <div className="empty-inline" role="status">
      <CalendarDays size={28}/>
      <p>{crowd ? `지금은 ${subject}의 날짜별 예측을 확인할 수 없어요.`
                : "관광공사 예측 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."}</p>
      <div className="forecast-links"><a className="button" href="#places">{name} 여행지 보기 <ArrowUpRight size={15}/></a>
      <Link className="back-link" href="/explore">다른 지역 둘러보기</Link></div>
    </div>}
  </section>;
}

async function ShareSection({promise,code,name,tagline}:{promise:ReturnType<typeof getPhotos>;code:string;name:string;tagline:string}){const photo=(await promise)?.items[0];return <Reactions code={code} name={name} tagline={tagline} imageUrl={photo?.url}/>;}
async function TripSection({promise,code,name,initialPet}:{promise:ReturnType<typeof getRecommendations>;code:string;name:string;initialPet:boolean}){return <TripPlanner key={code} regionCode={code} regionName={name} initial={await promise} initialPet={initialPet}/>;}
