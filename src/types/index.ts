import type { RecallRerankOption, RecallRerankTrace } from "../domain/recall-reranking.js";
import type { RuntimeAssetVersion } from "../domain/assets";
/**
 * Cortex SDK - TypeScript Types
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Conversations (Layer 1a)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type ConversationType = "user-agent" | "agent-agent";

/**
 * Conversation visibility for shareable chats
 * - 'private': Only owner can access (default)
 * - 'space': Anyone in the memory space can access
 * - 'public': Anyone with the conversationId can access
 */
export type ConversationVisibility = "private" | "space" | "public";

/** Message approval status for collaborative conversations */
export type MessageApprovalStatus = "pending" | "approved" | "rejected";

export interface Message {
  id: string;
  role: "user" | "agent" | "system";
  content: string;
  timestamp: number;
  participantId?: string; // Hive Mode/Collaborative: which participant sent this
  metadata?: Record<string, unknown>;
  /** Approval status for collaborative conversations (Phase 4) */
  approvalStatus?: MessageApprovalStatus;
  /** UserId who approved/rejected the message */
  approvedBy?: string;
  /** Timestamp of approval/rejection */
  approvedAt?: number;
}

/** Settings for collaborative conversations (Phase 4) */
export interface CollaborativeSettings {
  /** Whether messages from non-owners require approval */
  requireApproval: boolean;
  /** The owner who can approve messages */
  ownerUserId?: string;
  /** IDs of approved participants who don't need approval */
  approvedParticipants?: string[];
}

/** Additive invocation evidence; these fields are returned separately from persisted primary documents. */
export interface GraphCaptureMetadata {graphJobs?:import("../graph/types").GraphJobReceipt[];graphDisposition?:"queued"|"delivered";}

export interface Conversation extends GraphCaptureMetadata {
  _id: string;
  conversationId: string;
  memorySpaceId: string; // Memory space isolation
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  participantId?: string; // Hive Mode tracking
  type: ConversationType;
  participants: {
    userId?: string; // The human user in the conversation
    agentId?: string; // The agent/assistant in the conversation
    userIds?: string[]; // Collaborative: multiple human users (Phase 4)
    participantId?: string; // Hive Mode: who created this
    memorySpaceIds?: string[]; // Collaboration Mode (agent-agent)
  };
  messages: Message[];
  messageCount: number;
  metadata?: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
  /** Visibility for shareable chats. Defaults to 'private' if undefined. */
  visibility?: ConversationVisibility;
  /** Settings for collaborative conversations (Phase 4) */
  collaborativeSettings?: CollaborativeSettings;
}

export interface CreateConversationInput {
  conversationId?: string; // Auto-generated if not provided
  memorySpaceId: string; // Required
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  participantId?: string; // Hive Mode
  type: ConversationType;
  participants: {
    userId?: string; // The human user in the conversation
    agentId?: string; // The agent/assistant in the conversation
    userIds?: string[]; // Collaborative: multiple human users (Phase 4)
    participantId?: string; // Hive Mode: who created this
    memorySpaceIds?: string[]; // Collaboration Mode (agent-agent)
  };
  metadata?: Record<string, unknown>;
  /** Visibility for shareable chats. Defaults to 'private'. */
  visibility?: ConversationVisibility;
  /** Settings for collaborative conversations (Phase 4) */
  collaborativeSettings?: CollaborativeSettings;
}

/** Input for approving/rejecting a message (Phase 4) */
export interface ApproveMessageInput {
  conversationId: string;
  messageId: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Visibility & Access Control (Shareable Chats Phase 1)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Input for checking access to a conversation
 */
export interface CheckAccessInput {
  conversationId: string;
  userId?: string;
  memorySpaceId?: string;
}

/**
 * Result of an access check
 */
export interface CheckAccessResult {
  canView: boolean;
  canEdit: boolean;
  reason: string;
  visibility: ConversationVisibility | null;
}

/**
 * Input for setting conversation visibility
 */
export interface SetVisibilityInput {
  conversationId: string;
  visibility: ConversationVisibility;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sharing Grants (Shareable Chats Phase 2)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Type of share grant */
export type ShareGrantType = "user" | "space" | "link" | "domain";

/** Share status */
export type ShareStatus = "active" | "revoked" | "expired";

/** Granular permissions for a share */
export interface SharePermissions {
  canView: boolean;
  canViewFacts: boolean;
  canViewMemories: boolean;
  canContinue: boolean;
  canFork: boolean;
  canExport: boolean;
}

/** A conversation share record */
export interface ConversationShare {
  _id: string;
  shareId: string;
  conversationId: string;
  grantedBy: string;
  sourceMemorySpaceId: string;
  grantType: ShareGrantType;
  grantedTo?: string;
  permissions: SharePermissions;
  expiresAt?: number;
  maxViews?: number;
  viewCount: number;
  redactBefore?: number;
  redactSensitive: boolean;
  status: ShareStatus;
  tenantId?: string;
  createdAt: number;
  revokedAt?: number;
  /** Runtime validation - not stored */
  isValid?: boolean;
  invalidReason?: string;
}

/** Input for creating a share */
export interface CreateShareInput {
  conversationId: string;
  grantType: ShareGrantType;
  grantedTo?: string;
  permissions?: Partial<SharePermissions>;
  expiresAt?: number;
  maxViews?: number;
  redactBefore?: number;
  redactSensitive?: boolean;
}

/** Result of creating a share */
export interface CreateShareResult {
  shareId: string;
  expiresAt?: number;
  share: ConversationShare;
}

/** Filter for listing shares */
export interface ListSharesFilter {
  conversationId?: string;
  status?: ShareStatus;
  grantType?: ShareGrantType;
}

/** Result of revoking a share */
export interface RevokeShareResult {
  revoked: boolean;
  revokedAt: number;
  share: ConversationShare;
}

/** Result of checking share-based access */
export interface CheckShareAccessResult {
  hasAccess: boolean;
  permissions: SharePermissions | null;
  share: {
    shareId: string;
    grantType: ShareGrantType;
    expiresAt?: number;
    viewCount: number;
    maxViews?: number;
    redactBefore?: number;
    redactSensitive: boolean;
  } | null;
  reason: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Snapshots (Shareable Chats Phase 3)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Snapshot status */
export type SnapshotStatus = "active" | "archived" | "deleted";

/** Custom redaction rule */
export interface CustomRedaction {
  pattern: string;
  replacement: string;
}

/** Snapshot redaction metadata */
export interface SnapshotRedaction {
  piiRedacted: boolean;
  messagesRedactedBefore?: number;
  customRedactions?: CustomRedaction[];
}

/** Snapshot included content flags */
export interface SnapshotIncludedContent {
  messages: boolean;
  facts: boolean;
  memories: boolean;
}

/** Snapshot fact */
export interface SnapshotFact {
  factId: string;
  fact: string;
  factType: string;
  confidence: number;
}

/** A conversation snapshot record */
export interface ConversationSnapshot {
  _id: string;
  snapshotId: string;
  conversationId: string;
  messages: Message[];
  conversationType: ConversationType;
  participants: {
    userId?: string;
    agentId?: string;
    participantId?: string;
    memorySpaceIds?: string[];
  };
  messageCount: number;
  includedContent: SnapshotIncludedContent;
  redaction: SnapshotRedaction;
  facts?: SnapshotFact[];
  createdBy: string;
  memorySpaceId: string;
  tenantId?: string;
  status: SnapshotStatus;
  createdAt: number;
  snapshotOf: number;
}

/** Input for creating a snapshot */
export interface CreateSnapshotInput {
  conversationId: string;
  redactPII?: boolean;
  redactBefore?: number;
  customRedactions?: CustomRedaction[];
  includeFacts?: boolean;
  includeMemories?: boolean;
}

/** Result of creating a snapshot */
export interface CreateSnapshotResult {
  snapshotId: string;
  snapshot: ConversationSnapshot;
}

/** Filter for listing snapshots */
export interface ListSnapshotsFilter {
  conversationId?: string;
  includeArchived?: boolean;
}

export interface AddMessageInput {
  conversationId: string;
  message: {
    id?: string; // Auto-generated if not provided
    role: "user" | "agent" | "system";
    content: string;
    participantId?: string; // Updated for Hive Mode
    metadata?: Record<string, unknown>;
  };
}

export interface ListConversationsFilter {
  type?: ConversationType;
  userId?: string;
  tenantId?: string; // Multi-tenancy filter
  memorySpaceId?: string;
  participantId?: string; // Hive Mode tracking
  createdBefore?: number;
  createdAfter?: number;
  updatedBefore?: number;
  updatedAfter?: number;
  lastMessageBefore?: number;
  lastMessageAfter?: number;
  messageCount?: number | { min?: number; max?: number };
  metadata?: Record<string, unknown>;
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt" | "lastMessageAt" | "messageCount";
  sortOrder?: "asc" | "desc";
  includeMessages?: boolean;
}

export interface ListConversationsResult {
  conversations: Conversation[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface CountConversationsFilter {
  type?: ConversationType;
  userId?: string;
  tenantId?: string; // Multi-tenancy filter
  memorySpaceId?: string;
}

export interface GetHistoryOptions {
  limit?: number;
  offset?: number;
  sortOrder?: "asc" | "desc";
  since?: number; // Messages after timestamp
  until?: number; // Messages before timestamp
  roles?: ("user" | "agent" | "system")[]; // Filter by role
}

export interface GetConversationOptions {
  includeMessages?: boolean; // Default: true
  messageLimit?: number; // Limit messages returned
}

export interface SearchConversationsInput {
  query: string;
  filters?: {
    type?: ConversationType;
    userId?: string;
    memorySpaceId?: string; // Updated
    dateRange?: {
      start?: number;
      end?: number;
    };
    limit?: number;
  };
  options?: SearchConversationsOptions;
}

export interface SearchConversationsOptions {
  searchIn?: "content" | "metadata" | "both"; // Default: "content"
  matchMode?: "contains" | "exact" | "fuzzy"; // Default: "contains"
}

export interface ConversationSearchResult {
  conversation: Conversation;
  matchedMessages: Message[];
  highlights: string[];
  score: number;
}

export interface ExportConversationsOptions {
  filters?: {
    userId?: string;
    participantId?: string; // Hive Mode filter
    memorySpaceId?: string; // Updated
    conversationIds?: string[];
    type?: ConversationType;
    dateRange?: {
      start?: number;
      end?: number;
    };
  };
  format: "json" | "csv";
  includeMetadata?: boolean;
}

export interface ExportResult {
  format: "json" | "csv";
  data: string;
  count: number;
  exportedAt: number;
}

export interface ConversationDeletionResult {
  deleted: boolean;
  conversationId: string;
  messagesDeleted: number;
  deletedAt: number;
  restorable: boolean; // Always false for conversations
}

export interface DeleteManyConversationsOptions {
  dryRun?: boolean; // Preview what would be deleted
  requireConfirmation?: boolean; // Require explicit confirmation
  confirmationThreshold?: number; // Threshold for auto-confirm (default: 10)
}

export interface DeleteManyConversationsResult {
  deleted: number;
  conversationIds: string[];
  totalMessagesDeleted: number;
  wouldDelete?: number; // For dryRun mode
  dryRun?: boolean;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Immutable Store (Layer 1b)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface ImmutableEntry extends GraphCaptureMetadata {
  type: string;
  id: string;
  data: Record<string, unknown>;
  userId?: string;
  metadata?: {
    publishedBy?: string;
    tags?: string[];
    importance?: number;
    [key: string]: unknown;
  };
}

export interface ImmutableRecord {
  _id: string;
  type: string;
  id: string;
  data: Record<string, unknown>;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  userId?: string;
  version: number;
  previousVersions: ImmutableVersion[];
  metadata?: {
    publishedBy?: string;
    tags?: string[];
    importance?: number;
    [key: string]: unknown;
  };
  createdAt: number;
  updatedAt: number;
}

export interface ImmutableVersion {
  version: number;
  data: Record<string, unknown>;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

export interface ImmutableVersionExpanded {
  type: string;
  id: string;
  version: number;
  data: Record<string, unknown>;
  userId?: string;
  metadata?: Record<string, unknown>;
  timestamp: number;
  createdAt: number;
}

export interface ListImmutableFilter {
  type?: string;
  userId?: string;
  tenantId?: string; // Multi-tenancy filter
  limit?: number;
}

export interface SearchImmutableInput {
  query: string;
  type?: string;
  userId?: string;
  limit?: number;
}

export interface ImmutableSearchResult {
  entry: ImmutableRecord;
  score: number;
  highlights: string[];
}

export interface CountImmutableFilter {
  type?: string;
  userId?: string;
  tenantId?: string; // Multi-tenancy filter
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Mutable Store (Layer 1c)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MutableRecord extends GraphCaptureMetadata {
  _id: string;
  namespace: string;
  key: string;
  value: unknown;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  userId?: string;
  metadata?: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}

export interface SetMutableInput {
  namespace: string;
  key: string;
  value: unknown;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  userId?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateMutableInput {
  namespace: string;
  key: string;
  updater: (current: unknown) => unknown;
}

export interface ListMutableFilter {
  namespace: string;
  keyPrefix?: string;
  tenantId?: string; // Multi-tenancy filter
  userId?: string;
  limit?: number;
  offset?: number;
  updatedAfter?: number;
  updatedBefore?: number;
  sortBy?: "key" | "updatedAt" | "accessCount";
  sortOrder?: "asc" | "desc";
}

export interface CountMutableFilter {
  namespace: string;
  tenantId?: string; // Multi-tenancy filter
  userId?: string;
  keyPrefix?: string;
  updatedAfter?: number;
  updatedBefore?: number;
}

export interface PurgeNamespaceOptions extends GraphSyncOption {
  dryRun?: boolean;
  /** Tenant ID for multi-tenancy isolation (auto-injected from AuthContext) */
  tenantId?: string;
}

/**
 * Filter options for purgeMany operation
 */
export interface PurgeManyFilter {
  /** Required namespace to purge from */
  namespace: string;
  /** Filter by key prefix */
  keyPrefix?: string;
  /** Filter by user ID */
  userId?: string;
  /** Delete keys updated before this timestamp (ms since epoch) */
  updatedBefore?: number;
  /** Tenant ID for multi-tenancy isolation (auto-injected from AuthContext) */
  tenantId?: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Vector Memory (Layer 2)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type SourceType =
  | "conversation"
  | "system"
  | "tool"
  | "a2a"
  | "fact-extraction";
export type ContentType = "raw" | "summarized" | "fact";

export interface ConversationRef {
  conversationId: string;
  messageIds: string[];
}

export interface ImmutableRef {
  type: string;
  id: string;
  version?: number;
}

export interface MutableRef {
  namespace: string;
  key: string;
  snapshotValue: unknown;
  snapshotAt: number;
}

export interface FactsRef {
  factId: string;
  version?: number;
}

export interface MemoryMetadata {
  importance: number; // 0-100
  tags: string[];
  [key: string]: unknown;
}

export interface MemoryVersion {
  version: number;
  content: string;
  embedding?: number[];
  timestamp: number;
}

export interface MemoryEntry extends GraphCaptureMetadata {
  _id: string;
  memoryId: string;
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  participantId?: string; // Hive Mode
  userId?: string; // For user-owned memories
  agentId?: string; // For agent-owned memories
  content: string;
  contentType: ContentType;
  embedding?: number[];
  /** External evidence is a managed recall result, never a legacy write type. */
  sourceType: SourceType | "external";
  attribution?: "unverified_external";
  sourceLineage?: import("../domain/contracts.js").SourceLineage;
  sourceUserId?: string;
  sourceUserName?: string;
  sourceTimestamp: number;
  messageRole?: "user" | "agent" | "system"; // For semantic search weighting
  conversationRef?: ConversationRef;
  immutableRef?: ImmutableRef;
  mutableRef?: MutableRef;
  factsRef?: FactsRef; // Reference to Layer 3 fact
  importance: number;
  tags: string[];

  // Enrichment fields (for bullet-proof retrieval)
  enrichedContent?: string; // Concatenated searchable content for embedding
  factCategory?: string; // Category for filtering (e.g., "addressing_preference")

  version: number;
  previousVersions: MemoryVersion[];
  createdAt: number;
  updatedAt: number;
  lastAccessed?: number;
  accessCount: number;
}

export interface StoreMemoryInput {
  content: string;
  contentType: ContentType;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  participantId?: string; // Hive Mode tracking
  embedding?: number[];
  userId?: string; // For user-owned memories
  agentId?: string; // For agent-owned memories
  messageRole?: "user" | "agent" | "system"; // For semantic search weighting

  // Enrichment fields (for bullet-proof retrieval)
  enrichedContent?: string; // Concatenated searchable content for embedding
  factCategory?: string; // Category for filtering (e.g., "addressing_preference")

  source: {
    type: SourceType;
    userId?: string;
    userName?: string;
    timestamp?: number;
  };
  conversationRef?: ConversationRef;
  immutableRef?: ImmutableRef;
  mutableRef?: MutableRef;
  factsRef?: FactsRef; // Reference to Layer 3 fact
  metadata: MemoryMetadata;
  extractFacts?: (content: string) => Promise<Array<{
    fact: string;
    factType:
      | "preference"
      | "identity"
      | "knowledge"
      | "relationship"
      | "event"
      | "observation"
      | "custom";
    subject?: string;
    predicate?: string;
    object?: string;
    confidence: number;
    tags?: string[];
  }> | null>;
}

export interface SearchMemoriesOptions {
  tenantId?: string;
  participantId?: string;
  embedding?: number[];
  userId?: string;
  tags?: string[];
  sourceType?: SourceType;
  minImportance?: number;
  limit?: number;
  minScore?: number;
  /** Category to boost for bullet-proof retrieval (e.g., "addressing_preference") */
  queryCategory?: string;
}

export interface ListMemoriesFilter {
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy filter
  userId?: string;
  participantId?: string; // Filter by participant (Hive Mode)
  sourceType?: SourceType;
  limit?: number;
  enrichFacts?: boolean; // Include facts in results
}

export interface CountMemoriesFilter {
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy filter
  userId?: string;
  participantId?: string; // Filter by participant (Hive Mode)
  sourceType?: SourceType;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Layer 3: Memory Convenience API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Layers that can be explicitly skipped during remember() orchestration.
 *
 * - 'users': Don't auto-create user profile
 * - 'agents': Don't auto-register agent
 * - 'conversations': Don't store messages in ACID conversation layer
 * - 'vector': Don't store in vector memory layer
 * - 'facts': Don't auto-extract facts (even if LLM configured)
 * - 'graph': Don't sync to graph database (even if configured)
 */
export type SkippableLayer =
  | "users"
  | "agents"
  | "conversations"
  | "vector"
  | "facts"
  | "graph";

export interface RememberParams {
  /** Managed capture dedupe identity. Omission creates a new intent each call. Supply for recovery/replay. */
  requestId?: string;
  /** Optimistic canonical transcript revision for a new exchange. */
  expectedRevision?: number;
  /**
   * Memory space for isolation. If not provided, defaults to 'default'
   * with a warning. Auto-registers the memory space if it doesn't exist.
   */
  memorySpaceId?: string;

  /**
   * Multi-tenancy: SaaS platform isolation.
   * When provided, all data is scoped to this tenant.
   * Note: If using authContext, tenantId is auto-injected unless explicitly provided here.
   */
  tenantId?: string;

  /**
   * Conversation ID. Required.
   */
  conversationId: string;

  /**
   * The user's message content. Required.
   */
  userMessage: string;

  /**
   * The agent's response content. Required.
   */
  agentResponse: string;

  /**
   * User ID for user-owned memories. At least one of userId or agentId is required.
   * Auto-creates user profile if it doesn't exist (unless 'users' is in skipLayers).
   */
  userId?: string;

  /**
   * Agent ID for agent-owned memories. At least one of userId or agentId is required.
   * Auto-registers agent if it doesn't exist (unless 'agents' is in skipLayers).
   */
  agentId?: string;

  /**
   * Display name for the user (used in conversation tracking).
   * Required when userId is provided.
   */
  userName?: string;

  /**
   * Participant ID for Hive Mode tracking.
   * This tracks WHO stored the memory within a shared memory space,
   * distinct from userId/agentId which indicates ownership.
   */
  participantId?: string;

  /**
   * Layers to explicitly skip during orchestration.
   * By default, all configured layers are enabled.
   */
  skipLayers?: SkippableLayer[];

  // Optional extraction
  extractContent?: (
    userMessage: string,
    agentResponse: string,
  ) => Promise<string | null>;

  // Optional embedding
  generateEmbedding?: (content: string) => Promise<number[] | null>;

  // Optional fact extraction
  extractFacts?: (
    userMessage: string,
    agentResponse: string,
  ) => Promise<Array<{
    fact: string;
    factType:
      | "preference"
      | "identity"
      | "knowledge"
      | "relationship"
      | "event"
      | "observation"
      | "custom";
    subject?: string;
    predicate?: string;
    object?: string;
    confidence: number;
    tags?: string[];
  }> | null>;

  // Cloud Mode options
  autoEmbed?: boolean;
  autoSummarize?: boolean;

  // Metadata
  importance?: number;
  tags?: string[];

  /**
   * Fact deduplication strategy. Defaults to 'semantic' for maximum effectiveness.
   *
   * - 'semantic': Embedding-based similarity (most accurate, requires generateEmbedding)
   * - 'structural': Subject + predicate + object match (fast, good accuracy)
   * - 'exact': Normalized text match (fastest, lowest accuracy)
   * - false: Disable deduplication (previous behavior)
   *
   * The generateEmbedding function (if provided) is automatically reused for semantic matching.
   *
   * @default 'semantic' (with fallback to 'structural' if no generateEmbedding)
   */
  factDeduplication?: "semantic" | "structural" | "exact" | false;

  /**
   * Observer for real-time orchestration monitoring.
   *
   * Provides callbacks for tracking layer-by-layer progress during
   * the remember() orchestration flow. Integration-agnostic.
   *
   * @example
   * ```typescript
   * await cortex.memory.remember({
   *   memorySpaceId: 'user-123-space',
   *   conversationId: 'conv-123',
   *   userMessage: 'My name is Alex',
   *   agentResponse: "Nice to meet you, Alex!",
   *   userId: 'user-123',
   *   userName: 'Alex',
   *   agentId: 'assistant',
   *   observer: {
   *     onLayerUpdate: (event) => {
   *       console.log(`${event.layer}: ${event.status}`);
   *     },
   *   },
   * });
   * ```
   */
  observer?: OrchestrationObserver;
}

export interface RememberResult {
  /** Ordinary backend capture returns durable indexing status; facts/memories stay empty until indexed. */
  durable?: import('../client-runtime/types').RuntimeRememberResult;
  conversation: {
    messageIds: string[];
    conversationId: string;
  };
  memories: MemoryEntry[];
  facts: FactRecord[];

  /**
   * Belief revision actions taken for each extracted fact (v0.24.0+)
   *
   * Only populated when belief revision is enabled (default when LLM configured).
   * Each entry describes what action was taken for a fact and why.
   *
   * @example
   * ```typescript
   * const result = await cortex.memory.remember({...});
   * for (const revision of result.factRevisions ?? []) {
   *   console.log(`${revision.action}: ${revision.fact.fact}`);
   *   if (revision.superseded?.length) {
   *     console.log(`  Superseded: ${revision.superseded.map(f => f.fact).join(', ')}`);
   *   }
   * }
   * ```
   */
  factRevisions?: Array<{
    /** Action taken: ADD (new), UPDATE (merged), SUPERSEDE (replaced), NONE (skipped) */
    action: "ADD" | "UPDATE" | "SUPERSEDE" | "NONE";
    /** The resulting fact (or existing fact for NONE) */
    fact: FactRecord;
    /** Facts that were superseded by this action */
    superseded?: FactRecord[];
    /** Reason for the action from LLM or heuristics */
    reason?: string;
  }>;
}

/**
 * Parameters for rememberStream()
 *
 * Similar to RememberParams but accepts streaming response instead of complete string
 */
export interface RememberStreamParams {
  /**
   * Memory space for isolation. If not provided, defaults to 'default'
   * with a warning. Auto-registers the memory space if it doesn't exist.
   */
  memorySpaceId?: string;

  /**
   * Conversation ID. Required.
   */
  conversationId: string;

  /**
   * The user's message content. Required.
   */
  userMessage: string;

  /**
   * The streaming response from the agent.
   */
  responseStream: ReadableStream<string> | AsyncIterable<string>;

  /**
   * User ID for user-owned memories. At least one of userId or agentId is required.
   * Auto-creates user profile if it doesn't exist (unless 'users' is in skipLayers).
   */
  userId?: string;

  /**
   * Agent ID for agent-owned memories. At least one of userId or agentId is required.
   * Auto-registers agent if it doesn't exist (unless 'agents' is in skipLayers).
   */
  agentId?: string;

  /**
   * Display name for the user (used in conversation tracking).
   * Required when userId is provided.
   */
  userName?: string;

  /**
   * Participant ID for Hive Mode tracking.
   * This tracks WHO stored the memory within a shared memory space,
   * distinct from userId/agentId which indicates ownership.
   */
  participantId?: string;

  /**
   * Layers to explicitly skip during orchestration.
   * By default, all configured layers are enabled.
   */
  skipLayers?: SkippableLayer[];

  // Optional extraction
  extractContent?: (
    userMessage: string,
    agentResponse: string,
  ) => Promise<string | null>;

  // Optional embedding
  generateEmbedding?: (content: string) => Promise<number[] | null>;

  // Optional fact extraction
  extractFacts?: (
    userMessage: string,
    agentResponse: string,
  ) => Promise<Array<{
    fact: string;
    factType:
      | "preference"
      | "identity"
      | "knowledge"
      | "relationship"
      | "event"
      | "observation"
      | "custom";
    subject?: string;
    predicate?: string;
    object?: string;
    confidence: number;
    tags?: string[];
  }> | null>;

  // Cloud Mode options
  autoEmbed?: boolean;
  autoSummarize?: boolean;

  // Metadata
  importance?: number;
  tags?: string[];

  /**
   * Fact deduplication strategy. Defaults to 'semantic' for maximum effectiveness.
   *
   * - 'semantic': Embedding-based similarity (most accurate, requires generateEmbedding)
   * - 'structural': Subject + predicate + object match (fast, good accuracy)
   * - 'exact': Normalized text match (fastest, lowest accuracy)
   * - false: Disable deduplication (previous behavior)
   *
   * The generateEmbedding function (if provided) is automatically reused for semantic matching.
   *
   * @default 'semantic' (with fallback to 'structural' if no generateEmbedding)
   */
  factDeduplication?: "semantic" | "structural" | "exact" | false;

  /**
   * Observer for real-time orchestration monitoring.
   *
   * Provides callbacks for tracking layer-by-layer progress during
   * the rememberStream() orchestration flow. Integration-agnostic.
   */
  observer?: OrchestrationObserver;
}

/**
 * Result from rememberStream()
 *
 * Includes the standard RememberResult plus the complete response text
 */
export interface RememberStreamResult extends RememberResult {
  fullResponse: string; // The complete text from the stream
}

export interface ForgetOptions {
  deleteConversation?: boolean; // Delete ACID conversation too
  deleteEntireConversation?: boolean; // Delete whole conversation vs just messages
}

export interface ForgetResult {
  memoryDeleted: boolean;
  conversationDeleted: boolean;
  messagesDeleted: number;
  factsDeleted: number;
  factIds: string[];
  restorable: boolean;
}

export interface GetMemoryOptions extends DomainReadOptions {
  includeConversation?: boolean; // Fetch ACID conversation
}

export interface EnrichedMemory {
  memory: MemoryEntry;
  conversation?: Conversation;
  sourceMessages?: Message[];
  facts?: FactRecord[];
}

export interface SearchMemoryOptions extends SearchMemoriesOptions {
  enrichConversation?: boolean; // Fetch ACID for each result
}

export type EnrichedSearchResult = EnrichedMemory & {
  score?: number;
};

// Additional result types for memory operations with fact tracking
export interface DeleteMemoryResult {
  deleted: boolean;
  memoryId: string;
  factsDeleted: number;
  factIds: string[];
}

export interface DeleteManyResult {
  deleted: number;
  memoryIds: string[];
  factsDeleted: number;
  factIds: string[];
}

export interface ArchiveResult {
  archived: boolean;
  memoryId: string;
  restorable: boolean;
  factsArchived: number;
  factIds: string[];
}

export interface UpdateManyResult {
  updated: number;
  memoryIds: string[];
  factsAffected: number;
}

export interface StoreMemoryResult {
  memory: MemoryEntry;
  facts: FactRecord[];
}

export interface UpdateMemoryResult {
  memory: MemoryEntry;
  factsReextracted?: FactRecord[];
}

// Options interfaces for memory operations with fact integration
export interface DeleteMemoryOptions extends GraphSyncOption {
  cascadeDeleteFacts?: boolean; // Default: true
}

export interface UpdateMemoryOptions extends GraphSyncOption {
  reextractFacts?: boolean; // Default: false
  extractFacts?: (content: string) => Promise<Array<{
    fact: string;
    factType:
      | "preference"
      | "identity"
      | "knowledge"
      | "relationship"
      | "event"
      | "observation"
      | "custom";
    subject?: string;
    predicate?: string;
    object?: string;
    confidence: number;
    tags?: string[];
  }> | null>;
}

export interface ExportMemoriesOptions {
  tenantId?: string;
  signal?: AbortSignal;
  deadlineMs?: number;
  memorySpaceId: string;
  userId?: string;
  format: "json" | "csv";
  includeEmbeddings?: boolean;
  includeFacts?: boolean; // NEW: Include facts in export
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Layer 3: Facts Store (NEW)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Entity type for enriched fact extraction
export interface EnrichedEntity {
  name: string;
  type: string;
  fullValue?: string;
}

// Relation type for enriched fact extraction
export interface EnrichedRelation {
  subject: string;
  predicate: string;
  object: string;
}

export interface FactRecord extends GraphCaptureMetadata {
  _id: string;
  factId: string;
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  participantId?: string; // Hive Mode tracking
  userId?: string; // GDPR compliance - links to user
  fact: string; // The fact statement
  factType:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  subject?: string; // Primary entity
  predicate?: string; // Relationship type
  object?: string; // Secondary entity
  confidence: number; // 0-100
  sourceType: "conversation" | "system" | "tool" | "manual" | "a2a" | "fact-extraction";
  sourceRef?: {
    conversationId?: string;
    messageIds?: string[];
    memoryId?: string;
  };
  metadata?: Record<string, unknown>;
  tags: string[];

  // Enrichment fields (for bullet-proof retrieval)
  category?: string; // Specific sub-category (e.g., "addressing_preference")
  searchAliases?: string[]; // Alternative search terms
  semanticContext?: string; // Usage context sentence
  entities?: EnrichedEntity[]; // Extracted entities with types
  relations?: EnrichedRelation[]; // Subject-predicate-object triples for graph

  validFrom?: number;
  validUntil?: number;
  version: number;
  supersededBy?: string; // factId of newer version
  supersedes?: string; // factId of previous version
  createdAt: number;
  updatedAt: number;

  // Embedding for semantic search (v0.30.0+)
  embedding?: number[];
  supersedesEndpoint?: import("../facts/history").PendingRichEventV1["payload"]["supersedesEndpoint"];
  supersededByEndpoint?: import("../facts/history").PendingRichEventV1["payload"]["supersededByEndpoint"];
  historyReceipt?: import("../facts/history").HistoryReceipt;
}

export interface StoreFactParams {
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  participantId?: string; // Hive Mode tracking
  userId?: string; // GDPR compliance - links to user
  fact: string;
  factType:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  subject?: string;
  predicate?: string;
  object?: string;
  confidence: number;
  sourceType: "conversation" | "system" | "tool" | "manual" | "a2a" | "fact-extraction";
  sourceRef?: {
    conversationId?: string;
    messageIds?: string[];
    memoryId?: string;
  };
  metadata?: Record<string, unknown>;
  tags?: string[];

  // Enrichment fields (for bullet-proof retrieval)
  category?: string; // Specific sub-category (e.g., "addressing_preference")
  searchAliases?: string[]; // Alternative search terms
  semanticContext?: string; // Usage context sentence
  entities?: EnrichedEntity[]; // Extracted entities with types
  relations?: EnrichedRelation[]; // Subject-predicate-object triples for graph

  validFrom?: number;
  validUntil?: number;

  // Embedding for semantic search (v0.30.0+)
  embedding?: number[];
}

export interface ListFactsFilter {
  // Required
  memorySpaceId: string;

  // Multi-tenancy filter
  tenantId?: string;

  // Fact-specific filters
  factType?:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  subject?: string;
  predicate?: string;
  object?: string;
  minConfidence?: number;
  confidence?: number; // Exact match

  // Universal filters (Cortex standard)
  userId?: string;
  participantId?: string;
  tags?: string[];
  tagMatch?: "any" | "all";
  sourceType?: "conversation" | "system" | "tool" | "manual";

  // Date filters
  createdBefore?: Date;
  createdAfter?: Date;
  updatedBefore?: Date;
  updatedAfter?: Date;

  // Version filters
  version?: number;
  includeSuperseded?: boolean;

  // Temporal validity filters
  validAt?: Date; // Facts valid at specific time

  // Metadata filters
  metadata?: Record<string, unknown>;

  // Result options
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt" | "confidence" | "version";
  sortOrder?: "asc" | "desc";
}

export interface CountFactsFilter {
  // Required
  memorySpaceId: string;

  // Multi-tenancy filter
  tenantId?: string;

  // Fact-specific filters
  factType?:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  subject?: string;
  predicate?: string;
  object?: string;
  minConfidence?: number;
  confidence?: number; // Exact match

  // Universal filters (Cortex standard)
  userId?: string;
  participantId?: string;
  tags?: string[];
  tagMatch?: "any" | "all";
  sourceType?: "conversation" | "system" | "tool" | "manual";

  // Date filters
  createdBefore?: Date;
  createdAfter?: Date;
  updatedBefore?: Date;
  updatedAfter?: Date;

  // Version filters
  version?: number;
  includeSuperseded?: boolean;

  // Temporal validity
  validAt?: Date;

  // Metadata filters
  metadata?: Record<string, unknown>;
}

export interface SearchFactsOptions {
  tenantId?: string;
  // Fact-specific filters
  factType?:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  subject?: string;
  predicate?: string;
  object?: string;
  minConfidence?: number;
  confidence?: number; // Exact match

  // Universal filters (Cortex standard)
  userId?: string;
  participantId?: string;
  tags?: string[];
  tagMatch?: "any" | "all";
  sourceType?: "conversation" | "system" | "tool" | "manual";

  // Date filters
  createdBefore?: Date;
  createdAfter?: Date;
  updatedBefore?: Date;
  updatedAfter?: Date;

  // Version filters
  version?: number;
  includeSuperseded?: boolean;

  // Temporal validity
  validAt?: Date;

  // Metadata filters
  metadata?: Record<string, unknown>;

  // Result options
  limit?: number;
  offset?: number;
  sortBy?: "confidence" | "createdAt" | "updatedAt"; // Note: search doesn't return scores
  sortOrder?: "asc" | "desc";
}

export interface QueryBySubjectFilter {
  // Required
  memorySpaceId: string;
  subject: string;

  // Fact-specific filters
  factType?:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  predicate?: string;
  object?: string;
  minConfidence?: number;
  confidence?: number; // Exact match

  // Universal filters (Cortex standard)
  userId?: string;
  participantId?: string;
  tags?: string[];
  tagMatch?: "any" | "all";
  sourceType?: "conversation" | "system" | "tool" | "manual";
  createdBefore?: Date;
  createdAfter?: Date;
  updatedBefore?: Date;
  updatedAfter?: Date;
  version?: number;
  includeSuperseded?: boolean;
  validAt?: Date;
  metadata?: Record<string, unknown>;
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt" | "confidence";
  sortOrder?: "asc" | "desc";
}

export interface QueryByRelationshipFilter {
  // Required
  memorySpaceId: string;
  subject: string;
  predicate: string;

  // Fact-specific filters
  object?: string;
  factType?:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
  minConfidence?: number;
  confidence?: number; // Exact match

  // Universal filters (Cortex standard)
  userId?: string;
  participantId?: string;
  tags?: string[];
  tagMatch?: "any" | "all";
  sourceType?: "conversation" | "system" | "tool" | "manual";
  createdBefore?: Date;
  createdAfter?: Date;
  updatedBefore?: Date;
  updatedAfter?: Date;
  version?: number;
  includeSuperseded?: boolean;
  validAt?: Date;
  metadata?: Record<string, unknown>;
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt" | "confidence";
  sortOrder?: "asc" | "desc";
}

export interface UpdateFactInput {
  fact?: string;
  confidence?: number;
  tags?: string[];
  validUntil?: number;
  metadata?: Record<string, unknown>;

  // Enrichment fields (for bullet-proof retrieval)
  category?: string; // Specific sub-category (e.g., "addressing_preference")
  searchAliases?: string[]; // Alternative search terms
  semanticContext?: string; // Usage context sentence
  entities?: EnrichedEntity[]; // Extracted entities with types
  relations?: EnrichedRelation[]; // Subject-predicate-object triples for graph

  // Embedding for semantic search (v0.30.0+)
  embedding?: number[];
}

/**
 * Options for semantic search on facts (v0.30.0+)
 *
 * Uses vector embeddings to find semantically related facts,
 * unlike text search which requires keyword matching.
 */
export interface SemanticSearchFactsOptions {
  /** Multi-tenancy filter */
  tenantId?: string;

  /** Filter by user who created the fact */
  userId?: string;

  /** Minimum confidence threshold (0-100) */
  minConfidence?: number;

  /** Include superseded facts (default: false) */
  includeSuperseded?: boolean;

  /** Minimum similarity score (0-1, default: 0.3) */
  minScore?: number;

  /** Maximum results to return (default: 20) */
  limit?: number;

  /** Filter by tags (any match) */
  tags?: string[];

  /** Filter facts created after this date */
  createdAfter?: Date;

  /** Filter facts created before this date */
  createdBefore?: Date;
}

export interface DeleteManyFactsParams extends GraphSyncOption {
  // Required
  memorySpaceId: string;
  tenantId?: string;
  /** Physical clear preserves the existing destructive default: all retained versions. */
  includeSuperseded?: boolean;
  signal?: AbortSignal;
  deadlineMs?: number;

  // Optional filters
  userId?: string; // Filter by user (GDPR cleanup)
  factType?:
    | "preference"
    | "identity"
    | "knowledge"
    | "relationship"
    | "event"
    | "observation"
    | "custom";
}

export interface DeleteManyFactsResult {
  deleted: number;
  memorySpaceId: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Memory Spaces Registry (NEW)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MemorySpace extends GraphCaptureMetadata {
  _id: string;
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  name?: string;
  type: "personal" | "team" | "project" | "custom";
  participants: Array<{
    id: string;
    type: string;
    joinedAt: number;
  }>;
  metadata: Record<string, unknown>;
  status: "active" | "archived";
  createdAt: number;
  updatedAt: number;
}

export interface RegisterMemorySpaceParams {
  memorySpaceId: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  name?: string;
  type: "personal" | "team" | "project" | "custom";
  participants?: Array<{
    id: string;
    type: string;
  }>;
  metadata?: Record<string, unknown>;
}

export interface MemorySpaceStats {
  /** Serialized full-document estimate; excludes files, indexes and physical storage overhead. */
  storageMeasurement?: "convex-json-utf8-estimate";
  memorySpaceId: string;
  totalMemories: number;
  totalConversations: number;
  totalFacts: number;
  totalMessages: number;
  storage: {
    conversationsBytes: number;
    memoriesBytes: number;
    factsBytes: number;
    totalBytes: number;
  };
  avgSearchTime?: string;
  topTags: string[];
  importanceBreakdown: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    trivial: number;
  };
  participants?: Array<{
    participantId: string;
    memoriesStored: number;
    conversationsStored: number;
    factsExtracted: number;
    firstActive: number;
    lastActive: number;
    avgImportance: number;
    topTags: string[];
  }>;
  // Time window info (when timeWindow option is used)
  memoriesThisWindow?: number;
  conversationsThisWindow?: number;
}

export interface ListMemorySpacesFilter {
  type?: "personal" | "team" | "project" | "custom";
  status?: "active" | "archived";
  tenantId?: string; // Multi-tenancy filter
  participant?: string; // Filter by participant ID
  limit?: number;
  offset?: number;
  sortBy?: "createdAt" | "updatedAt" | "name";
  sortOrder?: "asc" | "desc";
}

export interface ListMemorySpacesResult {
  spaces: MemorySpace[];
  total: number;
  hasMore: boolean;
  offset: number;
}

export interface DeleteMemorySpaceOptions extends GraphSyncOption, importErasureOptions {
  cascade: boolean; // Required: Must be true to proceed
  reason: string; // Required: Why deleting (audit trail)
  confirmId?: string; // Optional: Safety check (must match memorySpaceId)
}

export interface DeleteMemorySpaceResult {
  memorySpaceId: string;
  deleted: boolean;
  totalBytesKind?: "serializedDocumentEstimate";
  erasure?: import("../users/erasure").ErasureReceipt;
  cascade: {
    conversationsDeleted: number;
    memoriesDeleted: number;
    factsDeleted: number;
    totalBytes: number;
  };
  reason: string;
  deletedAt: number;
}

export interface GetMemorySpaceStatsOptions {
  tenantId?: string;
  timeWindow?: "24h" | "7d" | "30d" | "90d" | "all";
  includeParticipants?: boolean;
}

export interface UpdateMemorySpaceOptions extends GraphSyncOption {}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Coordination: Agents Registry API (Optional Metadata)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface AgentRegistration {
  memorySpaceId?: string; // Caller-selected scope; verified by the backend
  id: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  name: string;
  description?: string;
  metadata?: Record<string, unknown>;
  config?: Record<string, unknown>;
}

export interface RegisteredAgent {
  memorySpaceId?: string; // Caller-selected scope; verified by the backend
  id: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  name: string;
  description?: string;
  metadata: Record<string, unknown>;
  config: Record<string, unknown>;
  status: "active" | "inactive" | "archived";
  registeredAt: number;
  updatedAt: number;
  lastActive?: number;
  stats?: AgentStats;
}

export interface AgentStats {
  totalMemories: number;
  totalConversations: number;
  totalFacts: number;
  memorySpacesActive: number;
  lastActive?: number;
}

/**
 * Filters for listing and searching agents.
 *
 * @remarks
 * **Pagination Limitation:** The `offset` and `limit` filters are applied at the database
 * level BEFORE the following client-side filters are applied:
 * - `metadata`
 * - `name`
 * - `capabilities`
 * - `lastActiveAfter`
 * - `lastActiveBefore`
 *
 * This means combining `offset` with any of the above filters may produce unexpected results.
 * For reliable pagination with these filters, either:
 * 1. Use `offset`/`limit` only with `status` (which is applied at the database level)
 * 2. Fetch all results without `offset` and paginate client-side
 */
export interface AgentFilters {
  memorySpaceId?: string; // Caller-selected scope; verified by the backend
  /** Filter by tenant ID (database-level filter - safe to use with offset/limit) */
  tenantId?: string;
  /** Filter by metadata key-value pairs (client-side filter - see pagination limitation) */
  metadata?: Record<string, unknown>;
  /** Filter by agent name, case-insensitive partial match (client-side filter - see pagination limitation) */
  name?: string;
  /** Filter by capabilities (client-side filter - see pagination limitation) */
  capabilities?: string[];
  /** Match mode for capabilities: "any" (default) matches agents with at least one capability, "all" requires all capabilities */
  capabilitiesMatch?: "any" | "all";
  /** Filter by agent status (database-level filter - safe to use with offset/limit) */
  status?: "active" | "inactive" | "archived";
  registeredAfter?: number;
  registeredBefore?: number;
  /** Filter agents last active after this timestamp (client-side filter - see pagination limitation) */
  lastActiveAfter?: number;
  /** Filter agents last active before this timestamp (client-side filter - see pagination limitation) */
  lastActiveBefore?: number;
  /** Maximum number of results to return (applied at database level before client-side filters) */
  limit?: number;
  /**
   * Number of results to skip (applied at database level before client-side filters).
   * WARNING: Using offset with metadata, name, capabilities, or timestamp filters may
   * produce unexpected results. See AgentFilters documentation for details.
   */
  offset?: number;
  sortBy?: "name" | "registeredAt" | "lastActive";
  sortOrder?: "asc" | "desc";
}

export interface ExportAgentsOptions {
  filters?: AgentFilters;
  format: "json" | "csv";
  includeMetadata?: boolean;
  includeStats?: boolean;
}

export interface ExportAgentsResult {
  format: "json" | "csv";
  data: string;
  count: number;
  exportedAt: number;
}

export interface UnregisterAgentOptions {
  /** Enable cascade deletion by participantId across all memory spaces (default: false) */
  cascade?: boolean;
  /** Run verification after deletion (default: true) */
  verify?: boolean;
  /** Preview what would be deleted without actually deleting (default: false) */
  dryRun?: boolean;
}

export interface UnregisterAgentResult {
  agentId: string;
  unregisteredAt: number;

  // Per-layer counts
  conversationsDeleted: number;
  conversationMessagesDeleted: number;
  memoriesDeleted: number;
  factsDeleted: number;
  graphNodesDeleted?: number;

  // Verification
  verification: {
    complete: boolean;
    issues: string[];
  };

  // Summary
  totalDeleted: number;
  deletedLayers: string[];
  memorySpacesAffected: string[];
}

export interface AgentDeletionPlan {
  conversations: Conversation[];
  memories: MemoryEntry[];
  facts: FactRecord[];
  graph: Array<{ nodeId: string; labels: string[] }>;
  agentRegistration: RegisteredAgent | null;
  memorySpaces: string[]; // Which spaces were affected
}

export interface AgentDeletionBackup {
  conversations: Conversation[];
  memories: MemoryEntry[];
  facts: FactRecord[];
  agentRegistration: RegisteredAgent | null;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// A2A Communication API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Parameters for sending an A2A message
 */
export interface A2ASendParams {
  /** Sender agent ID */
  from: string;
  /** Receiver agent ID */
  to: string;
  /** Message content */
  message: string;
  /** Optional user ID (enables GDPR cascade) */
  userId?: string;
  /** Optional context/workflow ID */
  contextId?: string;
  /** Importance level 0-100 (default: 60) */
  importance?: number;
  /** Store in ACID conversation (default: true) */
  trackConversation?: boolean;
  /** Auto-generate embeddings (Cloud Mode only) */
  autoEmbed?: boolean;
  /** Optional metadata */
  metadata?: {
    tags?: string[];
    priority?: "low" | "normal" | "high" | "urgent";
    [key: string]: unknown;
  };
}

/**
 * Result from A2A send operation
 */
export interface A2AMessage {
  /** Unique message ID */
  messageId: string;
  /** Timestamp when sent */
  sentAt: number;
  /** ACID conversation ID (if trackConversation=true) */
  conversationId?: string;
  /** Message ID in ACID conversation */
  acidMessageId?: string;
  /** Memory ID in sender's storage */
  senderMemoryId: string;
  /** Memory ID in receiver's storage */
  receiverMemoryId: string;
}

/**
 * Parameters for A2A request (synchronous request-response)
 */
export interface A2ARequestParams {
  /** Sender agent ID */
  from: string;
  /** Receiver agent ID */
  to: string;
  /** Request message */
  message: string;
  /** Timeout in milliseconds (default: 30000) */
  timeout?: number;
  /** Number of retry attempts (default: 1) */
  retries?: number;
  /** Optional user ID (enables GDPR cascade) */
  userId?: string;
  /** Optional context/workflow ID */
  contextId?: string;
  /** Importance level 0-100 */
  importance?: number;
}

/**
 * Response from A2A request
 */
export interface A2AResponse {
  /** Response message content */
  response: string;
  /** Original request message ID */
  messageId: string;
  /** Response message ID */
  responseMessageId: string;
  /** Timestamp when responded */
  respondedAt: number;
  /** Response time in milliseconds */
  responseTime: number;
}

/**
 * Parameters for A2A broadcast (one-to-many)
 */
export interface A2ABroadcastParams {
  /** Sender agent ID */
  from: string;
  /** Array of recipient agent IDs */
  to: string[];
  /** Message content */
  message: string;
  /** Optional user ID (enables GDPR cascade) */
  userId?: string;
  /** Optional context/workflow ID */
  contextId?: string;
  /** Importance level 0-100 (default: 60) */
  importance?: number;
  /** Store in ACID conversation (default: true) */
  trackConversation?: boolean;
  /** Optional metadata */
  metadata?: {
    tags?: string[];
    [key: string]: unknown;
  };
}

/**
 * Result from A2A broadcast
 */
export interface A2ABroadcastResult {
  /** Broadcast message ID */
  messageId: string;
  /** Timestamp when sent */
  sentAt: number;
  /** Array of recipient agent IDs */
  recipients: string[];
  /** Memory IDs in sender's storage (one per recipient) */
  senderMemoryIds: string[];
  /** Memory IDs in receivers' storage (one per recipient) */
  receiverMemoryIds: string[];
  /** Total memories created (sender + receiver for each) */
  memoriesCreated: number;
  /** Conversation IDs (if trackConversation=true) */
  conversationIds?: string[];
}

/**
 * Filters for getConversation
 */
export interface A2AConversationFilters {
  /** Filter by start date */
  since?: Date;
  /** Filter by end date */
  until?: Date;
  /** Minimum importance filter (0-100) */
  minImportance?: number;
  /** Filter by tags */
  tags?: string[];
  /** Filter A2A about specific user */
  userId?: string;
  /** Maximum messages to return (default: 100) */
  limit?: number;
  /** Pagination offset */
  offset?: number;
  /** Output format */
  format?: "chronological";
}

/**
 * A2A conversation result
 */
export interface A2AConversation {
  /** The two participants */
  participants: [string, string];
  /** ACID conversation ID (if exists) */
  conversationId?: string;
  /** Total message count (before pagination) */
  messageCount: number;
  /** Conversation messages */
  messages: A2AConversationMessage[];
  /** Time period covered */
  period: {
    start: number;
    end: number;
  };
  /** Tags found in messages */
  tags?: string[];
  /** True if ACID conversation exists for full history */
  canRetrieveFullHistory: boolean;
}

/**
 * Individual message in A2A conversation
 */
export interface A2AConversationMessage {
  /** Sender agent ID */
  from: string;
  /** Receiver agent ID */
  to: string;
  /** Message content */
  message: string;
  /** Importance level */
  importance: number;
  /** Timestamp */
  timestamp: number;
  /** Message ID */
  messageId: string;
  /** Vector memory ID */
  memoryId: string;
  /** ACID message ID (if tracked) */
  acidMessageId?: string;
  /** Tags */
  tags?: string[];
}

/**
 * A2A timeout error
 */
export class A2ATimeoutError extends Error {
  public readonly name = "A2ATimeoutError";

  constructor(
    message: string,
    public readonly messageId: string,
    public readonly timeout: number,
  ) {
    super(message);
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Coordination: User Operations API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface UserProfile {
  id: string;
  tenantId?: string; // Multi-tenancy: SaaS platform isolation
  data: Record<string, unknown>;
  version: number;
  createdAt: number;
  updatedAt: number;
}

export interface UserVersion {
  version: number;
  data: Record<string, unknown>;
  timestamp: number;
}

type importErasureOptions = import("../users/erasure").ErasureOptions;
export type ErasureReceipt = import("../users/erasure").ErasureReceipt;
export type ErasureTransport = import("../users/erasure").ErasureTransport;
export type ErasureGraphParticipant = import("../users/erasure").ErasureGraphParticipant;

export interface DeleteUserOptions extends importErasureOptions {
  /** Enable cascade deletion across all layers (default: false) */
  cascade?: boolean;
  /** Run verification after deletion (default: true) */
  verify?: boolean;
  /** Preview what would be deleted without actually deleting (default: false) */
  dryRun?: boolean;
}

export interface UserDeleteResult {
  erasure?: ErasureReceipt;
  userId: string;
  deletedAt: number;

  // Per-layer counts
  conversationsDeleted: number;
  conversationMessagesDeleted: number;
  immutableRecordsDeleted: number;
  mutableKeysDeleted: number;
  vectorMemoriesDeleted: number;
  factsDeleted: number;
  graphNodesDeleted?: number; // Optional if graph not configured

  // Verification
  verification: {
    complete: boolean;
    /** Present for the noncascade profile-only branch. */
    scope?: "user-profile";
    issues: string[];
  };

  // Summary
  totalDeleted: number;
  deletedLayers: string[];
}

export interface DeletionPlan {
  conversations: Conversation[];
  immutable: ImmutableRecord[];
  mutable: MutableRecord[];
  vector: MemoryEntry[];
  facts: FactRecord[];
  graph: Array<{ nodeId: string; labels: string[] }>;
  userProfile: UserProfile | null;
}

export interface DeletionBackup {
  conversations: Conversation[];
  immutable: ImmutableRecord[];
  mutable: MutableRecord[];
  vector: MemoryEntry[];
  facts: FactRecord[];
  userProfile: UserProfile | null;
}

export interface VerificationResult {
  complete: boolean;
  issues: string[];
}

export interface ListUsersFilter {
  /** Filter by tenant ID for multi-tenant isolation */
  tenantId?: string;
  /** Maximum results to return (default: 50, max: 1000) */
  limit?: number;
  /** Skip first N results for pagination (default: 0) */
  offset?: number;
  /** Filter by createdAt > timestamp */
  createdAfter?: number;
  /** Filter by createdAt < timestamp */
  createdBefore?: number;
  /** Filter by updatedAt > timestamp */
  updatedAfter?: number;
  /** Filter by updatedAt < timestamp */
  updatedBefore?: number;
  /** Sort by field (default: "createdAt") */
  sortBy?: "createdAt" | "updatedAt";
  /** Sort order (default: "desc") */
  sortOrder?: "asc" | "desc";
  /** Filter by displayName (client-side, contains match) */
  displayName?: string;
  /** Filter by email (client-side, contains match) */
  email?: string;
}

export interface UserFilters extends ListUsersFilter {}

export interface ListUsersResult {
  /** Array of user profiles */
  users: UserProfile[];
  /** Total count before pagination */
  total: number;
  /** Limit used for this query */
  limit: number;
  /** Offset used for this query */
  offset: number;
  /** Whether there are more results beyond this page */
  hasMore: boolean;
}

export interface ExportUsersOptions {
  filters?: UserFilters;
  format: "json" | "csv";
  /** Include previousVersions array in export */
  includeVersionHistory?: boolean;
  /** Query and include user's conversations */
  includeConversations?: boolean;
  /** Query and include user's memories across all memory spaces */
  includeMemories?: boolean;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sessions API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Re-export Session types from sessions module
export type {
  Session,
  SessionStatus,
  SessionMetadata,
  CreateSessionParams,
  SessionFilters,
  ExpireSessionsOptions,
  EndSessionsResult,
} from "../sessions/types";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Auth Context API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Re-export Auth types from auth module
export type { AuthContext, AuthContextParams, AuthMethod } from "../auth/types";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Governance Policies API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type ComplianceMode = "GDPR" | "HIPAA" | "SOC2" | "FINRA" | "Custom";
export type ComplianceTemplate = "GDPR" | "HIPAA" | "SOC2" | "FINRA";

/**
 * Session lifecycle policy configuration.
 *
 * Controls session timeout, auto-extension, and cleanup behavior.
 * Configurable per-tenant or per-organization via GovernancePolicy.
 */
export interface SessionLifecyclePolicy {
  /**
   * Idle timeout before session becomes idle/expires.
   * Format: duration string ('30m', '1h', '24h')
   * @default '30m'
   */
  idleTimeout: string;

  /**
   * Maximum session duration regardless of activity.
   * Format: duration string ('12h', '24h', '7d')
   * @default '24h'
   */
  maxDuration: string;

  /**
   * Automatically extend session on activity.
   * @default true
   */
  autoExtend: boolean;

  /**
   * Warn user before session expires.
   * Format: duration string ('5m', '15m')
   */
  warnBeforeExpiry?: string;
}

/**
 * Session cleanup policy configuration.
 */
export interface SessionCleanupPolicy {
  /**
   * Automatically expire idle sessions.
   * @default true
   */
  autoExpireIdle: boolean;

  /**
   * Delete ended sessions after this duration.
   * Format: duration string ('7d', '30d', '90d')
   */
  deleteEndedAfter?: string;

  /**
   * Archive sessions before deletion.
   * Format: duration string
   */
  archiveAfter?: string;
}

/**
 * Session limits policy configuration.
 */
export interface SessionLimitsPolicy {
  /**
   * Maximum concurrent active sessions per user.
   */
  maxActiveSessions?: number;

  /**
   * Maximum sessions per device type.
   */
  maxSessionsPerDevice?: number;
}

/**
 * Complete session policy configuration for GovernancePolicy.
 */
export interface SessionPolicy {
  lifecycle: SessionLifecyclePolicy;
  cleanup: SessionCleanupPolicy;
  limits?: SessionLimitsPolicy;
}

export interface GovernancePolicy {
  organizationId?: string;
  memorySpaceId?: string;

  // Layer 1a: Conversations
  conversations: {
    retention: {
      deleteAfter: string; // '7y', '30d', etc.
      archiveAfter?: string;
      purgeOnUserRequest: boolean;
    };
    purging: {
      autoDelete: boolean;
      deleteInactiveAfter?: string;
    };
  };

  // Layer 1b: Immutable
  immutable: {
    retention: {
      defaultVersions: number;
      byType: Record<
        string,
        {
          versionsToKeep: number;
          deleteAfter?: string;
        }
      >;
    };
    purging: {
      autoCleanupVersions: boolean;
      purgeUnusedAfter?: string;
    };
  };

  // Layer 1c: Mutable
  mutable: {
    retention: {
      defaultTTL?: string;
      purgeInactiveAfter?: string;
    };
    purging: {
      autoDelete: boolean;
      deleteUnaccessedAfter?: string;
    };
  };

  // Layer 2: Vector
  vector: {
    retention: {
      defaultVersions: number;
      byImportance: Array<{
        range: [number, number];
        versions: number;
      }>;
      bySourceType?: Record<string, number>;
    };
    purging: {
      autoCleanupVersions: boolean;
      deleteOrphaned: boolean;
    };
  };

  // Sessions (NEW): Session lifecycle policies
  sessions?: SessionPolicy;

  // Cross-layer compliance
  compliance: {
    mode: ComplianceMode;
    dataRetentionYears: number;
    requireJustification: number[];
    auditLogging: boolean;
  };
}

export interface PolicyScope {
  organizationId?: string;
  memorySpaceId?: string;
}

export interface PolicyResult {
  policyId: string;
  appliedAt: number;
  scope: PolicyScope;
  success: boolean;
}

export interface EnforcementOptions {
  layers?: ("conversations" | "immutable" | "mutable" | "vector")[];
  rules?: ("retention" | "purging")[];
  scope?: PolicyScope;
}

export interface EnforcementResult {
  enforcedAt: number;
  versionsDeleted: number;
  recordsPurged: number;
  storageFreed: number; // MB
  affectedLayers: string[];
}

export interface SimulationOptions extends Partial<GovernancePolicy> {}

export interface SimulationResult {
  versionsAffected: number;
  recordsAffected: number;
  storageFreed: number; // MB
  costSavings: number; // USD per month
  breakdown: {
    conversations?: { affected: number; storageMB: number };
    immutable?: { affected: number; storageMB: number };
    mutable?: { affected: number; storageMB: number };
    vector?: { affected: number; storageMB: number };
  };
}

export interface ComplianceReportOptions {
  organizationId?: string;
  memorySpaceId?: string;
  period: {
    start: Date;
    end: Date;
  };
}

export interface ComplianceReport {
  organizationId?: string;
  memorySpaceId?: string;
  period: { start: number; end: number };
  generatedAt: number;

  conversations: {
    total: number;
    deleted: number;
    archived: number;
    complianceStatus: "COMPLIANT" | "NON_COMPLIANT" | "WARNING";
  };

  immutable: {
    entities: number;
    totalVersions: number;
    versionsDeleted: number;
    complianceStatus: "COMPLIANT" | "NON_COMPLIANT" | "WARNING";
  };

  vector: {
    memories: number;
    versionsDeleted: number;
    orphanedCleaned: number;
    complianceStatus: "COMPLIANT" | "NON_COMPLIANT" | "WARNING";
  };

  dataRetention: {
    oldestRecord: number;
    withinPolicy: boolean;
  };

  userRequests: {
    deletionRequests: number;
    fulfilled: number;
    avgFulfillmentTime: string;
  };
}

export interface EnforcementStatsOptions {
  period: string; // "7d", "30d", "90d", "1y"
  organizationId?: string;
  memorySpaceId?: string;
}

export interface EnforcementStats {
  period: { start: number; end: number };

  conversations: {
    purged: number;
    archived: number;
  };

  immutable: {
    versionsDeleted: number;
    entitiesPurged: number;
  };

  vector: {
    versionsDeleted: number;
    memoriesPurged: number;
  };

  mutable: {
    keysDeleted: number;
  };

  storageFreed: number; // MB
  costSavings: number; // USD
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Graph Integration Options (automatic sync via CORTEX_GRAPH_SYNC env var)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Per-operation graph intent; configured adapters default to their selected inline/background policy. */
export interface GraphSyncOption {
  /** Explicit false disables native capture and delivery; true requires an adapter. */
  syncToGraph?: boolean;
}

// ────────────────────────────────────────────────────────────────────────────
// Layer 1a: Conversations API Options
// ────────────────────────────────────────────────────────────────────────────

export interface CreateConversationOptions extends GraphSyncOption {}

export interface AddMessageOptions extends GraphSyncOption {}

export interface UpdateConversationOptions extends GraphSyncOption {}

export interface DeleteConversationOptions extends GraphSyncOption {}

// ────────────────────────────────────────────────────────────────────────────
// Layer 1b: Immutable API Options
// ────────────────────────────────────────────────────────────────────────────

export interface StoreImmutableOptions extends GraphSyncOption {}

export interface UpdateImmutableOptions extends GraphSyncOption {}

export interface DeleteImmutableOptions extends GraphSyncOption {}

// ────────────────────────────────────────────────────────────────────────────
// Layer 1c: Mutable API Options
// ────────────────────────────────────────────────────────────────────────────

export interface SetMutableOptions extends GraphSyncOption {}

export interface UpdateMutableOptions extends GraphSyncOption {}

export interface DeleteMutableOptions extends GraphSyncOption {}

// ────────────────────────────────────────────────────────────────────────────
// Layer 2: Vector API Options
// ────────────────────────────────────────────────────────────────────────────

export interface StoreMemoryOptions extends GraphSyncOption {}

export interface UpdateMemoryOptions extends GraphSyncOption {}

export interface DeleteMemoryOptions extends GraphSyncOption {}

// ────────────────────────────────────────────────────────────────────────────
// Layer 3: Facts API Options
// ────────────────────────────────────────────────────────────────────────────

export interface StoreFactOptions extends GraphSyncOption {}

export interface UpdateFactOptions extends GraphSyncOption {
  tenantId?: string;
  operationId?: string;
  expectedSourceFactId?: string;
  /** Full persisted-document official Convex JSON fingerprint frozen before effects. */
  expectedSourceFingerprint?: string;
}

export interface DomainReadOptions extends GraphSyncOption {
  tenantId?: string;
  signal?: AbortSignal;
  /** Relative finite page/mutation wait bound in milliseconds. */
  deadlineMs?: number;
}
export interface ArchiveFactIntent {
  memorySpaceId: string;
  tenantId?: string;
  physicalId: string;
  factId: string;
  expectedSourceFingerprint: string;
  operationId: string;
  requestDigest: string;
  validUntil: number;
  tags: string[];
}
export interface MemoryArchiveIntent {
  memorySpaceId: string;
  memoryId: string;
  tenantId?: string;
  memoryPhysicalId: string;
  memoryFingerprint: string;
  facts: ArchiveFactIntent[];
}
export interface DomainItemOutcome {
  physicalId: string;
  disposition: "knownCommitted" | "knownRolledBack" | "outcomeUnknown" | "alreadyAbsent" | "unstarted";
  graphIdentity?: DomainGraphIdentity;
  /** Original immutable job receipts after a known primary commit; retry delivery only. */
  graphJobs?: import("../graph/types").GraphJobReceipt[];
}
export interface DomainGraphIdentity {
  table: "memories" | "facts" | "conversations";
  kind: "Memory" | "Fact" | "Conversation";
  sourceDocumentId: string;
  tenantScope: {kind: "tenantless"} | {kind: "tenant"; tenantId: string};
  memorySpaceId: string;
  logicalId: string;
  targetId: string;
  generation: string;
  referenceRevision: number;
  ownershipRevision: number;
  bindings: Array<{role: string; slot: string; kind: string; targetId?: string; capturedOwnershipRevision?: number; capturedTenantId?: string; capturedMemorySpaceId?: string}>;
}
export interface DomainPartial {
  outcomes: DomainItemOutcome[];
  confirmedCount: number;
  possibleCount: number;
  confirmedPhysicalIds: string[];
  unknownPhysicalIds: string[];
  remainingPhysicalIds: string[];
  unstartedPhysicalIds: string[];
  originalIntents?: unknown[];
}
export class DomainOperationPartialError extends Error {
  constructor(readonly operation: string, readonly partial: DomainPartial, readonly originalCause: unknown) {
    super(`${operation} stopped: ${partial.confirmedCount} confirmed, ${partial.unknownPhysicalIds.length} unknown`);
    this.name = "DomainOperationPartialError";
  }
}

export interface DeleteFactOptions extends GraphSyncOption {
  tenantId?: string;
  operationId?: string;
}

// ────────────────────────────────────────────────────────────────────────────
// Layer 4: Contexts API Types & Options
// ────────────────────────────────────────────────────────────────────────────

export interface ContextVersion {
  version: number;
  status: string;
  data?: Record<string, unknown>;
  timestamp: number;
  updatedBy?: string;
}

export interface CreateContextOptions extends GraphSyncOption {}

export interface UpdateContextOptions extends GraphSyncOption {}

export interface DeleteContextOptions extends GraphSyncOption {}

// ────────────────────────────────────────────────────────────────────────────
// Layer 4: Memory Spaces API Types & Options
// ────────────────────────────────────────────────────────────────────────────

export interface ParticipantUpdates {
  add?: Array<{ id: string; type: string; joinedAt: number }>;
  remove?: string[];
}

export interface RegisterMemorySpaceOptions extends GraphSyncOption {}

export interface UnregisterMemorySpaceOptions extends GraphSyncOption {}

// ────────────────────────────────────────────────────────────────────────────
// Convenience: Memory API Options
// ────────────────────────────────────────────────────────────────────────────

/**
 * Options for memory.remember() convenience method
 * Graph sync is automatic when CORTEX_GRAPH_SYNC=true and graphAdapter is configured
 */
export interface RememberOptions extends GraphSyncOption {
  /** Extract facts from conversation (default: false) */
  extractFacts?: boolean;

  /** Custom extraction function */
  extractContent?: (
    userMessage: string,
    agentResponse: string,
  ) => Promise<string | null>;

  /** Custom embedding function */
  generateEmbedding?: (content: string) => Promise<number[] | null>;

  /** Cloud Mode options */
  autoEmbed?: boolean;
  autoSummarize?: boolean;

  /**
   * Belief Revision configuration (v0.24.0+)
   *
   * When enabled, extracted facts are checked against existing facts
   * to determine if they should CREATE, UPDATE, SUPERSEDE, or be skipped.
   *
   * Set to `false` to disable belief revision entirely for this call.
   */
  beliefRevision?:
    | {
        /** Enable belief revision (default: true if Cortex configured) */
        enabled?: boolean;
        /** Enable slot-based matching for fast conflict detection (default: true) */
        slotMatching?: boolean;
        /** Enable LLM-based conflict resolution for nuanced decisions (default: true) */
        llmResolution?: boolean;
      }
    | false;
}

/**
 * Extended forget options
 * Graph sync is automatic when CORTEX_GRAPH_SYNC=true and graphAdapter is configured
 */
export interface ExtendedForgetOptions extends ForgetOptions, GraphSyncOption {}

/**
 * Options for memory recall with graph enrichment (legacy - use RecallParams instead)
 */
export interface RecallOptions extends GraphSyncOption {
  /** Use graph for enrichment (default: true if graph configured) */
  enrichWithGraph?: boolean;

  /** Maximum depth for graph traversal enrichment */
  maxEnrichmentDepth?: number;

  /** Include full conversation history */
  includeConversation?: boolean;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Recall() Orchestration API - Unified Context Retrieval
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Configurable limits for recall() operations.
 *
 * Controls how many results to fetch from each source and how deep
 * to traverse the knowledge graph. All fields are optional and default
 * to environment variables or sensible hardcoded defaults.
 *
 * Configuration hierarchy (highest priority first):
 * 1. Per-call override (this interface)
 * 2. Environment variables (CORTEX_RECALL_*)
 * 3. SDK defaults
 *
 * @example
 * ```typescript
 * // Override specific limits
 * const result = await cortex.memory.recall({
 *   memorySpaceId: 'space-1',
 *   query: 'user preferences',
 *   limits: {
 *     memories: 50,      // More memories
 *     facts: 5,          // Fewer facts
 *     graphHops: 1,      // Shallow graph traversal
 *   }
 * });
 *
 * // Disable graph entirely for fast lookups
 * const result = await cortex.memory.recall({
 *   memorySpaceId: 'space-1',
 *   query: 'quick lookup',
 *   limits: { graphHops: 0 }
 * });
 * ```
 */
export interface RecallLimits {
  /**
   * Maximum memories to fetch from vector search.
   * Env: CORTEX_RECALL_LIMIT_MEMORIES
   * Default: 20
   */
  memories?: number;

  /**
   * Maximum facts to fetch from semantic/text search.
   * Env: CORTEX_RECALL_LIMIT_FACTS
   * Default: 15
   */
  facts?: number;

  /**
   * Graph traversal depth.
   * - 0: Disabled (no graph expansion)
   * - 1: Immediate relationships only
   * - 2: Two-hop traversal (default)
   * Env: CORTEX_RECALL_GRAPH_HOPS
   * Default: 2
   */
  graphHops?: number;

  /**
   * Maximum entities to expand per graph hop.
   * Controls the branching factor of graph traversal.
   * Env: CORTEX_RECALL_GRAPH_ENTITIES_PER_HOP
   * Default: 5
   */
  graphEntitiesPerHop?: number;

  /**
   * Maximum memories/facts to fetch per discovered entity.
   * Env: CORTEX_RECALL_GRAPH_RESULTS_PER_ENTITY
   * Default: 3
   */
  graphResultsPerEntity?: number;

  /**
   * Final aggregate limit on total results returned.
   * Applied after merge, dedupe, and ranking.
   * Env: CORTEX_RECALL_LIMIT_TOTAL
   * Default: 30
   */
  total?: number;
}

/**
 * Parameters for the recall() orchestration API.
 *
 * Batteries included by default - just provide memorySpaceId and query
 * to get full orchestrated retrieval across all layers.
 *
 * @example
 * ```typescript
 * // Minimal usage - full orchestration
 * const result = await cortex.memory.recall({
 *   memorySpaceId: 'user-123-space',
 *   query: 'user preferences',
 * });
 *
 * // Inject context into LLM
 * const response = await llm.chat({
 *   messages: [
 *     { role: 'system', content: `You are helpful.\n\n${result.context}` },
 *     { role: 'user', content: userMessage },
 *   ],
 * });
 * ```
 */
export interface RecallParams {
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // REQUIRED - Just these two for basic usage
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  /** Memory space to search in */
  memorySpaceId: string;

  /** Natural language query */
  query: string;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // OPTIONAL - All have sensible defaults for AI chatbot use cases
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  /** Opt into the host-configured recall reranker. Defaults to off. */
  rerank?: RecallRerankOption;

  /** Pre-computed embedding for semantic search (recommended for best results) */
  embedding?: number[];

  /** Filter by user ID (common in H2A chatbots) */
  userId?: string;

  /** Filter by tenant ID for multi-tenancy (SaaS platform isolation) */
  tenantId?: string;

  /**
   * Source selection - ALL ENABLED BY DEFAULT.
   * Only specify to DISABLE sources.
   */
  sources?: {
    /** Search vector memories (Layer 2). Default: true */
    vector?: boolean;
    /** Search facts directly (Layer 3). Default: true */
    facts?: boolean;
    /** Query graph for relationships. Default: true if graph configured */
    graph?: boolean;
  };

  /**
   * Graph expansion configuration - ENABLED BY DEFAULT if graph configured.
   * Graph is the key to relational context discovery.
   */
  graphExpansion?: {
    /** Enable graph expansion. Default: true if graph configured */
    enabled?: boolean;
    /** Maximum traversal depth. Default: 2 */
    maxDepth?: number;
    /** Relationship types to follow. Default: all types */
    relationshipTypes?: string[];
    /** Expand from discovered facts. Default: true */
    expandFromFacts?: boolean;
    /** Expand from discovered memories. Default: true */
    expandFromMemories?: boolean;
  };

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // FILTERING (optional refinement)
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  /** Minimum importance score (0-100) */
  minImportance?: number;

  /** Minimum confidence for facts (0-100) */
  minConfidence?: number;

  /** Filter by tags */
  tags?: string[];

  /** Only include items created after this date */
  createdAfter?: Date;

  /** Only include items created before this date */
  createdBefore?: Date;

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // RESULT OPTIONS - OPTIMIZED FOR LLM INJECTION BY DEFAULT
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  /**
   * Structured limits for per-source control.
   * See RecallLimits interface for detailed options.
   * Defaults come from environment variables or SDK defaults.
   */
  limits?: RecallLimits;

  /**
   * Maximum number of results (backward compatibility).
   * Alias for limits.total - if both provided, limits.total takes precedence.
   * @deprecated Use limits.total instead for clarity
   * Default: 30
   */
  limit?: number;

  /** Enrich with ACID conversation data. Default: true */
  includeConversation?: boolean;

  /** Generate LLM-ready context string. Default: true */
  formatForLLM?: boolean;

  /**
   * Observer for real-time recall orchestration monitoring.
   *
   * Provides callbacks for tracking layer-by-layer progress during
   * the recall() context retrieval flow. Integration-agnostic.
   *
   * @example
   * ```typescript
   * const result = await cortex.memory.recall({
   *   memorySpaceId: 'space-1',
   *   query: 'user preferences',
   *   observer: {
   *     onRecallStart: (id) => console.log(`Started: ${id}`),
   *     onLayerUpdate: (event) => console.log(`${event.layer}: ${event.status}`),
   *     onRecallComplete: (summary) => console.log(`Done in ${summary.totalLatencyMs}ms`),
   *   },
   * });
   * ```
   */
  observer?: OrchestrationObserver;
}

/**
 * Individual item in recall results - either a memory or a fact.
 */
export interface RecallItem {
  /** Server-verified logical evidence depth and canonical path keys. */
  retrieval?: { depth: number; path: string[] };
  /** Item type */
  type: "memory" | "fact";

  /** Unique identifier */
  id: string;

  /** Content string for display/LLM injection */
  content: string;

  /** Combined ranking score (0-1) */
  score: number;

  /** Source of this item */
  source: "vector" | "facts" | "graph-expanded";

  /** Multi-tenancy: Tenant this item belongs to */
  tenantId?: string;

  /** User who owns this item */
  userId?: string;

  /** Original memory data (if type === 'memory') */
  memory?: MemoryEntry;

  /** Original fact data (if type === 'fact') */
  fact?: FactRecord;

  /** Graph context for this item */
  graphContext?: {
    /** Entities connected to this item */
    connectedEntities: string[];
    /** Relationship path that led to discovery */
    relationshipPath?: string;
  };

  /** Enriched conversation data (if includeConversation: true) */
  conversation?: Conversation;

  /** Source messages from conversation */
  sourceMessages?: Message[];
}

/**
 * Source breakdown in recall results.
 */
export interface RecallSourceBreakdown {
  /** Vector search results */
  vector: {
    count: number;
    items: MemoryEntry[];
  };
  /** Facts search results */
  facts: {
    count: number;
    items: FactRecord[];
  };
  /** Graph expansion results */
  graph: {
    count: number;
    expandedEntities: string[];
  };
}

/**
 * Result from the recall() orchestration API.
 *
 * Provides unified, deduplicated, ranked results from all sources
 * with LLM-ready context formatting.
 */
export interface RecallResult {
  /** Final selection diagnostics for an opted-in reranker. */
  rerank?: RecallRerankTrace;
  /** Server-owned discovery/fitting outcome; hosted latency targets are separate. */
  memoryEffort?: import("../domain/memory-effort.js").MemoryEffortTrace;
  /** Unified results (merged, deduped, ranked) */
  items: RecallItem[];

  /** Breakdown by source */
  sources: RecallSourceBreakdown;

  /**
   * Formatted context for LLM injection.
   * Present when formatForLLM: true (default).
   *
   * @example
   * ```typescript
   * const response = await llm.chat({
   *   messages: [
   *     { role: 'system', content: `Context:\n${result.context}` },
   *     { role: 'user', content: userMessage },
   *   ],
   * });
   * ```
   */
  context?: string;

  /** Total number of results before limit */
  totalResults: number;

  /** Query execution time in milliseconds */
  queryTimeMs: number;

  /** Whether graph expansion was applied */
  graphExpansionApplied: boolean;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Streaming Types (Enhanced RememberStream API)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type {
  // Events & Hooks
  ChunkEvent,
  ProgressEvent,
  StreamCompleteEvent,
  StreamHooks,

  // Metrics
  StreamMetrics,

  // Progressive Storage
  PartialUpdate,
  ProgressiveFact,
  GraphSyncEvent,

  // Error Handling & Recovery
  FailureStrategy,
  ErrorContext,
  StreamError,
  RecoveryOptions,
  RecoveryResult,

  // Resume Capability
  ResumeContext,
  PartialMemoryResult,

  // Chunking
  ChunkStrategy,
  ChunkingConfig,
  ChunkMetadata,
  ContentChunk,

  // Adaptive Processing
  StreamType,
  ProcessingStrategy,

  // Memory Efficiency
  MemoryEfficiencyOptions,
  EmbeddingMergeStrategy,

  // Options & Parameters
  StreamingOptions,
  StreamContext,
  EnhancedRememberStreamParams,
  ProcessedChunk,

  // Enhanced Results
  PerformanceInsights,
  ProgressiveProcessing,
  EnhancedRememberStreamResult,
} from "./streaming";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Fact Deduplication Types
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type {
  DeduplicationStrategy,
  DeduplicationConfig,
  FactCandidate,
  DuplicateResult,
  StoreWithDedupResult,
} from "../domain/deduplication";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Orchestration Observer Types (Integration-Agnostic Monitoring)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Memory orchestration layer identifiers
 *
 * These represent the layers that are orchestrated during remember() calls:
 * - memorySpace: Auto-registers memory space if it doesn't exist
 * - user: Auto-creates user profile if userId is provided
 * - agent: Auto-registers agent if agentId is provided
 * - conversation: Stores messages in ACID conversation layer
 * - vector: Creates searchable vector memories
 * - facts: Auto-extracts facts if LLM is configured
 * - graph: Syncs entities to graph database if configured
 */
export type MemoryLayer =
  | "memorySpace"
  | "user"
  | "agent"
  | "conversation"
  | "vector"
  | "facts"
  | "graph"
  | "context";

/**
 * Layer status during orchestration
 */
export type LayerStatus =
  | "pending"
  | "in_progress"
  | "complete"
  | "error"
  | "skipped";

/**
 * Revision action taken by the belief revision system
 *
 * Matches ConflictAction from the belief revision pipeline:
 * - ADD: New fact created (no conflicts)
 * - UPDATE: Existing fact updated in place
 * - SUPERSEDE: Old fact replaced by new one
 * - NONE: Duplicate skipped
 */
export type RevisionAction = "ADD" | "UPDATE" | "SUPERSEDE" | "NONE";

/**
 * Event emitted when a layer's status changes during orchestration
 *
 * @example
 * ```typescript
 * const observer: OrchestrationObserver = {
 *   onLayerUpdate: (event) => {
 *     console.log(`Layer ${event.layer}: ${event.status}`);
 *     if (event.latencyMs) {
 *       console.log(`  Took ${event.latencyMs}ms`);
 *     }
 *   },
 * };
 * ```
 */
export interface LayerEvent {
  /** Which layer this event is for */
  layer: MemoryLayer;

  /** Current status of the layer */
  status: LayerStatus;

  /** Timestamp when this status was set */
  timestamp: number;

  /** Time elapsed since orchestration started (ms) */
  latencyMs?: number;

  /**
   * Phase of the orchestration this event belongs to.
   * - "recall": Context retrieval phase (before LLM response)
   * - "remember": Memory storage phase (after LLM response)
   */
  phase: "recall" | "remember";

  /** Data stored in this layer (if complete) */
  data?: {
    /** ID of the stored record */
    id?: string;
    /** Summary or preview of the data */
    preview?: string;
    /** Additional metadata */
    metadata?: Record<string, unknown>;
  };

  /** Error details (if error status) */
  error?: {
    message: string;
    code?: string;
  };

  /**
   * Revision action taken (for facts layer with belief revision enabled)
   */
  revisionAction?: RevisionAction;

  /**
   * Facts that were superseded by this action
   * Only present when revisionAction is "SUPERSEDE"
   */
  supersededFacts?: string[];
}

/**
 * Summary of the recall phase (context retrieval)
 *
 * Returned when recall orchestration completes. Contains context
 * retrieved from various memory layers for LLM injection.
 */
export interface RecallSummary {
  /** Unique ID for this orchestration run */
  orchestrationId: string;

  /** Phase identifier */
  phase: "recall";

  /** Total time for recall orchestration (ms) */
  totalLatencyMs: number;

  /** Status of each layer queried during recall */
  layers: Partial<Record<MemoryLayer, LayerEvent>>;

  /** Retrieved context ready for LLM injection */
  context: {
    /** Formatted context string for LLM prompt */
    formatted?: string;
    /** Number of memories retrieved */
    memoriesCount: number;
    /** Number of facts retrieved */
    factsCount: number;
    /** Number of graph entities retrieved */
    graphEntitiesCount: number;
  };
}

/**
 * Summary of the full orchestration flow
 *
 * Returned when remember orchestration completes (all layers processed).
 */
export interface OrchestrationSummary {
  /** Unique ID for this orchestration run */
  orchestrationId: string;

  /** Phase identifier */
  phase: "remember";

  /** Total time for all layers (ms) */
  totalLatencyMs: number;

  /** Status of each layer */
  layers: Record<MemoryLayer, LayerEvent>;

  /** IDs of records created */
  createdIds: {
    conversationId?: string;
    memoryIds?: string[];
    factIds?: string[];
  };
}

/**
 * Observer for phase-aware memory orchestration
 *
 * Provides real-time monitoring of recall() and remember() orchestration
 * flows. Events include phase information to distinguish between context
 * retrieval (recall) and memory storage (remember) operations.
 *
 * This is integration-agnostic - any integration (Vercel AI SDK, LangChain,
 * custom) can use this interface.
 *
 * @example
 * ```typescript
 * // Phase-aware usage with recall() and remember()
 * const observer: OrchestrationObserver = {
 *   onRecallStart: (id) => console.log(`Recall started: ${id}`),
 *   onRecallComplete: (summary) => console.log(`Context retrieved in ${summary.totalLatencyMs}ms`),
 *   onRememberStart: (id) => console.log(`Remember started: ${id}`),
 *   onRememberComplete: (summary) => console.log(`Stored in ${summary.totalLatencyMs}ms`),
 *   onLayerUpdate: (event) => console.log(`[${event.phase}] ${event.layer}: ${event.status}`),
 * };
 *
 * // Use with recall()
 * const context = await cortex.memory.recall({
 *   memorySpaceId: 'space-1',
 *   query: 'user preferences',
 *   observer,
 * });
 *
 * // Use with remember()
 * await cortex.memory.remember({
 *   memorySpaceId: 'user-123-space',
 *   conversationId: 'conv-123',
 *   userMessage: 'My name is Alex',
 *   agentResponse: "Nice to meet you, Alex!",
 *   userId: 'user-123',
 *   userName: 'Alex',
 *   agentId: 'assistant',
 *   observer,
 * });
 * ```
 */
export interface OrchestrationObserver {
  /**
   * Called when recall phase starts (context retrieval).
   * Recall happens before the LLM generates a response.
   */
  onRecallStart?: (orchestrationId: string) => void | Promise<void>;

  /**
   * Called when recall phase completes.
   * Contains retrieved context and timing information.
   */
  onRecallComplete?: (summary: RecallSummary) => void | Promise<void>;

  /**
   * Called when remember phase starts (memory storage).
   * Remember happens after the LLM generates a response.
   */
  onRememberStart?: (orchestrationId: string) => void | Promise<void>;

  /**
   * Called when remember phase completes (all layers done).
   * Contains created record IDs and timing information.
   */
  onRememberComplete?: (summary: OrchestrationSummary) => void | Promise<void>;

  /**
   * Called when a layer's status changes during either phase.
   * The event.phase field indicates which phase the update is for.
   */
  onLayerUpdate?: (event: LayerEvent) => void | Promise<void>;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Artifacts API - Versioned Document Management
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Artifact kind representing the content type
 * See 00-unified-specification.md for canonical values
 */
export type ArtifactKind =
  | "text" // Plain text, markdown, prose documents
  | "code" // Source code with syntax highlighting
  | "sheet" // Tabular/spreadsheet data (JSON array format)
  | "video" // Generated video backed by an immutable private asset
  | "image" // Generated/edited images (stored in file storage)
  | "diagram" // Mermaid, SVG, or structured diagrams
  | "html" // Interactive HTML/React components
  | "custom"; // User-defined types (requires kindConfig.customKind)

/**
 * Streaming state representing the artifact lifecycle
 * See 00-unified-specification.md for state transitions
 */
export type StreamingState =
  | "draft" // Initial creation, content may be incomplete
  | "streaming" // Actively receiving content from AI generation
  | "paused" // Streaming temporarily halted (can resume)
  | "final" // Content is complete and stable
  | "error"; // Generation failed

/**
 * Reference to an attached file
 */
export interface FileReference {
  /** Unique file identifier */
  fileId: string;
  /** Original filename */
  filename: string;
  /** MIME type of the file */
  mimeType: string;
  /** File size in bytes */
  sizeBytes: number;
  /** URL to access the file (signed URL or permanent) */
  url: string;
  /** When the URL expires (for signed URLs) */
  urlExpiresAt?: number;
  /** File metadata */
  metadata?: Record<string, unknown>;
  /** When the file was attached */
  attachedAt: number;
}

/**
 * Reference to file stored in Convex storage
 */
export interface ArtifactFileRef {
  /** Exact immutable catalog selectors for private byte delivery. */
  assetId?: string;
  versionId?: string;
  assetVersion?: number;
  /** Convex storage ID */
  storageId: string;
  /** Content MIME type */
  mimeType: string;
  /** Size in bytes */
  size: number;
  /** SHA-256 checksum */
  checksum?: string;
  /** Original filename */
  originalFilename?: string;
}

/**
 * Individual version entry in artifact history
 * See 00-unified-specification.md for canonical structure
 */
export interface ArtifactVersion {
  /** Version number (1-based, auto-incremented) */
  version: number;
  /** Content at this version (if inline) */
  content?: string;
  /** File reference at this version (if stored in file storage) */
  fileRef?: ArtifactFileRef;
  /** Title at this version */
  title?: string;
  /** When this version was created */
  timestamp: number;
  /** Who made this change (agentId or userId) */
  changedBy?: string;
  /** Type of change */
  changeType: "create" | "update" | "undo" | "redo";
  /** Brief description of changes */
  changeSummary?: string;
}

/**
 * Kind-specific configuration for artifacts
 */
export interface ArtifactKindConfig {
  /** Name for "custom" kind */
  customKind?: string;
  /** MIME type (e.g., "text/markdown") */
  mimeType?: string;
  /** For code: programming language */
  language?: string;
  /** For html: framework used */
  framework?: string;
  /** For sheet/custom: data schema */
  schema?: unknown;
}

/**
 * Streaming session metadata
 */
export interface StreamingMetadata {
  /** Active streaming session ID */
  sessionId?: string;
  /** When streaming began */
  startedAt?: number;
  /** Last chunk timestamp */
  lastChunkAt?: number;
  /** Progress tracking */
  bytesReceived?: number;
  /** Estimated total bytes */
  estimatedTotal?: number;
  /** Error details if state is "error" */
  errorMessage?: string;
  /** Programmatic error code */
  errorCode?: string;
}

/**
 * Collaborator entry for shared artifacts
 */
export interface ArtifactCollaborator {
  /** User or agent ID */
  id: string;
  /** Type of collaborator */
  type: "user" | "agent";
  /** Access role */
  role: "owner" | "editor" | "viewer";
  /** When added */
  addedAt: number;
  /** Last edit timestamp */
  lastEditAt?: number;
}

/**
 * Artifact statistics
 */
export interface ArtifactStats {
  /** Character count */
  characterCount?: number;
  /** Word count */
  wordCount?: number;
  /** Line count */
  lineCount?: number;
  /** Token count (for LLM context) */
  tokenCount?: number;
}

/**
 * Reference to source memory
 */
export interface ArtifactMemoryRef {
  /** Memory ID */
  memoryId: string;
  /** Relevance score (0-100) */
  relevance?: number;
}

/**
 * Main Artifact record
 */
export interface Artifact extends GraphCaptureMetadata {
  /** Convex document ID */
  _id: string;
  /** Public artifact identifier */
  artifactId: string;
  /** Memory space this artifact belongs to */
  memorySpaceId: string;
  /** Multi-tenancy: SaaS platform isolation */
  tenantId?: string;
  /** User who owns this artifact */
  userId?: string;
  /** Agent who owns this artifact */
  agentId?: string;
  /** Participant ID for Hive Mode tracking */
  participantId?: string;

  // ─────────────────────────────────────────────────────────────────────
  // Artifact Type
  // ─────────────────────────────────────────────────────────────────────

  /** Artifact kind for content type */
  kind: ArtifactKind;
  /** Kind-specific configuration */
  kindConfig?: ArtifactKindConfig;

  // ─────────────────────────────────────────────────────────────────────
  // Content Storage (mutually exclusive)
  // ─────────────────────────────────────────────────────────────────────

  /** Inline content (<1MB) */
  content?: string;
  /** File reference for large content (>1MB) */
  fileRef?: ArtifactFileRef;

  // ─────────────────────────────────────────────────────────────────────
  // Display Metadata
  // ─────────────────────────────────────────────────────────────────────

  /** Display title */
  title: string;
  /** Brief description */
  description?: string;
  /** Tags for categorization */
  tags: string[];

  // ─────────────────────────────────────────────────────────────────────
  // Streaming State
  // ─────────────────────────────────────────────────────────────────────

  /** Streaming lifecycle state */
  streamingState: StreamingState;
  /** Streaming session metadata */
  streamingMetadata?: StreamingMetadata;

  // ─────────────────────────────────────────────────────────────────────
  // Versioning & History
  // ─────────────────────────────────────────────────────────────────────

  /** Current version number */
  version: number;
  /** Active version pointer for undo/redo navigation */
  versionPointer: number;
  /** Version history for undo/redo */
  versionHistory: ArtifactVersion[];

  // ─────────────────────────────────────────────────────────────────────
  // Attachments
  // ─────────────────────────────────────────────────────────────────────

  /** Currently attached files */
  attachedFiles?: FileReference[];

  // ─────────────────────────────────────────────────────────────────────
  // References
  // ─────────────────────────────────────────────────────────────────────

  /** Reference to source conversation */
  conversationRef?: {
    conversationId: string;
    messageId?: string;
    turnIndex?: number;
  };
  /** References to source memories */
  memoryRefs?: ArtifactMemoryRef[];

  // ─────────────────────────────────────────────────────────────────────
  // Collaboration
  // ─────────────────────────────────────────────────────────────────────

  /** Collaborators for shared artifacts */
  collaborators?: ArtifactCollaborator[];

  // ─────────────────────────────────────────────────────────────────────
  // Statistics
  // ─────────────────────────────────────────────────────────────────────

  /** Content statistics */
  stats?: ArtifactStats;

  // ─────────────────────────────────────────────────────────────────────
  // Flexible Metadata
  // ─────────────────────────────────────────────────────────────────────

  /** Custom metadata */
  metadata?: Record<string, unknown>;

  // ─────────────────────────────────────────────────────────────────────
  // Timestamps
  // ─────────────────────────────────────────────────────────────────────

  /** When the artifact was created */
  createdAt: number;
  /** When the artifact was last updated */
  updatedAt: number;
  /** When the artifact was last accessed */
  lastAccessedAt?: number;
  /** Total access count */
  accessCount?: number;

  // ─────────────────────────────────────────────────────────────────────
  // Soft Delete
  // ─────────────────────────────────────────────────────────────────────

  /** Whether the artifact is deleted */
  isDeleted?: boolean;
  /** When the artifact was deleted */
  deletedAt?: number;
  /** Who deleted the artifact */
  deletedBy?: string;
}

/**
 * Options for creating a new artifact
 */
export interface CreateArtifactOptions extends GraphSyncOption {
  /** Memory space ID (required) */
  memorySpaceId: string;
  /** Artifact title (required) */
  title: string;
  /** Initial content (required) */
  content: string;
  /** Artifact kind (default: "text") */
  kind?: ArtifactKind;
  /** Kind-specific configuration */
  kindConfig?: ArtifactKindConfig;
  /** Initial streaming state (default: "draft") */
  streamingState?: StreamingState;
  /** Custom artifact ID (auto-generated if not provided) */
  artifactId?: string;
  /** Multi-tenancy: SaaS platform isolation */
  tenantId?: string;
  /** User who owns this artifact */
  userId?: string;
  /** Agent who owns this artifact */
  agentId?: string;
  /** Participant ID for Hive Mode tracking */
  participantId?: string;
  /** Brief description */
  description?: string;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
  /** Initial tags */
  tags?: string[];
  /** Reference to source conversation */
  conversationRef?: {
    conversationId: string;
    messageId?: string;
    turnIndex?: number;
  };
  /** References to source memories */
  memoryRefs?: ArtifactMemoryRef[];
}

/**
 * Options for updating an artifact's content
 */
export interface UpdateArtifactOptions extends GraphSyncOption {
  /** Optional new title */
  title?: string;
  /** Optional new kind */
  kind?: ArtifactKind;
  /** Optional metadata updates (merged with existing) */
  metadata?: Record<string, unknown>;
  /** Optional tag updates (replaces existing) */
  tags?: string[];
  /** Brief description of changes for version history */
  changeSummary?: string;
  /** User or agent who made this change */
  changedBy?: string;
}

/**
 * Filter for listing artifacts
 */
export interface ListArtifactsFilter {
  /** Memory space ID (required) */
  memorySpaceId: string;
  /** Filter by tenant ID */
  tenantId?: string;
  /** Filter by user ID */
  userId?: string;
  /** Filter by agent ID */
  agentId?: string;
  /** Filter by participant ID */
  participantId?: string;
  /** Filter by kind */
  kind?: ArtifactKind;
  /** Filter by streaming state */
  streamingState?: StreamingState;
  /** Filter by tags (any match) */
  tags?: string[];
  /** Tag match mode */
  tagMatch?: "any" | "all";
  /** Title search (contains, case-insensitive) */
  titleContains?: string;
  /** Filter by creation date */
  createdAfter?: number;
  createdBefore?: number;
  /** Filter by update date */
  updatedAfter?: number;
  updatedBefore?: number;
  /** Result limit (default: 50, max: 1000) */
  limit?: number;
  /** Pagination offset */
  offset?: number;
  /** Sort field */
  sortBy?: "createdAt" | "updatedAt";
  /** Sort direction */
  sortOrder?: "asc" | "desc";
  /** Include soft-deleted artifacts */
  includeDeleted?: boolean;
}

/**
 * Filter for counting artifacts
 */
export interface CountArtifactsFilter {
  /** Memory space ID (required) */
  memorySpaceId: string;
  /** Filter by tenant ID */
  tenantId?: string;
  /** Filter by user ID */
  userId?: string;
  /** Filter by kind */
  kind?: ArtifactKind;
  /** Filter by streaming state */
  streamingState?: StreamingState;
  /** Include soft-deleted artifacts */
  includeDeleted?: boolean;
  /** Filter by creation time (after) */
  createdAfter?: number;
  /** Filter by creation time (before) */
  createdBefore?: number;
}

/**
 * Options for artifact history retrieval
 */
export interface GetArtifactHistoryOptions {
  /** Limit number of versions returned */
  limit?: number;
  /** Pagination offset */
  offset?: number;
  /** Sort order (asc = oldest first, desc = newest first) */
  sortOrder?: "asc" | "desc";
}

/**
 * Result from artifact deletion
 */
export type BinaryDisposition = "deleted" | "protected" | "missing";

export interface DeleteArtifactResult {
  /** Per-blob outcome; metadata deletion does not imply shared-byte erasure. */
  binaryDispositions?: Array<{ storageId: string; disposition: BinaryDisposition }>;
  /** Whether the artifact was deleted */
  deleted: boolean;
  /** ID of the deleted artifact */
  artifactId: string;
  /** Number of versions purged (hard delete only) */
  versionsPurged?: number;
  /** Number of files detached (hard delete only) */
  filesDetached?: number;
}

/**
 * Result from bulk artifact operations
 */
export interface BulkArtifactResult {
  /** Number of artifacts affected */
  affected: number;
  /** IDs of affected artifacts */
  artifactIds: string[];
  /** Any errors encountered */
  errors?: Array<{
    artifactId: string;
    error: string;
  }>;
}

/**
 * Parameters for starting a streaming session
 */
export interface StartStreamingParams {
  /** Artifact ID to stream to */
  artifactId: string;
}

/**
 * Parameters for appending content during streaming
 */
export interface AppendContentParams {
  /** Artifact ID */
  artifactId: string;
  /** Session ID from startStreaming */
  sessionId: string;
  /** Content chunk to append */
  chunk: string;
}

/**
 * Parameters for streaming session operations (pause/resume/cancel)
 */
export interface StreamingSessionParams {
  /** Artifact ID */
  artifactId: string;
  /** Session ID from startStreaming */
  sessionId: string;
}

/**
 * Parameters for finalizing a streaming session
 */
export interface FinalizeStreamingParams {
  /** Artifact ID */
  artifactId: string;
  /** Session ID from startStreaming */
  sessionId: string;
  /** Summary of the streaming session for version history */
  changeSummary?: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Attachments API Types (Multi-modal File Storage)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Attachment type representing the kind of file
 */
export type AttachmentType = "image" | "audio" | "video" | "file" | "pdf";

/**
 * Dimensions for image/video attachments
 */
export interface AttachmentDimensions {
  /** Width in pixels */
  width: number;
  /** Height in pixels */
  height: number;
}

/**
 * Attachment record representing a stored file
 */
export interface Attachment {
  /** Catalog metadata; storage IDs never confer private byte access. */
  asset?: RuntimeAssetVersion;
  /** Internal Convex document ID */
  _id: string;
  /** Unique attachment identifier */
  attachmentId: string;
  /** Memory space isolation */
  memorySpaceId: string;
  /** Multi-tenancy: SaaS platform isolation */
  tenantId?: string;
  /** User who uploaded this attachment */
  userId: string;
  /** Linked conversation (optional) */
  conversationId?: string;
  /** Linked message (optional) */
  messageId?: string;
  /** Linked memory (optional) */
  memoryId?: string;
  /** Linked artifact (optional) */
  artifactId?: string;
  /** Convex storage ID for the file */
  storageId: string;
  /** Type of attachment */
  type: AttachmentType;
  /** MIME type (e.g., "image/png") */
  mimeType: string;
  /** Original filename */
  filename: string;
  /** File size in bytes */
  size: number;
  /** Extracted text from OCR/PDF parsing (future) */
  extractedText?: string;
  /** Audio/video transcript (future) */
  transcript?: string;
  /** Embedding for semantic search (future) */
  embedding?: number[];
  /** Image/video dimensions */
  dimensions?: AttachmentDimensions;
  /** Audio/video duration in seconds */
  duration?: number;
  /** Custom metadata */
  metadata?: Record<string, unknown>;
  /** Creation timestamp */
  createdAt: number;
  /** Last update timestamp */
  updatedAt: number;
}

/**
 * Parameters for attaching an uploaded file
 */
export interface AttachParams {
  /** Convex storage ID from upload */
  storageId: string;
  /** Memory space to associate with */
  memorySpaceId: string;
  /** User who owns this attachment */
  userId: string;
  /** Type of attachment */
  type: AttachmentType;
  /** MIME type (e.g., "image/png") */
  mimeType: string;
  /** Original filename */
  filename: string;
  /** File size in bytes */
  size: number;
  /** Link to conversation (optional) */
  conversationId?: string;
  /** Link to specific message (optional) */
  messageId?: string;
  /** Link to memory (optional) */
  memoryId?: string;
  /** Link to artifact (optional) */
  artifactId?: string;
  /** Image/video dimensions (optional) */
  dimensions?: AttachmentDimensions;
  /** Audio/video duration in seconds (optional) */
  duration?: number;
  /** Custom metadata (optional) */
  metadata?: Record<string, unknown>;
  /** Multi-tenancy: tenant ID */
  tenantId?: string;
}

/**
 * Filter for listing attachments
 */
export interface ListAttachmentsFilter {
  /** Required: memory space to list from */
  memorySpaceId: string;
  /** Filter by conversation */
  conversationId?: string;
  /** Filter by message */
  messageId?: string;
  /** Filter by memory */
  memoryId?: string;
  /** Filter by artifact */
  artifactId?: string;
  /** Filter by user */
  userId?: string;
  /** Filter by attachment type */
  type?: AttachmentType;
  /** Maximum results (1-1000, default 50) */
  limit?: number;
  /** Pagination cursor */
  cursor?: string;
  /** Sort field */
  sortBy?: "createdAt" | "updatedAt";
  /** Sort order */
  sortOrder?: "asc" | "desc";
  /** Multi-tenancy: tenant ID */
  tenantId?: string;
}

/**
 * Result from listing attachments
 */
export interface ListAttachmentsResult {
  /** Array of attachments */
  attachments: Attachment[];
  /** Total count matching filter */
  total: number;
  /** Next page cursor (if more results exist) */
  cursor?: string;
  /** Whether more results exist */
  hasMore: boolean;
}

/**
 * Result from generating an upload URL
 */
export interface UploadUrlResult {
  /** Pre-signed upload URL */
  uploadUrl: string;
}

/**
 * Result from bulk delete operation
 */
export interface DeleteManyAttachmentsResult {
  /** Byte outcomes, independent from the metadata deleted count. */
  binaryDispositions?: Array<{ attachmentId: string; disposition: BinaryDisposition }>;
  /** Number of attachments deleted */
  deleted: number;
  /** Total number of attachments requested */
  total: number;
  /** Any errors encountered */
  errors?: Array<{
    attachmentId: string;
    error: string;
  }>;
}

// Complete user-export fixed administrative protocol (no CLI dependency).
export type {
  UserExportDomain,
  UserExportScope,
  UserExportNode,
  UserExportFileNode,
  UserExportIdentity,
  UserExportEdgeWitness,
  UserExportProjection,
  UserExportInspectResponse,
  UserExportPageResponse,
  UserExportEdgeResponse,
  UserExportNodeResponse,
  UserExportFileResponse,
  UserExportCallOptions,
  UserExportTransportOptions,
  UserExportPageRequest,
  UserExportEdgeRequest,
  UserExportNodeRequest,
  UserExportFileRequest,
  UserExportTransport,
  UserExportReachableNode,
  UserExportClosure,
  UserExportDataOptions,
  UserExportEvent,
  UserExportBlob,
} from "../users/export";

export type { MemoryEffort, MemoryEffortRequest, MemoryEffortPolicyV1, EffectiveMemoryEffortPolicy, MemoryEffortTrace, MemoryEffortStopReason } from "../domain/memory-effort.js";
