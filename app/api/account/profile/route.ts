import { NextResponse } from "next/server";
import { orderStore } from "@/lib/orderStore";
import { profileStore } from "@/lib/profileStore";
import {
  fetchFederatedGigOrdersByPhone,
  fetchFederatedGigProfile,
} from "@/lib/masterFederation";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get("phone");

    if (!phone) {
      return NextResponse.json({ success: false, error: "Phone number required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);

    // 1. Check dedicated profile store first
    const savedProfile = await profileStore.getProfileByPhone(cleanPhone);
    if (savedProfile && (savedProfile.shippingAddress || savedProfile.fullName || savedProfile.email)) {
      return NextResponse.json({
        success: true,
        profile: {
          ...savedProfile,
          customerType: "retail",
        },
      });
    }

    // 2. Fallback to latest customer details from Autocare or Service Partner orders/profile
    const [orders, gigOrders, gigProfile] = await Promise.all([
      orderStore.getOrdersByPhone(cleanPhone),
      fetchFederatedGigOrdersByPhone(cleanPhone),
      fetchFederatedGigProfile(cleanPhone),
    ]);
    const allOrders = orders.length > 0 ? orders : gigOrders;
    if (allOrders.length > 0 || (gigProfile && (gigProfile.shippingAddress || gigProfile.fullName || gigProfile.email))) {
      const latest = allOrders[0]?.customer || ({} as any);
      const gp = (gigProfile || {}) as Record<string, any>;
      const mergedProfile = {
        fullName: savedProfile?.fullName || gp.fullName || latest.fullName || "",
        phone: cleanPhone,
        email: savedProfile?.email || gp.email || latest.email || "",
        shippingAddress: savedProfile?.shippingAddress || gp.shippingAddress || latest.shippingAddress || "",
        city: savedProfile?.city || gp.city || latest.city || "",
        state: savedProfile?.state || gp.state || latest.state || "",
        pincode: savedProfile?.pincode || gp.pincode || latest.pincode || "",
        altPhone: savedProfile?.altPhone || gp.altPhone || latest.altPhone || "",
        gstNumber: savedProfile?.gstNumber || gp.gstNumber || latest.gstNumber || "",
        customerType: "retail" as const,
        companyName: savedProfile?.companyName || gp.companyName || (latest as any).companyName || "",
        updatedAt: new Date().toISOString(),
      };

      // Persist to profile store so subsequent reads are instant
      await profileStore.saveProfile(cleanPhone, mergedProfile);

      return NextResponse.json({
        success: true,
        profile: mergedProfile,
      });
    }

    // 3. Return existing profile or blank template
    return NextResponse.json({
      success: true,
      profile: savedProfile || {
        fullName: "",
        phone: cleanPhone,
        email: "",
        shippingAddress: "",
        city: "",
        state: "",
        pincode: "",
        altPhone: "",
        gstNumber: "",
        customerType: "retail",
        companyName: "",
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error("Error in GET /api/account/profile:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load profile" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      phone,
      fullName,
      email,
      shippingAddress,
      city,
      state,
      pincode,
      altPhone,
      gstNumber,
      companyName,
      savedAddresses,
    } = body;

    if (!phone) {
      return NextResponse.json({ success: false, error: "Phone number required" }, { status: 400 });
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);

    // 1. Save directly to dedicated profileStore
    const updatedProfile = await profileStore.saveProfile(cleanPhone, {
      fullName: fullName ? fullName.trim() : "",
      email: email ? email.trim() : "",
      shippingAddress: shippingAddress ? shippingAddress.trim() : "",
      city: city ? city.trim() : "",
      state: state ? state.trim() : "",
      pincode: pincode ? pincode.trim() : "",
      altPhone: altPhone !== undefined ? altPhone.trim() : "",
      gstNumber: gstNumber !== undefined ? gstNumber.trim() : "",
      customerType: "retail",
      companyName: companyName !== undefined ? companyName.trim() : "",
      ...(Array.isArray(savedAddresses) ? { savedAddresses } : {}),
    });

    // 2. Update customer details across recent pending/processing orders if any
    try {
      const orders = await orderStore.getOrdersByPhone(cleanPhone);
      for (const order of orders) {
        if (
          order.orderStatus === "confirmed" ||
          order.orderStatus === "processing" ||
          order.orderStatus === "pending_payment"
        ) {
          await orderStore.updateOrder(order.id, {
            customer: {
              ...order.customer,
              ...(fullName ? { fullName: fullName.trim() } : {}),
              ...(email ? { email: email.trim() } : {}),
              ...(shippingAddress ? { shippingAddress: shippingAddress.trim() } : {}),
              ...(city ? { city: city.trim() } : {}),
              ...(state ? { state: state.trim() } : {}),
              ...(pincode ? { pincode: pincode.trim() } : {}),
              ...(altPhone !== undefined ? { altPhone: altPhone.trim() } : {}),
              ...(gstNumber !== undefined ? { gstNumber: gstNumber.trim() } : {}),
            },
          });
        }
      }
    } catch (orderErr) {
      console.warn("Could not update orders for profile change:", orderErr);
    }

    return NextResponse.json({
      success: true,
      message: "Customer profile and delivery details updated successfully!",
      profile: updatedProfile,
    });
  } catch (error: any) {
    console.error("Error in POST /api/account/profile:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update profile" },
      { status: 500 }
    );
  }
}
