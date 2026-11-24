package kr.dasibom.api;
import kr.dasibom.application.*;
import jakarta.validation.constraints.*;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController
@Validated
@RequestMapping("/api/v1/regions/{code}")
public class ExperienceController {
    private final CatalogService catalog;private final ExperienceService service;
    public ExperienceController(CatalogService catalog,ExperienceService service){this.catalog=catalog;this.service=service;}
    @GetMapping("/experiences") public Object list(@PathVariable @Pattern(regexp="\\d{5}") String code,@RequestParam(defaultValue="1") @Min(1) @Max(50) int page,@RequestParam(defaultValue="12") @Pattern(regexp="12|14|28|32|39") String type){return service.list(catalog.find(code),page,type);}
    @GetMapping("/course-places") public Object resolve(@PathVariable @Pattern(regexp="\\d{5}") String code,@RequestParam @Size(max=180) String refs){return service.resolve(catalog.find(code),Arrays.asList(refs.split(",",-1)));}
}
