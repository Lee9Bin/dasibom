"use client";
import Image from "next/image";
import { useState } from "react";
import { Mountain } from "lucide-react";
import { safeTourImage, type Place } from "@/lib/types";

export function PlacePhoto({place}: {place: Place}) {
  const small = safeTourImage(place.firstimage2);
  const original = safeTourImage(place.firstimage);
  return <PhotoImage key={small ?? original} src={small ?? original} fallback={original} alt={place.title}
    sizes="(max-width: 700px) 50vw, 25vw"/>;
}

type PhotoProps = {
  src?: string | null;
  fallback?: string | null;
  alt: string;
  priority?: boolean;
  sizes?: string;
};

export function PhotoImage({src, fallback, alt, priority=false, sizes="(max-width: 700px) 100vw, 50vw"}: PhotoProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<string>();
  const url = [src, fallback].find(u => u && !failed.includes(u));
  if (!url) {
    const message = failed.length ? "사진을 불러오지 못했어요" : "풍경을 준비하고 있어요";
    return <div className="image-placeholder" role="img" aria-label={alt + " " + message}>
      <Mountain size={42} strokeWidth={1}/><span>{message}</span>
    </div>;
  }
  return <>
    <Image key={url} src={url} alt={alt} fill preload={priority} sizes={sizes}
      onError={() => setFailed(list => [...list, url])}
      onLoad={() => setLoaded(url)} className="cover-image"/>
    {!priority && loaded !== url && <div aria-hidden="true" className="image-placeholder photo-loading"><Mountain size={34} strokeWidth={1}/></div>}
  </>;
}
