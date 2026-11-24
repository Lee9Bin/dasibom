import type {Region} from "./types";

export const integratedAreaName="전남광주통합특별시";
export function areaGroup(code:string){return code==="29"||code==="46"?"12":code;}
export function areaMatches(region:Region,area:string){return !area||areaGroup(region.areaCode)===area;}
export function nameMatches(region:Region,query:string){
 if(!query)return true;
 const names=[region.name,region.areaName];
 if(region.areaCode==="46")names.push(integratedAreaName,"전라남도","전남");
 if(region.areaCode==="29")names.push(integratedAreaName,"광주광역시","광주");
 return names.some(name=>name.includes(query));
}
