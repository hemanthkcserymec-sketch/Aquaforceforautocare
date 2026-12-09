import type { PromecOrder } from "@/lib/orderStore";
import type { PromecDispute } from "@/lib/disputeStore";
import type {
  SavedAddress,
  SavedAddressLabel,
} from "@/lib/profileStore";

export type { SavedAddress, SavedAddressLabel };

export const ACCOUNT_ASSET_PREFIX = "/aquaforceforautocare/account-assets";

export type AccountTab =
  | "dashboard"
  | "orders"
  | "order_detail"
  | "claims"
  | "warranty"
  | "profile";

export type OrderStatusFilter = "all" | "in_transit" | "delivered";

export function isOrderInTransit(order: PromecOrder): boolean {
  return (
    (order.orderStatus === "shipped" || Boolean(order.fulfillment?.waybill)) &&
    order.orderStatus !== "delivered" &&
    order.orderStatus !== "cancelled"
  );
}

export function isOrderDelivered(order: PromecOrder): boolean {
  return order.orderStatus === "delivered";
}

export type CareDeskTab = "contact" | "callback" | "quick_fixes";

export type OrderCategoryTag =
  | "Autocare"
  | "Service Partner"
  | "Homecare"
  | "Corporate";

export interface AccountUser {
  phone: string;
  fullName: string;
  verifiedAt?: string;
}

export interface CustomerProfileData {
  fullName: string;
  phone: string;
  email: string;
  shippingAddress: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  altPhone?: string;
  gstNumber?: string;
  companyName?: string;
  savedAddresses?: SavedAddress[];
}

export const CATEGORY_STYLE_MAP: Record<
  OrderCategoryTag,
  { bg: string; text: string }
> = {
  Autocare: { bg: "bg-[#dbeafe]", text: "text-[#1e40af]" },
  "Service Partner": { bg: "bg-[#ede9fe]", text: "text-[#5b21b6]" },
  Homecare: { bg: "bg-[#d1fae5]", text: "text-[#065f46]" },
  Corporate: { bg: "bg-[#fef3c7]", text: "text-[#92400e]" },
};

export function getOrderDisplayId(order: PromecOrder): string {
  return order.invoiceNumber || order.payment?.invoiceNumber || order.id;
}

function isMeaningfulText(val?: string): boolean {
  const s = (val || "").trim().toLowerCase();
  return Boolean(s && s !== "n/a" && s !== "na" && s !== "-" && s !== "none");
}

export function getOrderCategory(order: PromecOrder): OrderCategoryTag {
  const hasCompany = isMeaningfulText(order.customer?.companyName);
  const hasGst = isMeaningfulText(order.customer?.gstNumber);
  const custType = order.customer?.customerType;
  const variant = (order.items?.[0]?.variantName || "").toLowerCase();
  const product = (order.items?.[0]?.productName || "").toLowerCase();
  const idStr = (order.id || "").toLowerCase();

  if (
    order.sourceSite === "service_partner" ||
    variant.includes("service") ||
    variant.includes("partner") ||
    variant.includes("commercial b2b") ||
    variant.includes("gig") ||
    idStr.includes("srv") ||
    idStr.includes("gig")
  ) {
    return "Service Partner";
  }
  if (custType === "commercial" || hasCompany || hasGst || idStr.includes("corp")) {
    return "Corporate";
  }
  if (variant.includes("home") || product.includes("home") || idStr.includes("home")) {
    return "Homecare";
  }
  return "Autocare";
}

export function getOrderStatusBadge(order: PromecOrder): {
  label: string;
  bg: string;
  border: string;
  text: string;
  pillBg: string;
  pillText: string;
} {
  const s = order.orderStatus;
  if (s === "delivered") {
    return {
      label: "Delivered",
      bg: "bg-[#ecfdf5]",
      border: "border-[#a7f3d0]",
      text: "text-[#065f46]",
      pillBg: "bg-[#dcfce7]",
      pillText: "text-[#166534]",
    };
  }
  if (s === "cancelled" || s === "refunded") {
    return {
      label: s === "refunded" ? "Refunded" : "Cancelled",
      bg: "bg-[#fff1f2]",
      border: "border-[#fecdd3]",
      text: "text-[#be123c]",
      pillBg: "bg-[#ffe4e6]",
      pillText: "text-[#be123c]",
    };
  }
  if (s === "shipped" || order.fulfillment?.waybill) {
    return {
      label: "In transit",
      bg: "bg-[#eff6ff]",
      border: "border-[#bfdbfe]",
      text: "text-[#1e40af]",
      pillBg: "bg-[#dbeafe]",
      pillText: "text-[#1e40af]",
    };
  }
  if (s === "pending_payment") {
    return {
      label: "Pending",
      bg: "bg-[#fffbeb]",
      border: "border-[#fde68a]",
      text: "text-[#92400e]",
      pillBg: "bg-[#fef3c7]",
      pillText: "text-[#92400e]",
    };
  }
  return {
    label: "Confirmed",
    bg: "bg-[#f0f9ff]",
    border: "border-[#b8e6fe]",
    text: "text-[#0066cc]",
    pillBg: "bg-[#dbeafe]",
    pillText: "text-[#1e40af]",
  };
}

export function getDisputeStatusBadge(status: PromecDispute["status"]): {
  label: string;
  bg: string;
  text: string;
} {
  switch (status) {
    case "resolved":
      return { label: "Resolved", bg: "bg-[#dcfce7]", text: "text-[#166534]" };
    case "approved":
    case "dispatched":
      return {
        label: status === "dispatched" ? "Dispatched" : "Approved",
        bg: "bg-[#dbeafe]",
        text: "text-[#1e40af]",
      };
    case "under_review":
      return { label: "Under review", bg: "bg-[#fef3c7]", text: "text-[#92400e]" };
    case "rejected":
      return { label: "Closed", bg: "bg-[#f1f5f9]", text: "text-[#475569]" };
    default:
      return { label: "Submitted", bg: "bg-[#dcfce7]", text: "text-[#166534]" };
  }
}

export function getOrderProductThumb(color?: string): string {
  if (color && color.toLowerCase() === "blue") {
    return "/aquaforceforautocare/images/products/blue/1.webp";
  }
  return `${ACCOUNT_ASSET_PREFIX}/0095c.png`;
}

export function formatINR(amount: number): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${num.toLocaleString("en-IN")}`;
}

export function formatFigmaDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function getPaymentSummaryAmounts(order: PromecOrder) {
  const totalInINR =
    order.pricing?.finalTotalInINR ||
    order.items?.reduce((acc, item) => acc + (item.totalAmountInINR || 0), 0) ||
    Math.round((order.payment?.amountRequiredInPaise || 0) / 100);
  const paidInINR = Math.round((order.payment?.amountPaidInPaise || 0) / 100);
  const dueInINR =
    typeof order.payment?.amountDueInPaise === "number"
      ? Math.max(0, Math.round(order.payment.amountDueInPaise / 100))
      : Math.max(0, totalInINR - paidInINR);
  const isCod = order.payment?.method === "COD_ADVANCE";

  return {
    totalInINR,
    paidInINR,
    dueInINR,
    isCod,
    methodPill: isCod ? "COD" : order.payment?.method === "EMI" ? "EMI" : "PREPAID",
  };
}
