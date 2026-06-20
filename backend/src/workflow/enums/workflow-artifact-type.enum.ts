/**
 * Enumeration for different types of workflow artifacts.
 *
 * @remarks
 * These types correspond to various operations that produce artifacts during
 * the workflow of a repository environment.
 */
export enum WorkflowArtifactTypeEnum {
  NODE_AUDIT = 'node_audit',
  NODE_DEPS_SCAN = 'node_deps_scan',
}
