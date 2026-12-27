import { test, expect } from "@playwright/test";

test("연속 조작, 주소 재진입, 초기화 시 지역 필터를 보존한다", async ({page}) => {
  // Keep this regression independent of the month's changing theme rankings.
  await page.route("**/api/v1/themes/NATURE", route => route.fulfill({json:{
    status:"LIVE", theme:"NATURE", baseYm:"202611", label:"자연관광 검색량",
    availableCount:3, totalRegions:252, rule:"테스트", source:"테스트",
    items:[{code:"48850",value:76},{code:"48840",value:72},{code:"43800",value:80}]
  }}));
  await page.goto("/explore");
  await expect(page.getByLabel("시도 선택")).toBeEnabled();
  await expect(page.locator(".results-heading strong")).toHaveText("252개");
  await page.locator(".area-filter select").evaluate(select=>{
    (select as HTMLSelectElement).value = "48";
    select.dispatchEvent(new Event("change",{bubbles:true}));
    (document.querySelector(".theme-tabs button:nth-of-type(2)") as HTMLButtonElement).click();
    (document.querySelector(".policy-tabs button") as HTMLButtonElement).click();
  });
  const expected = {area:"48",theme:"NATURE",policy:"DECLINING"};
  await expect.poll(()=>Object.fromEntries(new URL(page.url()).searchParams)).toEqual(expected);
  await expect(page.locator(".results-heading strong")).toHaveText("2개");
  await page.getByRole("button",{name:"반려동물 장소 살펴보기"}).click();
  await page.getByRole("textbox",{name:"지역 검색",exact:true}).fill(" 하동 ");
  await page.getByRole("button",{name:"검색", exact:true}).click();
  await expect(page.locator(".region-card")).toHaveCount(1);
  await expect(page.locator(".region-card")).toHaveAttribute("href","/regions/48850?experience=PET#course");
  await page.reload();
  await expect(page.getByLabel("시도 선택")).toHaveValue("48");
  await expect(page.getByRole("textbox",{name:"지역 검색",exact:true})).toHaveValue("하동");
  await expect(page.locator(".region-card")).toHaveCount(1);
  await page.getByRole("textbox",{name:"지역 검색",exact:true}).fill("없는동네테스트");
  await page.getByRole("textbox",{name:"지역 검색",exact:true}).press("Enter");
  await page.getByRole("button",{name:"필터 초기화"}).click();
  await expect(page).toHaveURL(/\/explore$/);
  await expect(page.locator(".results-heading strong")).toHaveText("252개");
  await expect(page.getByRole("textbox",{name:"지역 검색",exact:true})).toHaveValue("");
  await expect(page.getByLabel("시도 선택")).toHaveValue("");
  await expect(page.getByRole("button",{name:"반려동물 장소 살펴보기"})).toHaveAttribute("aria-pressed","false");
});
