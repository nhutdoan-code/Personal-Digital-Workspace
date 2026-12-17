package dev.pdw.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import dev.pdw.api.auth.OwnerCli;

@SpringBootApplication
public class PdwApiApplication {
    public static void main(String[] args) throws Exception {
        if (OwnerCli.handles(args)) {
            OwnerCli.run(args);
            return;
        }
        SpringApplication.run(PdwApiApplication.class, args);
    }
}
