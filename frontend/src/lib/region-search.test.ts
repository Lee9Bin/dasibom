import {describe,expect,it} from "vitest";
import type {Region} from "./types";
import {areaGroup,areaMatches,nameMatches} from "./region-search";

describe("integrated province discovery",()=>{
 const wando={code:"46890",name:"완도군",areaCode:"46",areaName:"전남광주통합특별시"} as Region;
 const dong={code:"29110",name:"동구",areaCode:"29",areaName:"전남광주통합특별시"} as Region;
 it("finds both districts by current province and one province filter",()=>{
  expect(nameMatches(wando,"전남광주통합특별시")).toBe(true);
  expect(areaGroup(wando.areaCode)).toBe("12");
  expect(areaMatches(wando,"12")).toBe(true);
  expect(areaMatches(dong,"12")).toBe(true);
 });
 it("preserves searches using former province names",()=>{
  expect(nameMatches(wando,"전라남도")).toBe(true);
  expect(nameMatches(dong,"광주광역시")).toBe(true);
  expect(nameMatches(wando,"광주광역시")).toBe(false);
  expect(nameMatches(dong,"전라남도")).toBe(false);
 });
});
