import { describe, expect, it } from "vitest";
import { forecastDays } from "./forecast";

const now = new Date("2026-12-21T15:01:00Z"); // 12/22 in Seoul
const row = (baseYmd: string, cnctrRate: string, tAtsNm = "최참판댁") => ({ baseYmd, cnctrRate, tAtsNm });

describe("관광지별 날짜 예측", () => {
  it("한국 날짜 기준 30일만 비교하고 날짜가 중복되거나 관광지가 달라도 섞지 않는다", () => {
    const { target, forecasts, quietDays } = forecastDays([
      row("20261221","1","과거 장소"), row("20270121","0","범위 밖"),
      row("20261223","13"), row("20261222","0"), row("20261223",""),
      row("20261224","1","삼성궁"), row("20270120","11"), row("20261225","13")
    ], now);
    expect(target).toBe("최참판댁");
    expect(forecasts.map(d=>d.baseYmd)).toEqual(["20261222","20261223","20261225","20270120"]);
    expect(quietDays.map(d=>d.baseYmd)).toEqual(["20261222","20270120","20261223"]);
  });
  it("빈 응답이나 잘못된 날짜, 장소, 수치로 추천일을 만들지 않는다", () => {
    expect(forecastDays([],now).quietDays).toEqual([]);
    expect(forecastDays([row("20261225","  "), row("20261230","1"," "), row("20261229","NaN"),
      row("20261231","-1"), row("20261232","9")],now).forecasts).toEqual([]);
    expect(forecastDays([row("20270230","1")],new Date("2027-02-20")).forecasts).toEqual([]);
  });
});
