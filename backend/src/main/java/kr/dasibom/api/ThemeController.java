package kr.dasibom.api;
import kr.dasibom.application.ThemeService;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/v1/themes")
public class ThemeController {
    private final ThemeService service;
    public ThemeController(ThemeService service){this.service=service;}
    @GetMapping("/{theme}") public Object theme(@PathVariable String theme){return service.discover(theme);}
}
