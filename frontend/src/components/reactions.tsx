"use client";
import {Heart,Bookmark,Share2,Check,MessageCircle,Copy} from "lucide-react";
import {useEffect,useState} from "react";
import {useSavedRegions} from "@/lib/saved";
import {useQuery,useMutation,useQueryClient} from "@tanstack/react-query";
declare global{interface Window{Kakao?:{init:(key:string)=>void;isInitialized:()=>boolean;Share:{sendDefault:(options:unknown)=>void}}}}
export function Reactions({code,name,tagline,imageUrl}:{code:string;name:string;tagline:string;imageUrl?:string}){
 const {codes,toggle}=useSavedRegions();const saved=codes.includes(code);const [message,setMessage]=useState("");const [kakaoReady,setKakaoReady]=useState(false),[nativeReady,setNativeReady]=useState(false);const client=useQueryClient();
 const {data}=useQuery<{liked:boolean;count:number}>({queryKey:["like",code],queryFn:async()=>{const r=await fetch(`/api/v1/regions/${code}/like`);if(!r.ok)throw Error();return r.json();}});
 const mutation=useMutation({mutationFn:async()=>{const r=await fetch(`/api/v1/regions/${code}/like`,{method:data?.liked?"DELETE":"PUT"});if(!r.ok)throw Error();return r.json();},onSuccess:value=>{client.setQueryData(["like",code],value);setMessage("");},onError:()=>setMessage("좋아요를 저장하지 못했어요. 다시 시도해 주세요.")});
 function save(){try{toggle(code);setMessage(saved?"저장을 취소했어요.":"이 브라우저에 지역을 저장했어요.");}catch{setMessage("브라우저 저장 공간을 사용할 수 없어요.");}}
 useEffect(()=>{let active=true;queueMicrotask(()=>{if(active)setNativeReady(typeof navigator.share==="function");});const key=process.env.NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY;if(!key)return()=>{active=false;};
  const ready=()=>{try{if(window.Kakao&&!window.Kakao.isInitialized())window.Kakao.init(key);if(active)setKakaoReady(!!window.Kakao?.isInitialized());}catch{if(active)setKakaoReady(false);}};
  let script=document.querySelector<HTMLScriptElement>('script[data-dasibom-kakao]');if(window.Kakao)queueMicrotask(ready);
  if(!script){script=document.createElement("script");script.src="https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js";script.integrity="sha384-DKYJZ8NLiK8MN4/C5P2dtSmLQ4KwPaoqAfyA/DfmEc1VDxu4yyC7wy6K1Hs90nka";script.crossOrigin="anonymous";script.dataset.dasibomKakao="true";script.addEventListener("load",ready);document.head.appendChild(script);}else script.addEventListener("load",ready);
  return()=>{active=false;script?.removeEventListener("load",ready);};
 },[]);
 function url(){return new URL(`/regions/${code}`,location.origin).toString();}
 async function copy(){try{await navigator.clipboard.writeText(url());setMessage("지역 링크를 복사했어요.");}catch{setMessage("복사하지 못했습니다. 주소창의 링크를 복사해 주세요.");}}
 async function nativeShare(){try{await navigator.share({title:`다시봄, ${name}`,text:tagline,url:url()});}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setMessage("공유하지 못했어요. 링크 복사를 이용해 주세요.");}}
 function kakao(){try{if(!window.Kakao?.isInitialized())throw Error();window.Kakao.Share.sendDefault({objectType:"feed",content:{title:`다시봄, ${name}`,description:tagline,imageUrl:imageUrl??`${location.origin}/opengraph-image`,link:{mobileWebUrl:url(),webUrl:url()}},buttons:[{title:"이 동네 만나보기",link:{mobileWebUrl:url(),webUrl:url()}}]});}catch{setMessage("카카오톡 공유를 시작하지 못했어요. 링크 복사를 이용해 주세요.");}}
 return <div className="reactions"><button aria-label={`${name} 좋아요 ${data?.count??0}개`} disabled={mutation.isPending||!data} aria-pressed={data?.liked??false} onClick={()=>mutation.mutate()}><Heart size={18} fill={data?.liked?"currentColor":"none"}/>{data?.count??0}</button><button aria-pressed={saved} onClick={save}>{saved?<Check size={18}/>:<Bookmark size={18}/>} {saved?"지역 저장됨":"지역 저장"}</button><button onClick={()=>void copy()}><Copy size={18}/> 링크 복사</button>{kakaoReady&&<button onClick={kakao}><MessageCircle size={18}/> 카카오톡</button>}{nativeReady&&<button onClick={()=>void nativeShare()}><Share2 size={18}/> 다른 앱으로 공유</button>}<span role="status" className="action-message">{message}</span></div>;
}
