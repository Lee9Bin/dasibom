package kr.dasibom;

import com.fasterxml.jackson.databind.ObjectMapper;
import kr.dasibom.application.*;
import kr.dasibom.domain.*;
import kr.dasibom.infrastructure.TourApiClient;
import org.junit.jupiter.api.Test;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class BasicFixTest {
    private final ObjectMapper mapper=new ObjectMapper();
    private Region region(String code,String name){var r=mock(Region.class);when(r.getCode()).thenReturn(code);when(r.getName()).thenReturn(name);when(r.getAreaCode()).thenReturn(code.substring(0,2));return r;}
    @Test void retainsOfficialValuesAboveOneHundred() throws Exception {
        var data=MetricService.parseMetrics(List.of(mapper.readTree("{\"tarSvcDemIxCd\":\"1102\",\"tarSvcDemIxVal\":\"149.81\"}")),false);
        assertEquals(149.81,data.getFirst().get("value"));
    }
    @Test void failedCategoryDoesNotHideSuccessfulCategories() throws Exception {
        var api=mock(TourApiClient.class);
        when(api.fetchPage(anyString(),anyMap(),eq(50),eq(1))).thenAnswer(call->{
            Map<String,String> params=call.getArgument(1);
            if(params.get("contentTypeId").equals("12"))throw new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE");
            var items=params.get("contentTypeId").equals("39")?List.of(mapper.readTree("{\"contentid\":\"1\",\"title\":\"식당\",\"lDongRegnCd\":\"11\",\"lDongSignguCd\":\"110\"}")):List.<com.fasterxml.jackson.databind.JsonNode>of();
            return new TourApiClient.PagedResult(items,items.size(),1,50);
        });
        var result=new RecommendationService(api).recommendations(region("11110","종로구"));
        var categories=(Map<?,?>)result.get("categories");
        assertEquals("ERROR",((Map<?,?>)categories.get("ATTRACTION")).get("status"));
        assertFalse(((Map<?,?>)categories.get("ATTRACTION")).containsKey("available"));
        assertEquals("LIVE",((Map<?,?>)categories.get("FOOD")).get("status"));
        assertEquals("EMPTY",((Map<?,?>)categories.get("STAY")).get("status"));
    }
    @Test void missingGalleryFallsBackToPlacesWithinTheRequestedRegion() throws Exception {
        var r=region("11350","노원구");var repo=mock(RegionRepository.class);when(repo.findById("11350")).thenReturn(Optional.of(r));var api=mock(TourApiClient.class);
        when(api.fetch(contains("gallery"),anyMap(),eq(100))).thenReturn(List.of());
        when(api.fetch(eq("KorService2/areaBasedList2"),anyMap(),eq(12))).thenReturn(List.of(mapper.readTree("{\"contentid\":\"1\",\"title\":\"지역 관광지\",\"firstimage\":\"https://tong.visitkorea.or.kr/test.jpg\"}")));
        when(api.imageAvailable(anyString())).thenReturn(true);
        var result=new CatalogService(repo,mock(LikeRepository.class),api,mock(VisitorInsightService.class)).summary(r,true);
        assertEquals("LIVE",result.get("dataStatus"));assertEquals("PLACE",((Map<?,?>)result.get("heroPhoto")).get("photoType"));
        verify(api).fetch(eq("KorService2/areaBasedList2"),argThat(p->"11".equals(p.get("lDongRegnCd"))&&"350".equals(p.get("lDongSignguCd"))),eq(12));
    }
    @Test void photoOutageKeepsTheRegionAndReportsError() {
        var r=region("11350","노원구");var repo=mock(RegionRepository.class);when(repo.findById("11350")).thenReturn(Optional.of(r));var api=mock(TourApiClient.class);
        when(api.fetch(anyString(),anyMap(),anyInt())).thenThrow(new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE"));
        var result=new CatalogService(repo,mock(LikeRepository.class),api,mock(VisitorInsightService.class)).summary(r,true);
        assertEquals("11350",result.get("code"));assertEquals("ERROR",result.get("dataStatus"));assertNull(result.get("heroPhoto"));
    }
    @Test void themesUseOneCommonMonthAndReportPartialCoverage() throws Exception {
        var first=region("11110","종로구");var second=region("46730","구례군");var repo=mock(RegionRepository.class);when(repo.findAll()).thenReturn(List.of(first,second));
        var api=mock(TourApiClient.class);when(api.fetch(anyString(),anyMap(),eq(1))).thenReturn(List.of(mapper.readTree("{}")));
        String month=YearMonth.now(ZoneId.of("Asia/Seoul")).minusMonths(1).format(DateTimeFormatter.ofPattern("yyyyMM"));
        when(api.fetchPage(anyString(),anyMap(),eq(300),eq(1))).thenAnswer(call->{Map<String,String> params=call.getArgument(1);if(params.get("areaCd").equals("11"))throw new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE");return new TourApiClient.PagedResult(List.of(mapper.readTree("{\"baseYm\":\""+month+"\",\"signguCd\":\"12730\",\"tarSvcDemIxCd\":\"1102\",\"tarSvcDemIxVal\":\"149.81\"}")),1,1,300);});
        var result=new ThemeService(api,repo).discover("HEALING");
        assertEquals("PARTIAL",result.get("status"));assertEquals(1,result.get("availableCount"));assertEquals(month,result.get("baseYm"));
        assertEquals("46730",((Map<?,?>)((List<?>)result.get("items")).getFirst()).get("code"));
    }
    @Test void integratedProvinceKeepsStableServiceCodesAndOldNameSearch() {
        var gwangju=region("29110","동구");when(gwangju.getAreaName()).thenReturn("광주광역시");
        var jeonnam=region("46890","완도군");when(jeonnam.getAreaName()).thenReturn("전라남도");
        assertEquals("전남광주통합특별시",RegionNames.displayArea(gwangju));
        assertEquals("전남광주통합특별시",RegionNames.displayArea(jeonnam));
        assertTrue(RegionNames.matches(jeonnam,"전남광주통합특별시"));
        assertTrue(RegionNames.matches(jeonnam,"전라남도"));
        assertTrue(RegionNames.matchesArea(gwangju,"12"));
        assertTrue(RegionNames.matchesArea(jeonnam,"12"));
    }
    @Test void todaysDiscoveryWaitsForCompleteSourcesThenStaysStable() throws Exception {
        var wando=region("46890","완도군");when(wando.getAreaName()).thenReturn("전라남도");when(wando.getPopulationStatus()).thenReturn("DECLINING");
        var repo=mock(RegionRepository.class);when(repo.findAll()).thenReturn(List.of(wando));
        var api=mock(TourApiClient.class);
        var award=mapper.readTree("{\"koFilmst\":\"완도군\",\"koKeyWord\":\"완도군\",\"orgImage\":\"https://tong.visitkorea.or.kr/photo.jpg\",\"contentId\":\"1\",\"koTitle\":\"완도 사진\"}");
        when(api.fetch(eq("PhokoAwrdService/phokoAwrdList"),anyMap(),eq(100)))
            .thenThrow(new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE"))
            .thenReturn(List.of(award));
        var visitors=mock(VisitorInsightService.class);
        when(visitors.latest()).thenReturn(new VisitorInsightService.Snapshot(LocalDate.of(2026,9,4),Map.of("46890",100L),Map.of("46890",80)));
        var catalog=new CatalogService(repo,mock(LikeRepository.class),api,visitors);
        assertEquals("PENDING",catalog.today().get("status"));
        var first=catalog.today();
        assertEquals("46890",first.get("code"));
        assertEquals("전남광주통합특별시",first.get("areaName"));
        assertSame(first,catalog.today());
        verify(api,times(2)).fetch(eq("PhokoAwrdService/phokoAwrdList"),anyMap(),eq(100));
    }
}
