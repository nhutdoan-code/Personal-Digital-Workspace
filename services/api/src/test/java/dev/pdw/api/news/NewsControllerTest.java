package dev.pdw.api.news;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;

class NewsControllerTest {

    @Test
    void onlyKnownParamsAreForwardedAndValuesAreEncoded() {
        var p = new LinkedMultiValueMap<String, String>();
        p.add("q", "giáo dục & AI");
        p.add("topic", "tech");
        p.add("evil", "1");
        var uri = NewsController.listUri(p).toString();
        assertThat(uri).startsWith("/news?").contains("topic=tech").doesNotContain("evil");
        assertThat(uri).doesNotContain("& AI").contains("%26");
    }

    @Test
    void intelDownGives502() {
        var c = new NewsController(RestClient.builder().baseUrl("http://127.0.0.1:1").build());
        var r = c.sources();
        assertThat(r.getStatusCode()).isEqualTo(HttpStatus.BAD_GATEWAY);
        assertThat(r.getBody()).contains("intel unavailable");
    }
}
