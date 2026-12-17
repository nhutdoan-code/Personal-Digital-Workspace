import type { KnowledgeItem } from "@/types";

/** SAMPLE DATA — note titles suggested by the owner; bodies are starter outlines to replace. */
export const knowledge: KnowledgeItem[] = [
  {
    id: "spring-security",
    title: "Spring Security filter chain",
    category: "Backend",
    technology: "Spring",
    stage: "growing",
    updatedAt: "2026-11-26",
    summary: "How a request travels through the security filter chain and where authentication is decided.",
    related: ["zenith-books"],
    body: `## Why this note exists
Understanding the order of filters makes most Spring Security bugs obvious.

## Request path
1. \`DelegatingFilterProxy\` hands the request to the \`FilterChainProxy\`.
2. The first matching \`SecurityFilterChain\` is selected.
3. Authentication filters populate the \`SecurityContext\`.
4. \`AuthorizationFilter\` decides access.

\`\`\`java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
  return http
    .securityMatcher("/api/**")
    .authorizeHttpRequests(a -> a.anyRequest().authenticated())
    .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
    .build();
}
\`\`\`

## Open questions
- When to use multiple chains vs. one chain with matchers.`,
  },
  {
    id: "jwt-authentication",
    title: "JWT authentication",
    category: "Security",
    technology: "Spring",
    stage: "seed",
    updatedAt: "2026-11-25",
    summary: "Token structure, signing, expiry and refresh strategy for a stateless API.",
    related: ["zenith-books"],
    body: `## Structure
A JWT is \`header.payload.signature\`, each part base64url-encoded.

## Things to verify on every request
- Signature with the expected algorithm only
- \`exp\`, \`nbf\` and \`iss\` claims
- Audience matches this API

## To research
- Refresh token rotation and reuse detection`,
  },
  {
    id: "rest-api-design",
    title: "REST API design conventions",
    category: "Architecture",
    technology: "HTTP",
    stage: "evergreen",
    updatedAt: "2026-11-20",
    summary: "Resource naming, status codes, pagination and error envelopes used across projects.",
    related: ["zenith-books", "lucent"],
    body: `## Resource naming
Plural nouns, nested only one level: \`/books/{id}/reviews\`.

## Status codes
| Case | Code |
| --- | --- |
| Created | 201 |
| Validation failed | 422 |
| Conflict | 409 |

## Error envelope
\`\`\`json
{ "error": { "code": "BOOK_NOT_FOUND", "message": "…" } }
\`\`\``,
  },
  {
    id: "react-architecture",
    title: "React application architecture",
    category: "Frontend",
    technology: "React",
    stage: "growing",
    updatedAt: "2026-11-19",
    summary: "Feature folders, state boundaries and where data fetching belongs.",
    related: ["personal-digital-workspace"],
    body: `## Principles
- Group by feature, not by file type.
- Keep server state and UI state separate.
- Components receive data; features own logic.

## Folder shape
\`\`\`text
src/features/<feature>/
  components/
  hooks/
  index.ts
\`\`\``,
  },
  {
    id: "database-design",
    title: "Relational database design",
    category: "Database",
    technology: "SQL",
    stage: "seed",
    updatedAt: "2026-11-14",
    summary: "Normalisation, keys and indexing decisions, with notes on MariaDB and PostgreSQL differences.",
    related: ["zenith-books"],
    body: `## Normal forms
Aim for 3NF by default; denormalise only with a measured reason.

## Indexing checklist
- Index foreign keys used in joins
- Composite index order follows the query's equality columns first`,
  },
  {
    id: "docker-basics",
    title: "Containerising a Spring service",
    category: "Tools",
    technology: "Docker",
    stage: "seed",
    updatedAt: "2026-11-09",
    summary: "Multi-stage builds, image size and local compose setup for app + database.",
    related: ["zenith-books"],
    body: `## Multi-stage build
\`\`\`dockerfile
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY . .
RUN ./mvnw -q package -DskipTests

FROM eclipse-temurin:21-jre
COPY --from=build /src/target/app.jar /app.jar
ENTRYPOINT ["java","-jar","/app.jar"]
\`\`\``,
  },
];

export const knowledgeById = (id: string) => knowledge.find((k) => k.id === id);
