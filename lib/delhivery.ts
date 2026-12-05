export const DELHIVERY_API_TOKEN = (
  process.env.DELHIVERY_API_TOKEN || ""
).trim();

export const DELHIVERY_PICKUP_LOCATION = (
  process.env.DELHIVERY_PICKUP_LOCATION || "AMEC MOBILITY B2C"
).trim();

export const DELHIVERY_PICKUP_ADDRESS = (
  process.env.DELHIVERY_PICKUP_ADDRESS ||
  "PLOT NO.5A, 3RD FLOOR Nagpur MIDC HINGNA BESIDE JAIKA TATA MOTORS SERVICE CENTRE"
).trim();

export const DELHIVERY_PICKUP_PINCODE = (
  process.env.DELHIVERY_PICKUP_PINCODE || "440016"
).trim();

export interface CreateShipmentOptions {
  orderId: string;
  fullName: string;
  email?: string;
  phone: string;
  altPhone?: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  product?: string;
  quantity?: number | string;
  amount?: number | string;
  paymentMode?: string;
  codAmount?: number;
  advanceAmount?: number;
}

export interface CreateShipmentResult {
  success: boolean;
  waybill?: string;
  recovered?: boolean;
  insufficientBalance?: boolean;
  error?: string;
  raw?: any;
}

/**
 * Looks up an existing non-cancelled Delhivery shipment by merchant order/invoice ID (`ref_ids`).
 * Prevents duplicate manifests and recovers AWBs from partial-save or retried requests.
 */
export async function lookupDelhiveryShipmentByOrderId(
  orderId: string
): Promise<{ waybill: string; status?: string; raw?: any } | null> {
  if (!orderId || !DELHIVERY_API_TOKEN) return null;
  try {
    const url = `https://track.delhivery.com/api/v1/packages/json/?ref_ids=${encodeURIComponent(
      orderId
    )}&token=${encodeURIComponent(DELHIVERY_API_TOKEN)}`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Token ${DELHIVERY_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const shipments: any[] = Array.isArray(data?.ShipmentData) ? data.ShipmentData : [];
    for (const entry of shipments) {
      const pkg = entry?.Shipment;
      const awb = pkg?.AWB ? String(pkg.AWB).trim() : "";
      const st = String(pkg?.Status?.Status || "").toLowerCase();
      if (awb && st !== "cancelled") {
        return { waybill: awb, status: pkg?.Status?.Status, raw: data };
      }
    }
  } catch (err: any) {
    console.warn("[Delhivery Lookup] Warning:", err?.message || err);
  }
  return null;
}

export async function createDelhiveryShipment(
  options: CreateShipmentOptions
): Promise<CreateShipmentResult> {
  if (!DELHIVERY_API_TOKEN) {
    return {
      success: false,
      error: "DELHIVERY_API_TOKEN is not configured",
    };
  }

  const {
    orderId,
    fullName,
    phone,
    altPhone,
    deliveryAddress,
    city,
    state,
    pincode,
    product,
    quantity,
    amount,
    paymentMode,
    codAmount,
  } = options;

  const isCod = paymentMode === "COD" || Number(codAmount) > 0;
  const resolvedCodAmount = isCod
    ? Math.round(Number(codAmount) || Number(amount) * 0.9)
    : 0;
  const resolvedPaymentMode = isCod ? "COD" : "Pre-paid";

  const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
  const cleanAltPhone = String(altPhone || "").replace(/\D/g, "").slice(-10);
  const hasAltPhone = cleanAltPhone.length === 10 && cleanAltPhone !== cleanPhone;
  const resolvedAddress = hasAltPhone
    ? `${deliveryAddress} (Alt Phone: ${cleanAltPhone})`
    : deliveryAddress;

  const resolvedOrderId = orderId || `ORD_${Date.now()}`;
  const cleanPincode = String(pincode || "").replace(/\D/g, "").slice(0, 6);

  // Idempotency guard: if Delhivery already has a live AWB for this orderId, return it directly
  const existing = await lookupDelhiveryShipmentByOrderId(resolvedOrderId);
  if (existing?.waybill) {
    console.log(
      `[Delhivery] Recovered existing shipment for ${resolvedOrderId}: AWB ${existing.waybill}`
    );
    return {
      success: true,
      waybill: existing.waybill,
      recovered: true,
      raw: existing.raw,
    };
  }

  const payload = {
    shipments: [
      {
        name: fullName,
        add: resolvedAddress,
        pin: cleanPincode,
        city: city,
        state: state,
        country: "India",
        phone: cleanPhone || phone,
        alt_phone: hasAltPhone ? cleanAltPhone : undefined,
        order: resolvedOrderId,
        payment_mode: resolvedPaymentMode,
        return_add: DELHIVERY_PICKUP_ADDRESS,
        return_pin: Number(DELHIVERY_PICKUP_PINCODE.replace(/\D/g, "")) || 440016,
        return_city: "Nagpur",
        return_state: "Maharashtra",
        return_country: "India",
        products_desc: (product || "AquaForce 1400 Cordless High Pressure Washer System").slice(0, 100),
        hsn_code: "84243000",
        cod_amount: resolvedCodAmount,
        order_date: new Date().toISOString(),
        total_amount: Math.round(Number(amount) || 37999),
        quantity: String(Math.max(1, Number(quantity) || 1)),
        seller_name: "Promec India",
        weight: 18000 * Math.max(1, Number(quantity) || 1),
        shipment_length: 60,
        shipment_width: 41,
        shipment_height: 41,
        length: 60,
        width: 41,
        height: 41,
      },
    ],
    pickup_location: {
      name: DELHIVERY_PICKUP_LOCATION,
      add: DELHIVERY_PICKUP_ADDRESS,
      city: "Nagpur",
      state: "Maharashtra",
      pin: Number(DELHIVERY_PICKUP_PINCODE.replace(/\D/g, "")) || 440016,
    },
  };

  const formData = new URLSearchParams();
  formData.append("format", "json");
  formData.append("data", JSON.stringify(payload));

  try {
    const res = await fetch("https://track.delhivery.com/api/cmu/create.json", {
      method: "POST",
      headers: {
        Authorization: `Token ${DELHIVERY_API_TOKEN}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
      signal: AbortSignal.timeout(12000),
    });

    const rawText = await res.text();
    let data: any = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      return {
        success: false,
        error: `Delhivery API returned non-JSON response (${res.status}): ${rawText.slice(0, 200)}`,
      };
    }
    console.log("Delhivery CMU Create Response:", JSON.stringify(data, null, 2));

    const pkg = data?.packages?.[0];
    const isPackageFailed = pkg?.status === "Fail" || !pkg?.waybill;

    if (data?.success && !isPackageFailed && pkg?.waybill) {
      return {
        success: true,
        waybill: pkg.waybill,
        raw: data,
      };
    }

    let failureReason = "Failed to create shipment on Delhivery";
    if (Array.isArray(pkg?.remarks)) {
      const flat = pkg.remarks.flat();
      if (flat.length > 0 && typeof flat[0] === "string") {
        failureReason = flat.join("; ");
      }
    } else if (typeof pkg?.remarks === "string") {
      failureReason = pkg.remarks;
    } else if (data?.rmk) {
      failureReason = typeof data.rmk === "string" ? data.rmk : JSON.stringify(data.rmk);
    } else if (data?.error) {
      failureReason = typeof data.error === "string" ? data.error : JSON.stringify(data.error);
    }

    const lowerReason = failureReason.toLowerCase();
    const insufficientBalance = lowerReason.includes("insufficient balance");

    if (lowerReason.includes("partially saved") || lowerReason.includes("duplicate")) {
      const recovered = await lookupDelhiveryShipmentByOrderId(resolvedOrderId);
      if (recovered?.waybill) {
        return {
          success: true,
          waybill: recovered.waybill,
          recovered: true,
          raw: recovered.raw,
        };
      }
    }

    return {
      success: false,
      insufficientBalance,
      error: failureReason,
      raw: data,
    };
  } catch (err: any) {
    console.error("Delhivery API network/call error:", err);
    return {
      success: false,
      error: err.message || "Failed to contact Delhivery API",
    };
  }
}
