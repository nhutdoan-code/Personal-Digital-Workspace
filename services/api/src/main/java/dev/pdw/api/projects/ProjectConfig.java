package dev.pdw.api.projects;

import java.io.IOException;
import java.nio.file.Path;
import java.time.Clock;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.unit.DataSize;

import dev.pdw.api.access.Audit;
import dev.pdw.api.access.Invites;
import tools.jackson.databind.ObjectMapper;

@Configuration
class ProjectConfig {

    @Bean
    Blobs blobs(@Value("${pdw.files.dir:./data/files}") String dir) throws IOException {
        return new Blobs(Path.of(dir));
    }

    @Bean
    ProjectService projectService(ProjectStore store, Invites invites, Blobs blobs, Audit audit, ObjectMapper json,
                                  @Value("${pdw.files.max-file:20MB}") DataSize maxFile, @Value("${pdw.files.max-project:500MB}") DataSize maxProject) {
        return new ProjectService(store, invites, blobs, audit, json, Clock.systemUTC(), new ProjectService.Limits(maxFile.toBytes(), maxProject.toBytes()));
    }
}
