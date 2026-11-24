package kr.dasibom;
import com.fasterxml.jackson.databind.*;
import kr.dasibom.application.ExperienceService;
import kr.dasibom.domain.Region;
import kr.dasibom.infrastructure.TourApiClient;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class ExperienceServiceTest {
 private final ObjectMapper mapper=new ObjectMapper();
 private Region region(){var r=mock(Region.class);when(r.getCode()).thenReturn("51130");return r;}
 private JsonNode row(String extra)throws Exception{return mapper.readTree("{\"contentid\":\"126644\",\"title\":\"간현관광지\",\"lDongRegnCd\":\"51\",\"lDongSignguCd\":\"130\""+extra+"}");}
 @Test void preservesOnlyProvidedConditionsWithoutInventingPermission()throws Exception{
  var values=ExperienceService.conditions(mapper.readTree("{\"acmpyTypeCd\":\"일부구역 동반가능\",\"acmpyNeedMtr\":\"목줄 착용<br>이동장\",\"acmpyPsblCpam\":\"\"}"));
  assertEquals(2,values.size());assertEquals("일부구역 동반가능",values.getFirst().get("value"));assertEquals("목줄 착용\n이동장",values.getLast().get("value"));
 }
 @Test void listRejectsOtherDistrictsAndKeepsNoImagePlaces()throws Exception{
  var api=mock(TourApiClient.class);var bad=mapper.readTree("{\"contentid\":\"2\",\"lDongRegnCd\":\"51\",\"lDongSignguCd\":\"110\"}");
  when(api.fetchPage(anyString(),anyMap(),eq(8),eq(1))).thenReturn(new TourApiClient.PagedResult(List.of(row(""),bad),2,1,8));
  var result=new ExperienceService(api).list(region(),1);assertEquals(1,((List<?>)result.get("items")).size());assertEquals("LIVE",result.get("status"));verify(api).fetchPage(anyString(),argThat(params->"12".equals(params.get("contentTypeId"))),eq(8),eq(1));
 }
 @Test void listDistinguishesEmptyAndUpstreamFailure(){var api=mock(TourApiClient.class);var service=new ExperienceService(api);var region=region();when(api.fetchPage(anyString(),anyMap(),eq(8),eq(1))).thenReturn(new TourApiClient.PagedResult(List.of(),0,1,8));assertEquals("UNAVAILABLE",service.list(region,1).get("status"));when(api.fetchPage(anyString(),anyMap(),eq(8),eq(1))).thenThrow(new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE"));assertEquals("ERROR",service.list(region,1).get("status"));}
 @Test void detailPreservesPlaceWhenConditionsFail()throws Exception{var api=mock(TourApiClient.class);when(api.fetch(contains("detailCommon"),anyMap(),eq(1))).thenReturn(List.of(row("")));when(api.fetch(contains("detailPet"),anyMap(),eq(1))).thenThrow(new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE"));var result=new ExperienceService(api).detail(region(),"PET:126644");assertEquals("LIVE",result.get("status"));assertEquals("ERROR",((Map<?,?>)result.get("place")).get("conditionStatus"));}
 @Test void sharedIdsCannotEscapeRegionOrFetchArbitraryProviders()throws Exception{var api=mock(TourApiClient.class);when(api.fetch(anyString(),anyMap(),eq(1))).thenReturn(List.of(mapper.readTree("{\"contentid\":\"126644\",\"lDongRegnCd\":\"11\",\"lDongSignguCd\":\"110\"}")));var service=new ExperienceService(api);assertEquals("MISSING",service.detail(region(),"PET:126644").get("status"));assertThrows(ResponseStatusException.class,()->service.resolve(region(),List.of("OTHER:1")));assertThrows(ResponseStatusException.class,()->service.resolve(region(),Collections.nCopies(9,"PET:1")));verify(api,times(1)).fetch(anyString(),anyMap(),eq(1));}
 @Test void resolvingMixedSuccessRetainsRequestedOrder()throws Exception{var api=mock(TourApiClient.class);when(api.fetch(contains("detailCommon"),anyMap(),eq(1))).thenAnswer(call->{Map<String,String> params=call.getArgument(1);if(params.get("contentId").equals("9"))throw new TourApiClient.TourApiException("UPSTREAM_UNAVAILABLE");return List.of(row(""));});var result=new ExperienceService(api).resolve(region(),List.of("TOUR:9","TOUR:126644"));var items=(List<?>)result.get("items");assertEquals("ERROR",((Map<?,?>)items.getFirst()).get("status"));assertEquals("TOUR:126644",((Map<?,?>)items.getLast()).get("ref"));}
}
