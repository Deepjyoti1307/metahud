import type { Permission } from "../permissions";
import type { Role } from "../roles";

/**
 * API response DTOs. Backend services return these; the frontend api-client
 * types its calls against them. Safe by design: no password hashes, no
 * internal tokens, no event payload secrets, no storage credentials.
 */

export interface UserDTO {
  id: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "SUSPENDED" | "BLOCKED";
  createdAt: string; // ISO 8601 UTC
}

export interface AuthResponse {
  user: UserDTO;
  accessToken: string;
}

export interface StoreDTO {
  id: string;
  slug: string;
  name: string;
  publishedAt: string | null;
}

export interface MerchantDTO {
  id: string;
  name: string;
  slug: string;
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  conversion: "NOT_PAID" | "PAID";
  store: StoreDTO | null;
}

export interface SubcategoryDTO {
  id: string;
  merchantId: string;
  categoryId: string;
  name: string;
  slug: string;
  createdAt: string;
  productCount?: number;
}

export interface CategoryDTO {
  id: string;
  merchantId: string;
  name: string;
  slug: string;
  sortOrder: number;
  createdAt: string;
  subcategories?: SubcategoryDTO[];
  productCount?: number;
}

export interface ProductDTO {
  id: string;
  merchantId: string;
  storeId: string;
  sku: string;
  skuNormalized: string;
  name: string;
  slug: string;
  description: string | null;
  price: string | null; // Decimal serialized as string to avoid float drift
  stock: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  categoryId: string;
  subcategoryId: string | null;
  category?: { id: string; name: string; slug: string };
  subcategory?: { id: string; name: string; slug: string } | null;
  mediaCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicStoreDTO {
  name: string;
  slug: string;
  publishedAt: string | null;
  theme: unknown | null;
}

export interface PublicSubcategoryDTO {
  id: string;
  name: string;
  slug: string;
}

export interface PublicCategoryDTO {
  id: string;
  name: string;
  slug: string;
  subcategories: PublicSubcategoryDTO[];
}

/**
 * Public storefront DTO — the ONLY shape the unauthenticated customer route
 * may return. Never includes staff, payments, audit logs, private drafts, or
 * internal merchant IDs beyond the store slug.
 */
export interface PublicProductDTO {
  id: string;
  slug: string;
  name: string;
  sku: string;
  description: string | null;
  price: string | null;
  stock: number;
  outOfStock: boolean; // derived: stock === 0
  category?: { id: string; name: string; slug: string };
  subcategory?: { id: string; name: string; slug: string } | null;
  media: PublicMediaDTO[];
}

export interface PublicMediaDTO {
  id: string;
  type: "IMAGE" | "VIDEO" | "MODEL";
  url: string;
  altText: string | null;
  sortOrder: number;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ImportSummary {
  totalRows: number;
  created: number;
  updated: number;
  unchanged: number;
  rejected: number;
}

export interface ImportRowResultDTO {
  rowNumber: number;
  sku: string | null;
  status: "CREATED" | "UPDATED" | "UNCHANGED" | "REJECTED";
  reason: string | null;
  productId: string | null;
}

export type SubscriptionStatus =
  | "TRIAL"
  | "PENDING"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCEL_SCHEDULED"
  | "CANCELED"
  | "SUSPENDED";

export interface SubscriptionDTO {
  status: SubscriptionStatus;
  planName: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  entitlements: Permission[]; // resolved server-side, e.g. BANNER_UPLOAD
}

export interface AuditLogDTO {
  id: string;
  actorId: string;
  actorEmail?: string | null;
  merchantId: string | null;
  merchantName?: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
}

export interface StaffMemberDTO {
  id: string;
  userId: string;
  merchantId: string;
  email: string;
  role: Role;
  permissions: Permission[];
  status: string;
  createdAt: string;
}

export interface StaffInviteDTO {
  id: string;
  merchantId: string;
  email: string;
  permissions: Permission[];
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
  inviteToken?: string; // Only returned on creation
}

export interface StaffListDTO {
  members: StaffMemberDTO[];
  invites: StaffInviteDTO[];
}

export interface ImportJobTotals {
  total: number;
  created: number;
  updated: number;
  unchanged: number;
  rejected: number;
}

export interface ImportRowResultDTO {
  id: string;
  rowNumber: number;
  sku: string | null;
  status: "CREATED" | "UPDATED" | "UNCHANGED" | "REJECTED";
  reason: string | null;
  productId: string | null;
}

export interface ImportJobDTO {
  id: string;
  merchantId: string;
  fileName: string;
  fileType: string;
  status: "QUEUED" | "PROCESSING" | "COMPLETED" | "COMPLETED_WITH_ERRORS" | "FAILED";
  totals: ImportJobTotals;
  createdAt: string;
  updatedAt: string;
}

export interface SalesRepStatsDTO {
  repId: string;
  userId: string;
  salesId: string;
  email: string;
  referralToken: string;
  creditedMerchants: number;
  paidConversions: number;
  followUpCount: number;
}

export interface SalesDashboardDTO {
  team: SalesRepStatsDTO[];
  totalMerchants: number;
  totalPaid: number;
}

export interface CreditedMerchantDTO {
  id: string;
  name: string;
  slug: string;
  status: string;
  conversion: "NOT_PAID" | "PAID";
  createdAt: string;
}

export interface RepReferralsDTO {
  repId: string;
  salesId: string;
  referralToken: string;
  referralLink: string;
  credited: CreditedMerchantDTO[];
}

export interface LeadDTO {
  id: string;
  name: string;
  slug: string;
  status: string;
  conversion: "NOT_PAID" | "PAID";
  creditedRepId: string | null;
  followUpOwnerId: string | null;
  createdAt: string;
}

export interface PlatformMerchantDTO {
  id: string;
  name: string;
  slug: string;
  status: "PENDING" | "ACTIVE" | "SUSPENDED";
  conversion: "NOT_PAID" | "PAID";
  creditedRepId: string | null;
  followUpOwnerId: string | null;
  store: { id: string; slug: string; name: string; publishedAt: string | null } | null;
  plan: string | null;
  subscriptionStatus: string | null;
  createdAt: string;
}

export interface ThemeConfigDTO {
  primaryColor: string;
  accentColor: string;
  fontFamily: "sans" | "serif" | "mono";
  bannerText?: string;
  announcement?: string;
  gridColumns: 2 | 3 | 4;
  density: "compact" | "comfortable";
}

export interface ThemeDTO {
  id: string;
  storeId: string;
  merchantId: string;
  draft: ThemeConfigDTO;
  published: ThemeConfigDTO | null;
  publishedAt: string | null;
  version: number;
  updatedAt: string;
}

export interface ProductMediaDTO {
  id: string;
  productId: string;
  merchantId: string;
  type: "IMAGE" | "VIDEO" | "MODEL";
  storageKey: string;
  url: string;
  mimeType: string;
  size: number | null;
  altText: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface FeedbackDTO {
  id: string;
  storeId: string;
  merchantId: string;
  productId: string | null;
  productName?: string | null;
  name: string | null;
  phone: string | null;
  message: string;
  createdAt: string;
}

export interface PaymentRecordDTO {
  id: string;
  amount: string;
  type: string;
  status: "PENDING" | "SUCCEEDED" | "FAILED";
  eventId: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface BillingDetailsDTO {
  subscription: {
    id: string;
    status: SubscriptionStatus;
    planId: string;
    planName: string;
    price: string;
    billingInterval: string;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    effectiveChangeAt: string | null;
    nextPlanId: string | null;
  };
  entitlements: string[];
  limits: {
    products?: number;
    photosPerProduct?: number;
  };
  payments: PaymentRecordDTO[];
}

/**
 * Typed API error envelope. `code` is a stable machine-readable tag; `message`
 * is safe to show end users. Internal details (SQL, stack, payment payloads)
 * are NEVER included.
 */
export interface ApiError {
  error: {
    code:
      | "VALIDATION_ERROR"
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "FILE_TOO_LARGE"
      | "RATE_LIMITED"
      | "INTERNAL_ERROR";
    message: string;
  };
}
