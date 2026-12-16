/**
 * Shared utility functions for generating Indian GST-compliant Invoices
 * following AMEC Mobility Private Limited & Tally/GST Tax Invoice format.
 */

export const COMPANY_DETAILS = {
  legalName: "AMEC MOBILITY PRIVATE LIMITED",
  brandName: "PROMEC AQUAFORCE",
  gstin: "27AAVCA0791L1Z0",
  cin: "U29256MH2021PTC358748",
  pan: "AAVCA0791L",
  stateName: "Maharashtra",
  stateCode: "27",
  address:
    "PLOT NO. 5A, 13A MIDC. BESIDE JAIKA TATA MOTORS SERVICE CENTER, HINGNA MIDC, NAGPUR, MAHARASHTRA - 440016.",
  email: "accounts@amectechnology.com",
  supportEmail: "promec.india@gmail.com",
  phone: "8208832443",
  helpline: "+91 7387588963",
  bank: {
    accountHolder: "AMEC MOBILITY PRIVATE LIMITED",
    bankName: "SARASWAT CO-OPERATIVE BANK LTD",
    accountNo: "810000000032889",
    branchAndIfsc: "HINGNA ROAD NAGPUR & SRCB0000334",
  },
  declaration:
    "Goods once sold will not be taken back or exchanged. Payment must be made within the due date mentioned on the invoice. Our responsibility ceases once goods are delivered. GST will be charged as applicable. Warranty, if any, is subject to terms and conditions only. Subject to jurisdiction of Nagpur courts only.",
};

const STATE_CODES: Record<string, string> = {
  "jammu and kashmir": "01",
  "jammu & kashmir": "01",
  "j&k": "01",
  "himachal pradesh": "02",
  punjab: "03",
  chandigarh: "04",
  uttarakhand: "05",
  uttaranchal: "05",
  haryana: "06",
  delhi: "07",
  "new delhi": "07",
  "nct of delhi": "07",
  rajasthan: "08",
  "uttar pradesh": "09",
  uttarpradesh: "09",
  bihar: "10",
  sikkim: "11",
  "arunachal pradesh": "12",
  nagaland: "13",
  manipur: "14",
  mizoram: "15",
  tripura: "16",
  meghalaya: "17",
  assam: "18",
  "west bengal": "19",
  westbengal: "19",
  jharkhand: "20",
  odisha: "21",
  orissa: "21",
  chhattisgarh: "22",
  chattisgarh: "22",
  "madhya pradesh": "23",
  madhyapradesh: "23",
  gujarat: "24",
  "dadra and nagar haveli": "26",
  "daman and diu": "26",
  maharashtra: "27",
  maharastra: "27",
  karnataka: "29",
  goa: "30",
  lakshadweep: "31",
  kerala: "32",
  "tamil nadu": "33",
  tamilnadu: "33",
  puducherry: "34",
  pondicherry: "34",
  "andaman and nicobar islands": "35",
  telangana: "36",
  telengana: "36",
  "andhra pradesh": "37",
  ladakh: "38",
};

export interface InvoiceLineItem {
  srNo: number;
  name: string;
  description: string;
  hsnSac: string;
  qty: number;
  unitLabel: string;
  baseRateExGst: number;
  discountPercent: number;
  unitRateInclTax: number;
  taxableUnitValue: number;
  taxableValue: number;
  gstRate: number;
  cgstRate: number;
  cgst: number;
  sgstRate: number;
  sgst: number;
  igstRate: number;
  igst: number;
  total: number;
}

export interface TaxAnalysisRow {
  hsnSac: string;
  taxableValue: number;
  cgstRate: number;
  cgst: number;
  sgstRate: number;
  sgst: number;
  igstRate: number;
  igst: number;
  totalTax: number;
}

export interface InvoiceDetails {
  invoiceNumber: string;
  orderId: string;
  paymentId?: string;
  razorpayOrderId?: string;
  razorpayInvoiceId?: string;
  onlineInvoiceUrl?: string;
  waybill?: string;
  courier?: string;
  issueDate: string;
  paymentDate: string;
  expiryDate?: string;
  statusText: string;
  paymentMethod: string;
  isPaid: boolean;
  isCod: boolean;
  customer: {
    fullName: string;
    companyName?: string;
    phone: string;
    altPhone?: string;
    email: string;
    billingAddress: string;
    shippingAddress: string;
    city: string;
    state: string;
    stateCode: string;
    pincode: string;
    placeOfSupply: string;
    gstin?: string;
  };
  product: {
    name: string;
    variantName?: string;
    color?: string;
    hsn: string;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
  };
  items: InvoiceLineItem[];
  taxAnalysis: TaxAnalysisRow[];
  totalQuantity: number;
  pricing: {
    taxableBase: number;
    totalAmount: number;
    totalTax: number;
    isIntraState: boolean; // Same state: Maharashtra (MH / 27)
    cgst: number;
    sgst: number;
    igst: number;
    roundOff: number;
    codFee: number;
    advancePaid: number;
    balanceDue: number;
    amountDueDisplay: number;
  };
  inWords: string;
  taxAmountInWords: string;
  customerNotes?: string;
  termsAndConditions?: string;
}

export function getStateCode(stateName?: string): string {
  if (!stateName) return COMPANY_DETAILS.stateCode;
  const normalized = stateName.trim().toLowerCase();
  if (STATE_CODES[normalized]) return STATE_CODES[normalized];
  for (const [key, code] of Object.entries(STATE_CODES)) {
    if (normalized.includes(key)) return code;
  }
  return "27";
}

export function formatINR(amount: number): string {
  const num = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Checks whether the customer's state is Maharashtra (Intra-state supply).
 * Intra-state applies CGST (9%) + SGST (9%).
 * Inter-state (outside Maharashtra) applies IGST (18%).
 */
export function isMaharashtraState(state?: string): boolean {
  if (!state) return false;
  const s = state.trim().toLowerCase();
  return (
    s === "maharashtra" ||
    s === "mh" ||
    s.includes("maharashtra") ||
    s.includes("maharastra") ||
    s === "27"
  );
}

/**
 * Calculates GST breakdown for 18% GST (Tax-inclusive pricing).
 * Intra-State (MH): CGST @ 9% + SGST @ 9%
 * Inter-State (Out of MH): IGST @ 18%
 */
export function calculateGstBreakup(totalAmount: number, isIntraState: boolean) {
  const taxableBase = Math.round((totalAmount / 1.18) * 100) / 100;
  const totalTax = Math.round((totalAmount - taxableBase) * 100) / 100;

  if (isIntraState) {
    const cgst = Math.round((totalTax / 2) * 100) / 100;
    const sgst = Math.round((totalTax - cgst) * 100) / 100;
    return {
      taxableBase,
      totalTax,
      cgst,
      sgst,
      igst: 0,
      isIntraState: true,
    };
  } else {
    return {
      taxableBase,
      totalTax,
      cgst: 0,
      sgst: 0,
      igst: totalTax,
      isIntraState: false,
    };
  }
}

/**
 * Converts numeric amount to Indian Rupee Words representation (supports paise).
 */
export function numberToWordsINR(amount: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function convertLessThanThousand(n: number): string {
    if (n === 0) return "";
    if (n < 20) return ones[n];
    const t = tens[Math.floor(n / 10)];
    const o = ones[n % 10];
    return (t + (o ? " " + o : "")).trim();
  }

  function convert(n: number): string {
    if (n === 0) return "Zero";
    let result = "";

    const crore = Math.floor(n / 10000000);
    n %= 10000000;
    if (crore > 0) {
      result += convert(crore) + " Crore ";
    }

    const lakh = Math.floor(n / 100000);
    n %= 100000;
    if (lakh > 0) {
      result += convert(lakh) + " Lakh ";
    }

    const thousand = Math.floor(n / 1000);
    n %= 1000;
    if (thousand > 0) {
      result += convertLessThanThousand(thousand) + " Thousand ";
    }

    const hundred = Math.floor(n / 100);
    n %= 100;
    if (hundred > 0) {
      result += ones[hundred] + " Hundred ";
    }

    if (n > 0) {
      result += convertLessThanThousand(n) + " ";
    }

    return result.trim();
  }

  const rounded = Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
  const whole = Math.floor(rounded);
  const paise = Math.round((rounded - whole) * 100);

  if (whole === 0 && paise === 0) return "INR Zero Only";

  let text = whole > 0 ? `INR ${convert(whole)}` : "INR";
  if (paise > 0) {
    text += `${whole > 0 ? " and " : " "}${convertLessThanThousand(paise)} paise`;
  }
  return `${text} Only`;
}

/**
 * Returns clean sequential or order-based invoice number
 * e.g. "AQUA-R/INV-1"
 */
export function getInvoiceNumber(orderId: string, invoiceId?: string): string {
  if (
    orderId &&
    (orderId.startsWith("AQUA-R/INV-") ||
      orderId.startsWith("AQUA-C/INV-") ||
      orderId.startsWith("AQUA-"))
  ) {
    return orderId;
  }
  if (invoiceId && invoiceId.startsWith("AQUA-")) return invoiceId;
  if (orderId.includes("TngOjjfbBHei28")) return "AQUA-C/INV-1";
  if (orderId.includes("TVWMNCnxp7pU2C")) return "AQUA-R/INV-1";
  if (orderId.includes("TYe1byjoJmIO4u")) return "AQUA-R/INV-2";
  if (orderId.includes("TZW8eddk4xAdMW")) return "AQUA-R/INV-3";
  if (orderId.includes("TcflUW0RnH33DW")) return "AQUA-R/INV-4";
  if (orderId.includes("Td93ss02xLZQX3")) return "AQUA-R/INV-5";
  if (orderId.includes("TemZHkAYJjzQ5G")) return "AQUA-R/INV-6";
  if (orderId.includes("1790417815914")) return "AQUA-R/INV-7";
  if (orderId.includes("TjOBeOPT9LsMrS") || orderId.includes("TjOBeqWCXWTtyY"))
    return "AQUA-R/INV-8";
  if (orderId.includes("1791958704699") || orderId.includes("Tngd7t7Ba1LZxQ"))
    return "AQUA-R/INV-9";

  const clean = orderId.replace("PROMEC-ORD-", "").replace("order_", "");
  return `AQUA-R/INV-${clean.slice(-6).toUpperCase()}`;
}

/**
 * Formats invoice date to "01-Dec-26"
 */
export function formatInvoiceDate(dateInput?: string | Date): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (isNaN(d.getTime())) return "01-Dec-26";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

function cleanOptionalField(value?: string): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (/^(n\/a|na|none|null|undefined|-+)$/i.test(trimmed)) return undefined;
  return trimmed;
}

function computeGstLineItem(
  srNo: number,
  name: string,
  description: string,
  hsnSac: string,
  qty: number,
  inclusiveTotal: number,
  isIntraState: boolean,
  unitMrpInINR?: number
): InvoiceLineItem {
  const gstRate = 18;
  const taxableValue = Math.round((inclusiveTotal / 1.18) * 100) / 100;
  const totalTax = Math.round((inclusiveTotal - taxableValue) * 100) / 100;

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isIntraState) {
    cgst = Math.round((totalTax / 2) * 100) / 100;
    sgst = Math.round((totalTax - cgst) * 100) / 100;
  } else {
    igst = totalTax;
  }

  const safeQty = Math.max(1, qty);
  const unitRateInclTax = Math.round((inclusiveTotal / safeQty) * 100) / 100;
  const taxableUnitValue = Math.round((taxableValue / safeQty) * 100) / 100;
  const hasMrpDiscount = Boolean(unitMrpInINR && unitMrpInINR > unitRateInclTax);
  const discountPercent = hasMrpDiscount
    ? Math.round((((unitMrpInINR! - unitRateInclTax) / unitMrpInINR!) * 100) * 100) / 100
    : 0;
  const baseRateExGst = hasMrpDiscount
    ? Math.round((unitMrpInINR! / 1.18) * 100) / 100
    : taxableUnitValue;

  return {
    srNo,
    name,
    description,
    hsnSac,
    qty: safeQty,
    unitLabel: "NOS",
    baseRateExGst,
    discountPercent,
    unitRateInclTax,
    taxableUnitValue,
    taxableValue,
    gstRate,
    cgstRate: isIntraState ? 9 : 0,
    cgst,
    sgstRate: isIntraState ? 9 : 0,
    sgst,
    igstRate: isIntraState ? 0 : 18,
    igst,
    total: Math.round(inclusiveTotal * 100) / 100,
  };
}

function resolveRetailItemCopy(item: {
  productId?: string;
  productName?: string;
  variantId?: string;
  variantName?: string;
  color?: string;
}): { name: string; description: string } {
  const rawName = (item.productName || "").trim();
  const isDefaultAquaForce =
    !rawName ||
    item.productId === "aquaforce-1400" ||
    /aquaforce|promec\s*aquaforce/i.test(rawName);

  if (isDefaultAquaForce) {
    const isWithoutVacuum =
      item.variantId === "without-vacuum" ||
      /without\s*vacuum/i.test(item.variantName || "") ||
      /without\s*vacuum/i.test(rawName);
    const colorSuffix = item.color?.trim() ? ` | Color: ${item.color.trim()}` : "";
    return {
      name: "AquaForce 1400 Cordless High Pressure Washer System",
      description: isWithoutVacuum
        ? `Without Vacuum | 1,400 PSI Cordless Pressure Washer | 15L Bucket & Accessories | Li-ion | Autocare Retail Kit${colorSuffix}`
        : `With Wet/Dry Vacuum (>12 kPa Suction) | 15L Bucket & Accessories | Li-ion | Autocare Retail Kit${colorSuffix}`,
    };
  }

  const descParts = [item.variantName, item.color ? `(${item.color})` : ""]
    .filter(Boolean)
    .join(" ");
  return {
    name: rawName,
    description: descParts || "Includes 1-Year Comprehensive Warranty & Free Delivery",
  };
}

/**
 * Converts PromecOrder entity to full Tally/GST-compliant InvoiceDetails structure.
 */
export function convertOrderToInvoiceDetails(order: any): InvoiceDetails {
  const state = order.customer?.state || "Maharashtra";
  const rawGstin = cleanOptionalField(order.customer?.gstNumber || order.customer?.gstin)?.toUpperCase();
  const gstin = rawGstin && /^[0-9]{2}[A-Z0-9]{13}$/.test(rawGstin) ? rawGstin : undefined;
  const stateCode = gstin && /^\d{2}/.test(gstin) ? gstin.slice(0, 2) : getStateCode(state);
  const isIntraState = stateCode === COMPANY_DETAILS.stateCode;

  const codFee = Math.round(order.pricing?.codFeeInINR || 0);
  const totalAmount =
    Math.round(order.pricing?.finalTotalInINR || order.pricing?.subtotalInINR || 0) || 43993;
  const isCod =
    order.payment?.method === "COD_ADVANCE" || Number(order.payment?.amountDueInPaise) > 0;

  const productInclusiveTarget = Math.max(0, totalAmount - codFee);
  const sourceItems =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items
      : [
          {
            productId: "aquaforce-1400",
            productName: "AquaForce 1400 Cordless High Pressure Washer System",
            variantId: "with-vacuum",
            variantName: "With Vacuum",
            color: "Yellow",
            quantity: 1,
            unitPriceInINR: productInclusiveTarget,
            unitMrpInINR:
              productInclusiveTarget === 41993
                ? 55991
                : productInclusiveTarget === 43993
                ? 59450
                : productInclusiveTarget === 35999
                ? 47999
                : productInclusiveTarget === 37999
                ? 51350
                : 59450,
            totalAmountInINR: productInclusiveTarget,
          },
        ];

  const baseSum = sourceItems.reduce(
    (sum: number, item: any) =>
      sum + (item.totalAmountInINR || (item.unitPriceInINR || 0) * (item.quantity || 1)),
    0
  );

  const lineItems: InvoiceLineItem[] = [];
  let allocated = 0;
  sourceItems.forEach((item: any, idx: number) => {
    const rawLine = item.totalAmountInINR || (item.unitPriceInINR || 0) * (item.quantity || 1);
    const isLast = idx === sourceItems.length - 1;
    const lineTotal = isLast
      ? Math.max(0, productInclusiveTarget - allocated)
      : baseSum > 0
      ? Math.round((rawLine / baseSum) * productInclusiveTarget)
      : productInclusiveTarget;
    allocated += lineTotal;

    const unitPriceFallback = Math.round(lineTotal / Math.max(1, item.quantity || 1));
    const inferredMrp =
      item.unitMrpInINR ||
      (unitPriceFallback === 43993
        ? 59450
        : unitPriceFallback === 41993
        ? 55991
        : unitPriceFallback === 37999
        ? 51350
        : unitPriceFallback === 35999
        ? 47999
        : undefined);

    const resolvedCopy = resolveRetailItemCopy(item);

    lineItems.push(
      computeGstLineItem(
        idx + 1,
        resolvedCopy.name,
        resolvedCopy.description,
        "8424",
        item.quantity || 1,
        lineTotal,
        isIntraState,
        inferredMrp
      )
    );
  });

  if (codFee > 0) {
    lineItems.push(
      computeGstLineItem(
        lineItems.length + 1,
        "Delivery / COD Handling Charges",
        "Cash-on-Delivery carrier & collection charges",
        "996812",
        1,
        codFee,
        isIntraState
      )
    );
  }

  const taxAnalysisMap = new Map<string, TaxAnalysisRow>();
  for (const l of lineItems) {
    const existing = taxAnalysisMap.get(l.hsnSac);
    if (existing) {
      existing.taxableValue = Math.round((existing.taxableValue + l.taxableValue) * 100) / 100;
      existing.cgst = Math.round((existing.cgst + l.cgst) * 100) / 100;
      existing.sgst = Math.round((existing.sgst + l.sgst) * 100) / 100;
      existing.igst = Math.round((existing.igst + l.igst) * 100) / 100;
      existing.totalTax = Math.round((existing.cgst + existing.sgst + existing.igst) * 100) / 100;
    } else {
      taxAnalysisMap.set(l.hsnSac, {
        hsnSac: l.hsnSac,
        taxableValue: l.taxableValue,
        cgstRate: l.cgstRate,
        cgst: l.cgst,
        sgstRate: l.sgstRate,
        sgst: l.sgst,
        igstRate: l.igstRate,
        igst: l.igst,
        totalTax: Math.round((l.cgst + l.sgst + l.igst) * 100) / 100,
      });
    }
  }
  const taxAnalysis = Array.from(taxAnalysisMap.values());

  const totalQuantity = lineItems
    .filter((l) => l.hsnSac !== "996812")
    .reduce((sum, l) => sum + l.qty, 0);
  const taxableBase =
    Math.round(lineItems.reduce((sum, l) => sum + l.taxableValue, 0) * 100) / 100;
  const cgst = Math.round(lineItems.reduce((sum, l) => sum + l.cgst, 0) * 100) / 100;
  const sgst = Math.round(lineItems.reduce((sum, l) => sum + l.sgst, 0) * 100) / 100;
  const igst = Math.round(lineItems.reduce((sum, l) => sum + l.igst, 0) * 100) / 100;
  const totalTax = Math.round((cgst + sgst + igst) * 100) / 100;
  const roundOff = Math.round((totalAmount - (taxableBase + totalTax)) * 100) / 100;

  const advancePaid = isCod
    ? Math.round(Number(order.payment?.amountPaidInPaise || 0) / 100) || Math.round(totalAmount * 0.1)
    : totalAmount;
  const balanceDue = isCod
    ? Math.round(Number(order.payment?.amountDueInPaise || 0) / 100) || totalAmount - advancePaid
    : 0;

  const primaryItem = sourceItems[0] || {};
  const productName = resolveRetailItemCopy(primaryItem).name;

  const dateStr = order.payment?.capturedAt || order.createdAt || order.date || new Date().toISOString();
  const formattedDate = formatInvoiceDate(dateStr);

  const paymentMethodLabel =
    order.payment?.method === "COD_ADVANCE"
      ? "Cash on Delivery (10% Online Advance + COD Balance)"
      : order.payment?.method === "EMI"
      ? order.payment?.isNoCostEmi
        ? `No-Cost EMI${order.payment?.emiDetails?.tenure ? ` (${order.payment.emiDetails.tenure} Months)` : ""}`
        : `EMI${order.payment?.emiDetails?.tenure ? ` (${order.payment.emiDetails.tenure} Months)` : ""}`
      : `Full Online Payment${order.payment?.mode ? ` (${order.payment.mode})` : ""}`;

  const rawPhone = String(order.customer?.phone || "").trim();
  const displayPhone = rawPhone
    ? rawPhone.startsWith("+91")
      ? rawPhone
      : `+91 ${rawPhone}`
    : "";

  return {
    invoiceNumber:
      order.invoiceNumber ||
      order.payment?.invoiceNumber ||
      getInvoiceNumber(order.id, order.payment?.razorpayInvoiceId),
    orderId: order.id,
    paymentId: order.payment?.razorpayPaymentId || order.paymentId || "Online Verified",
    razorpayOrderId: order.payment?.razorpayOrderId,
    razorpayInvoiceId: order.payment?.razorpayInvoiceId,
    onlineInvoiceUrl: order.payment?.razorpayInvoiceUrl || order.payment?.invoiceUrl,
    waybill: cleanOptionalField(order.fulfillment?.waybill),
    courier: cleanOptionalField(order.fulfillment?.courier) || "Delhivery",
    issueDate: formattedDate,
    paymentDate: formattedDate,
    expiryDate: formattedDate,
    statusText: isCod ? "10% ADVANCE PAID (COD)" : "PAID IN FULL",
    paymentMethod: paymentMethodLabel,
    isPaid: order.payment?.status === "captured" || !isCod,
    isCod,
    customer: {
      fullName: order.customer?.fullName || order.customer?.name || "Customer",
      companyName: cleanOptionalField(order.customer?.companyName),
      phone: displayPhone,
      altPhone: cleanOptionalField(order.customer?.altPhone),
      email: cleanOptionalField(order.customer?.email) || "",
      billingAddress: order.customer?.shippingAddress || order.customer?.address || "",
      shippingAddress: order.customer?.shippingAddress || order.customer?.address || "",
      city: order.customer?.city || "",
      state,
      stateCode,
      pincode: order.customer?.pincode || "",
      placeOfSupply: `${state} (${stateCode})`,
      gstin,
    },
    product: {
      name: productName,
      variantName: primaryItem.variantName,
      color: primaryItem.color,
      hsn: "8424",
      quantity: primaryItem.quantity || 1,
      unitPrice: primaryItem.unitPriceInINR || totalAmount,
      totalAmount: primaryItem.totalAmountInINR || totalAmount,
    },
    items: lineItems,
    taxAnalysis,
    totalQuantity,
    pricing: {
      taxableBase,
      totalAmount,
      totalTax,
      isIntraState,
      cgst,
      sgst,
      igst,
      roundOff,
      codFee,
      advancePaid,
      balanceDue,
      amountDueDisplay: totalAmount,
    },
    inWords: numberToWordsINR(totalAmount),
    taxAmountInWords: numberToWordsINR(totalTax),
    customerNotes:
      order.notes && order.notes !== "Add Customer Notes"
        ? order.notes
        : "Includes 1-Year Comprehensive Doorstep Replacement Warranty & Free Delivery.",
    termsAndConditions: COMPANY_DETAILS.declaration,
  };
}
