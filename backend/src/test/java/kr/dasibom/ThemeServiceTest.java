package kr.dasibom;
import kr.dasibom.application.ThemeService;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class ThemeServiceTest {
    @Test void includesTiesAndValidIndicesAboveOneHundred() {
        var result=ThemeService.select(Map.of("a",20.0,"b",100.0,"c",100.0,"d",149.81));
        assertEquals(List.of("d","b","c"),result.stream().map(r->r.get("code")).toList());
        assertEquals(149.81,result.getFirst().get("value"));
    }
    @Test void missingInvalidAndUniformValuesAreNotInvented() {
        assertTrue(ThemeService.select(Map.of()).isEmpty());
        assertEquals(2,ThemeService.select(Map.of("a",0.0,"b",0.0,"c",Double.NaN)).size());
    }
}
