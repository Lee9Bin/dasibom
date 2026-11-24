package kr.dasibom.application;

import com.fasterxml.jackson.databind.JsonNode;
import kr.dasibom.domain.Region;
import kr.dasibom.infrastructure.TourApiClient;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

@Service
public class ExperienceService {
    private final TourApiClient api;
    private static final Map<String,String> FIELDS=new LinkedHashMap<>();
    static {
        FIELDS.put("acmpyTypeCd","동반 가능 구역");FIELDS.put("acmpyPsblCpam","동반 가능 동물");FIELDS.put("acmpyNeedMtr","동반 시 준비사항");
        FIELDS.put("etcAcmpyInfo","기타 동반 안내");FIELDS.put("relaAcdntRiskMtr","사고 대비사항");FIELDS.put("relaPosesFclty","구비 시설");
        FIELDS.put("relaFrnshPrdlst","비치 품목");FIELDS.put("relaPurcPrdlst","구매 품목");FIELDS.put("relaRntlPrdlst","대여 품목");
    }
    public ExperienceService(TourApiClient api){this.api=api;}
    public Map<String,Object> list(Region region,int page) {return list(region,page,"12");}
    public Map<String,Object> list(Region region,int page,String type) {
        String code=RegionCodes.currentCode(region.getCode());
        try {
            var result=api.fetchPage("KorPetTourService2/areaBasedList2",Map.of("lDongRegnCd",code.substring(0,2),"lDongSignguCd",code.substring(2),"arrange","C","contentTypeId",type),8,page);
            var items=result.items().stream().filter(n->matchesRegion(n,region)).map(n->place(n,"PET",region.getCode())).toList();
            return Map.of("status",items.isEmpty()?"UNAVAILABLE":"LIVE","items",items,"page",page,"total",result.totalCount(),"hasMore",page*8<result.totalCount(),"source","출처: ⓒ한국관광공사","fetchedAt",Instant.now());
        } catch(TourApiClient.TourApiException e){return Map.of("status","ERROR","items",List.of(),"page",page,"total",0,"hasMore",false);}
    }
    public static boolean matchesRegion(JsonNode row,Region region){
        String source=row.path("lDongRegnCd").asText()+row.path("lDongSignguCd").asText();
        return RegionCodes.currentCode(region.getCode()).equals(source);
    }
    public Map<String,Object> detail(Region region,String ref) {
        if(!ref.matches("(?:PET|TOUR):[0-9]{1,12}"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"장소 식별자가 올바르지 않습니다.");
        String[] parts=ref.split(":");String provider=parts[0],id=parts[1];String service=provider.equals("PET")?"KorPetTourService2":"KorService2";
        var rows=api.fetch(service+"/detailCommon2",Map.of("contentId",id),1);
        var row=rows.stream().filter(n->id.equals(n.path("contentid").asText())&&matchesRegion(n,region)).findFirst();
        if(row.isEmpty())return Map.of("ref",ref,"status","MISSING");
        Map<String,Object> place=place(row.get(),provider,region.getCode());
        if(provider.equals("PET")) {
            try {
                var conditions=api.fetch(service+"/detailPetTour2",Map.of("contentId",id),1).stream().filter(n->id.equals(n.path("contentid").asText())).findFirst();
                var values=conditions.map(ExperienceService::conditions).orElse(List.of());
                place.put("conditions",values);place.put("conditionStatus",values.isEmpty()?"UNAVAILABLE":"LIVE");
            }catch(TourApiClient.TourApiException e){place.put("conditions",List.of());place.put("conditionStatus","ERROR");}
        }
        return Map.of("ref",ref,"status","LIVE","place",place);
    }
    public Map<String,Object> resolve(Region region,List<String> refs) {
        if(refs.isEmpty()||refs.size()>8||refs.stream().anyMatch(r->!r.matches("(?:PET|TOUR):[0-9]{1,12}")))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"일정은 올바른 장소 1~8개로 구성해 주세요.");
        List<Map<String,Object>> results=new ArrayList<>();
        try(var executor=Executors.newFixedThreadPool(4)) {
            var tasks=refs.stream().<Callable<Map<String,Object>>>map(ref->()->detail(region,ref)).toList();
            var futures=executor.invokeAll(tasks,18,TimeUnit.SECONDS);
            for(int i=0;i<refs.size();i++)try{results.add(futures.get(i).get());}catch(Exception e){results.add(Map.of("ref",refs.get(i),"status","ERROR"));}
        }catch(InterruptedException e){Thread.currentThread().interrupt();throw new TourApiClient.TourApiException("INTERRUPTED");}
        return Map.of("items",results,"fetchedAt",Instant.now(),"source","출처: ⓒ한국관광공사");
    }
    public static List<Map<String,String>> conditions(JsonNode row) {
        List<Map<String,String>> out=new ArrayList<>();
        FIELDS.forEach((field,label)->{String value=text(row.path(field).asText());if(!value.isBlank())out.add(Map.of("label",label,"value",value,"sourceField",field));});return out;
    }
    public static Map<String,Object> place(JsonNode row,String provider,String regionCode) {
        Map<String,Object> p=new LinkedHashMap<>();String id=row.path("contentid").asText();
        p.put("ref",provider+":"+id);p.put("provider",provider);p.put("contentid",id);p.put("regionCode",regionCode);
        for(String field:List.of("title","addr1","tel","contenttypeid","cpyrhtDivCd"))p.put(field,text(row.path(field).asText()));
        p.put("firstimage",Optional.ofNullable(CatalogService.safeImage(row.path("firstimage").asText())).orElse(""));
        p.put("mapx",row.path("mapx").asText());p.put("mapy",row.path("mapy").asText());
        p.put("conditions",List.of());p.put("conditionStatus",provider.equals("PET")?"NOT_REQUESTED":"NOT_APPLICABLE");
        p.put("source","출처: ⓒ한국관광공사");return p;
    }
    private static String text(String value){return value.replaceAll("(?i)<br\\s*/?>","\n").replaceAll("<[^>]*>","").strip();}
}
