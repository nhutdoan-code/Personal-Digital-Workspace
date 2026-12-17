package dev.pdw.api.code;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

/** What Studio code keeps in Postgres (v0.4.0): the repo of a project, task branches, drafts, contributors. */
public interface CodeStore {

    record Repo(String projectId, String url, String defaultBranch, Instant connectedAt, Instant fetchedAt, String lastError) {}
    record Branch(String projectId, String branch, String taskId, String createdBy, Instant createdAt) {}
    /** content null = the file is deleted in this draft. */
    record Draft(String projectId, String branch, String path, String content, String baseBlob, Instant updatedAt, String updatedBy, String updatedByName) {}
    record Contrib(String actor, String name, String email) {}

    Optional<Repo> repo(String projectId);
    void saveRepo(String projectId, String url, String defaultBranch);
    void fetched(String projectId, String error);
    void removeRepo(String projectId);

    List<Branch> branches(String projectId);
    void addBranch(String projectId, String branch, String taskId, String createdBy);

    List<Draft> drafts(String projectId, String branch);
    Optional<Draft> draft(String projectId, String branch, String path);
    void putDraft(Draft d);
    boolean dropDraft(String projectId, String branch, String path);
    void clearDrafts(String projectId, String branch);

    void contributed(String projectId, String branch, Contrib c);
    List<Contrib> contributors(String projectId, String branch);
    void clearContributors(String projectId, String branch);
}
