package kr.dasibom;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import kr.dasibom.application.CatalogService;
import kr.dasibom.application.VisitorInsightService;
import kr.dasibom.domain.LikeRepository;
import kr.dasibom.domain.Region;
import kr.dasibom.domain.RegionRepository;
import kr.dasibom.infrastructure.TourApiClient;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ForecastTest {
    private final RegionRepository regions = mock(RegionRepository.class);
    private final TourApiClient api = mock(TourApiClient.class);
    private final CatalogService catalog = new CatalogService(regions, mock(LikeRepository.class), api, mock(VisitorInsightService.class));
    private static final String OP = "TatsCnctrRateService/tatsCnctrRatedList";

    private void givenRegion(String code, String anchor) {
        Region region = mock(Region.class);
        when(region.getCode()).thenReturn(code);
        when(region.getAnchorPlace()).thenReturn(anchor);
        when(regions.findById(code)).thenReturn(Optional.of(region));
    }

    private JsonNode row(String code, String place) {
        return new ObjectMapper().createObjectNode().put("signguCd", code).put("tAtsNm", place);
    }

    @ParameterizedTest
    @CsvSource({"48850,하동 최참판댁,최참판댁", "48840,남해 독일마을,독일마을", "43150,의림지,제천 의림지와 제림"})
    void verifiesBothDistrictAndVenue(String code, String anchor, String name) {
        givenRegion(code, anchor);
        var params = Map.of("areaCd", code.substring(0, 2), "signguCd", code, "tAtsNm", name);
        var correct = row(code, name);
        when(api.fetch(OP, params, 30)).thenReturn(List.of(row(code, "의림지솔밭공원"), row("11110", name), correct));
        assertEquals(List.of(correct), catalog.crowding(code));
        verifyNoMoreCalls(params);
    }

    @Test void emptyGuryeIsNotReplacedWithAnotherRegion() {
        givenRegion("46730", "화엄사");
        assertTrue(catalog.crowding("46730").isEmpty());
        verifyNoMoreCalls(Map.of("areaCd", "12", "signguCd", "12730", "tAtsNm", "화엄사"));
    }

    @Test void changedAnchorIsNotOverridden() {
        givenRegion("48850", "삼성궁");
        catalog.crowding("48850");
        verifyNoMoreCalls(Map.of("areaCd", "48", "signguCd", "48850", "tAtsNm", "삼성궁"));
    }

    @Test void noAnchorUsesOnlyTheDistrictAndPropagatesOutages() {
        givenRegion("11110", null);
        var params = Map.of("areaCd", "11", "signguCd", "11110");
        when(api.fetch(OP, params, 30)).thenThrow(new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE"));
        assertThrows(TourApiClient.TourApiException.class, () -> catalog.crowding("11110"));
        verifyNoMoreCalls(params);
    }

    private void verifyNoMoreCalls(Map<String,String> params) {
        verify(api).fetch(OP, params, 30);
        verifyNoMoreInteractions(api);
    }
}
