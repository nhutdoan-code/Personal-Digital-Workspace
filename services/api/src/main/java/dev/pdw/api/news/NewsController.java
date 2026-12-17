package dev.pdw.api.news;

import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * News for the workspace (v0.1.3). The browser never talks to the Python service directly: this
 * controller forwards a fixed set of query parameters to `intel` and passes its JSON back.
 * Sign-in is still the demo gate in v0.1.3; v0.2.0 puts these routes behind real authentication.
 */
@RestController
@RequestMapping("/api/news")
public class NewsController {

    static final Set<String> LIST_PARAMS = Set.of("q", "topic", "region", "source", "limit", "offset", "refresh");

    private final RestClient intel;

    @org.springframework.beans.factory.annotation.Autowired
    public NewsController(@Value("${pdw.intel.url}") String intelUrl) {
        var rf = new SimpleClientHttpRequestFactory();
        rf.setConnectTimeout(Duration.ofSeconds(3));
        rf.setReadTimeout(Duration.ofSeconds(60));
        this.intel = RestClient.builder().baseUrl(intelUrl).requestFactory(rf).build();
    }

    NewsController(RestClient intel) {
        this.intel = intel;
    }

    @GetMapping(value = "/sources", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> sources() {
        return forward(URI.create("/news/sources"), null);
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> list(@RequestParam MultiValueMap<String, String> params) {
        return forward(listUri(params), null);
    }

    @GetMapping(value = "/article", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> article(@RequestParam String url) {
        var uri = UriComponentsBuilder.fromPath("/news/article").queryParam("url", "{u}").build(Map.of("u", url));
        return forward(uri, null);
    }

    @PostMapping(value = "/summarize", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> summarize(@RequestBody Map<String, Object> body) {
        var url = String.valueOf(body.getOrDefault("url", ""));
        var lang = "en".equals(body.get("lang")) ? "en" : "vi";
        return forward(URI.create("/news/summarize"), Map.of("url", url, "lang", lang));
    }

    /** Only known parameters reach the Python service; values are encoded, never spliced. */
    static URI listUri(MultiValueMap<String, String> params) {
        var b = UriComponentsBuilder.fromPath("/news");
        var vars = new LinkedMultiValueMap<String, String>();
        params.forEach((k, v) -> { if (LIST_PARAMS.contains(k) && !v.isEmpty()) vars.add(k, v.getFirst()); });
        var values = new java.util.HashMap<String, Object>();
        vars.forEach((k, v) -> { b.queryParam(k, "{" + k + "}"); values.put(k, v.getFirst()); });
        return b.build(values);
    }

    private ResponseEntity<String> forward(URI uri, Object body) {
        try {
            var spec = body == null
                    ? intel.get().uri(uri.toString())
                    : intel.post().uri(uri.toString()).contentType(MediaType.APPLICATION_JSON).body(body);
            var r = spec.retrieve().toEntity(String.class);
            return ResponseEntity.status(r.getStatusCode()).contentType(MediaType.APPLICATION_JSON).body(r.getBody());
        } catch (RestClientResponseException e) {
            return ResponseEntity.status(e.getStatusCode()).contentType(MediaType.APPLICATION_JSON).body(e.getResponseBodyAsString());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).contentType(MediaType.APPLICATION_JSON)
                    .body("{\"detail\":\"intel unavailable: " + e.getClass().getSimpleName() + "\"}");
        }
    }
}
