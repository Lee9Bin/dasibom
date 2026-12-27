"use client";
import {useEffect,useRef,useState} from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type {Region} from "@/lib/types";
import {useRouter} from "next/navigation";
export default function RegionMap({regions}:{regions:Region[]}){
 const el=useRef<HTMLDivElement>(null);const [failed,setFailed]=useState(false);const router=useRouter();
 useEffect(()=>{if(!el.current)return;let map:maplibregl.Map|undefined;let disposed=false;const controller=new AbortController();const timeout=setTimeout(()=>{if(!disposed)setFailed(true);},15000);queueMicrotask(()=>{if(!disposed)setFailed(false);});
 try{maplibregl.setWorkerUrl("/vendor/maplibre/maplibre-gl-worker.mjs");map=new maplibregl.Map({container:el.current,center:[127.8,36.2],zoom:5.65,minZoom:4,maxZoom:10,style:{version:8,sources:{},layers:[{id:"background",type:"background",paint:{"background-color":"#e9ede2"}}]}});
 map.fitBounds([[124.6,33],[131.9,38.7]],{padding:24,duration:0});map.addControl(new maplibregl.NavigationControl(),"top-right");map.on("error",()=>{if(!disposed)setFailed(true);});
 map.on("load",async()=>{try{const response=await fetch("/data/korea-sgg.json",{signal:controller.signal});if(!response.ok)throw Error();const geo=await response.json() as GeoJSON.FeatureCollection;if(disposed)return;const byCode=new globalThis.Map(regions.map(r=>[r.code,r]));geo.features=geo.features.filter(f=>byCode.has(String(f.properties?.sgg))).map(f=>{const r=byCode.get(String(f.properties?.sgg))!;return {...f,properties:{...f.properties,name:r.name,areaName:r.areaName,hiddenScore:r.hiddenScore??-1,populationStatus:r.populationStatus,halfPrice:r.halfPrice}}});map!.addSource("regions",{type:"geojson",data:geo,generateId:true});map!.addLayer({id:"region-fill",type:"fill",source:"regions",paint:{"fill-color":["interpolate",["linear"],["get","hiddenScore"],-1,"#c8cbc5",0,"#dfe6d8",50,"#88a77f",100,"#315b40"],"fill-opacity":.88}});map!.addLayer({id:"region-line",type:"line",source:"regions",paint:{"line-color":"#f7f5ed","line-width":["case",["boolean",["feature-state","hover"],false],2.4,.65]}});const popup = new maplibregl.Popup({closeButton:false,closeOnClick:false,offset:12});
 let hovered:string|number|undefined;
 // Moving across neighbouring polygons doesn't leave the layer. Refresh
 // the label on feature changes and follow the pointer within one feature.
 map!.on("mousemove","region-fill",event=>{
   const feature=event.features?.[0];
   if (!feature || feature.id===undefined) return;
   map!.getCanvas().style.cursor="pointer";
   if (hovered!==feature.id) {
     if (hovered!==undefined) map!.setFeatureState({source:"regions",id:hovered},{hover:false});
     hovered=feature.id;
     map!.setFeatureState({source:"regions",id:hovered},{hover:true});
     const p=feature.properties;
     const title=document.createElement("strong");
     title.textContent=`${p.areaName} ${p.name}`;
     const caption=document.createElement("small");
     const policy=p.populationStatus==="DECLINING"?"인구감소지역":p.populationStatus==="INTEREST"?"관심지역":"";
     caption.textContent=[Number(p.hiddenScore)<0?"방문량 자료 없음":`숨은 점수 ${p.hiddenScore} / 100`,policy,p.halfPrice?"반값여행":""].filter(Boolean).join(" / ");
     const label=document.createElement("div");
     label.append(title,caption);
     popup.setDOMContent(label);
   }
   popup.setLngLat(event.lngLat);
   if(!popup.isOpen()) popup.addTo(map!);
 });
 map!.on("mouseleave","region-fill",()=>{
   map!.getCanvas().style.cursor="";
   if(hovered!==undefined) map!.setFeatureState({source:"regions",id:hovered},{hover:false});
   hovered=undefined;
   popup.remove();
 });
 map!.on("click","region-fill",event=>{
   const code=String(event.features?.[0]?.properties?.sgg??"");
   if(/^\d{5}$/.test(code)) router.push(`/regions/${code}`);
 });
 map!.once("idle",()=>{clearTimeout(timeout);if(!disposed)setFailed(false);});}catch{if(!disposed)setFailed(true);}});
 }catch{queueMicrotask(()=>{if(!disposed)setFailed(true);});}return()=>{disposed=true;clearTimeout(timeout);controller.abort();map?.remove();};},[regions,router]);
 return <div className="map-shell"><div ref={el} className="region-map" aria-label="지역 위치 지도"/>{failed&&<p className="map-warning" role="status">지도를 표시하지 못했습니다. 아래 지역 목록을 이용해 주세요.</p>}</div>;
}
