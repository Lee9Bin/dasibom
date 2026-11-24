package kr.dasibom.application;

import com.fasterxml.jackson.databind.JsonNode;
import kr.dasibom.domain.Region;
import kr.dasibom.domain.RegionRepository;
import kr.dasibom.infrastructure.TourApiClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.*;

/** Request-time theme discovery. No public API responses or derived scores are persisted. */
@Service
public class ThemeService {
    private record Index(String code, String label) {}
    private static final Map<String, Index> INDICES = Map.of(
        "NATURE", new Index("1205", "자연관광 검색량"),
        "HEALING", new Index("1102", "휴식·힐링 SNS 언급량"),
        "CULTURE", new Index("1201", "문화관광 검색량"),
        "FOOD", new Index("1111", "음식 검색량"),
        "STAY", new Index("1110", "숙박 검색량"),
        "ACTIVITY", new Index("1204", "체험관광 검색량")
    );
    private final TourApiClient api;
    private final RegionRepository regions;
    public ThemeService(TourApiClient api, RegionRepository regions) { this.api=api; this.regions=regions; }

    public Map<String,Object> discover(String theme) {
        Index index=INDICES.get(theme);
        if(index==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"지원하지 않는 여행 테마입니다.");
        List<Region> all=regions.findAll();
        Set<String> codes=new HashSet<>();all.forEach(r->codes.add(r.getCode()));
        String month=null;
        long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(6);
        try {
            for(int back=1;back<=12&&System.nanoTime()<deadline;back++) {
                String candidate=YearMonth.now(ZoneId.of("Asia/Seoul")).minusMonths(back).format(DateTimeFormatter.ofPattern("yyyyMM"));
                if(!api.fetch("AreaTarResDemService/areaTarSvcDemList",Map.of("baseYm",candidate,"areaCd","11","tarSvcDemIxCd","11"),1).isEmpty()) { month=candidate;break; }
            }
        } catch(TourApiClient.TourApiException e) { return result(theme,index,null,Map.of(),0,all.size(),true); }
        if(month==null) return result(theme,index,null,Map.of(),0,all.size(),false);
        final String baseYm=month;
        List<String> areas=all.stream().map(r->(baseYm.compareTo("202607")>=0?RegionCodes.currentCode(r.getCode()):r.getCode()).substring(0,2)).distinct().sorted().toList();
        String prefix=index.code.startsWith("12")?"culResDemIx":"tarSvcDemIx";
        String operation="AreaTarResDemService/"+(index.code.startsWith("12")?"areaCulResDemList":"areaTarSvcDemList");
        List<Callable<List<JsonNode>>> tasks=areas.stream().<Callable<List<JsonNode>>>map(area->()->{
            var page=api.fetchPage(operation,Map.of("baseYm",baseYm,"areaCd",area,prefix+"Cd",index.code),300,1);
            if(page.totalCount()>page.items().size())throw new TourApiClient.TourApiException("INCOMPLETE_THEME_PAGE");
            return page.items();
        }).toList();
        Map<String,Double> values=new HashMap<>();boolean failed=false;
        try(var executor=Executors.newFixedThreadPool(6)) {
            for(var future:executor.invokeAll(tasks,12,TimeUnit.SECONDS)) {
                try {
                    for(JsonNode row:future.get()) {
                        String code=RegionCodes.serviceCode(row.path("signguCd").asText());
                        if(!codes.contains(code)||!index.code.equals(row.path(prefix+"Cd").asText())||!baseYm.equals(row.path("baseYm").asText()))continue;
                        try {
                            double value=Double.parseDouble(row.path(prefix+"Val").asText().replace(",",""));
                            if(Double.isFinite(value)&&value>=0)values.put(code,value);
                        } catch(NumberFormatException ignored) { }
                    }
                } catch(Exception e) { failed=true; }
            }
        } catch(InterruptedException e) { Thread.currentThread().interrupt();failed=true; }
        return result(theme,index,baseYm,values,areas.size(),all.size(),failed);
    }

    // Include all ties at the median; never break ties by arbitrary administrative code.
    public static List<Map<String,Object>> select(Map<String,Double> values) {
        var sorted=values.values().stream().filter(Double::isFinite).filter(v->v>=0).sorted().toList();
        if(sorted.isEmpty())return List.of();
        double median=sorted.get(sorted.size()/2);
        return values.entrySet().stream().filter(e->Double.isFinite(e.getValue())&&e.getValue()>=median)
            .sorted(Map.Entry.<String,Double>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()))
            .map(e->Map.<String,Object>of("code",e.getKey(),"value",e.getValue())).toList();
    }
    private static Map<String,Object> result(String theme,Index index,String month,Map<String,Double> values,int areas,int total,boolean failed) {
        Map<String,Object> out=new LinkedHashMap<>();
        out.put("status",values.isEmpty()?(failed?"ERROR":"UNAVAILABLE"):(failed||values.size()<total?"PARTIAL":"LIVE"));
        out.put("theme",theme);out.put("indexCode",index.code);out.put("label",index.label);out.put("baseYm",month);
        out.put("items",select(values));out.put("availableCount",values.size());out.put("totalRegions",total);out.put("requestedAreas",areas);
        out.put("rule","확인된 지역 중 해당 수요 지표가 상위 절반인 곳을 표시합니다. 경계값이 같은 지역은 함께 포함합니다.");
        out.put("source","출처: ⓒ한국관광공사");return out;
    }
}
