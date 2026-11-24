package kr.dasibom.application;

import com.fasterxml.jackson.databind.JsonNode;
import kr.dasibom.domain.Region;
import kr.dasibom.infrastructure.TourApiClient;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class RecommendationService {
    private static final Map<String,String> TYPES=Map.of("ATTRACTION","12","FOOD","39","STAY","32");
    private final TourApiClient api;
    public RecommendationService(TourApiClient api){this.api=api;}

    public Map<String,Object> recommendations(Region region){
        Map<String,Object> categories=new LinkedHashMap<>();
        var types=List.of("ATTRACTION","FOOD","STAY");
        try(var executor=java.util.concurrent.Executors.newFixedThreadPool(3)) {
            var tasks=types.stream().<java.util.concurrent.Callable<Map<String,Object>>>map(type->()->{
                var page=api.fetchPage("KorService2/areaBasedList2",Map.of("lDongRegnCd",RegionCodes.currentCode(region.getCode()).substring(0,2),"lDongSignguCd",RegionCodes.currentCode(region.getCode()).substring(2),"arrange","Q","contentTypeId",TYPES.get(type)),50,1);
                var items=page.items().stream().filter(n->ExperienceService.matchesRegion(n,region)).map(this::place).toList();
                return Map.of("items",items,"available",page.totalCount(),"shown",items.size(),"status",items.isEmpty()?"EMPTY":"LIVE");
            }).toList();
            var futures=executor.invokeAll(tasks,9,java.util.concurrent.TimeUnit.SECONDS);
            for(int i=0;i<types.size();i++)try{categories.put(types.get(i),futures.get(i).get());}catch(Exception e){categories.put(types.get(i),Map.of("items",List.of(),"shown",0,"status","ERROR"));}
        }catch(InterruptedException e){Thread.currentThread().interrupt();for(String type:types)categories.putIfAbsent(type,Map.of("items",List.of(),"shown",0,"status","ERROR"));}
        return Map.of("categories",categories,"fetchedAt",Instant.now(),"mode","LIVE","source","출처: ⓒ한국관광공사");
    }
    private Map<String,Object> place(JsonNode n){
        Map<String,Object> p=new LinkedHashMap<>();
        for(String key:List.of("contentid","title","addr1","addr2","firstimage","firstimage2","cpyrhtDivCd","mapx","mapy","tel"))p.put(key,n.path(key).asText(""));
        p.put("firstimage",Optional.ofNullable(CatalogService.safeImage(n.path("firstimage").asText())).orElse(""));
        return p;
    }
}
