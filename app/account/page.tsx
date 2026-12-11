"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import AccountLoginModal from "@/components/account/AccountLoginModal";
import AccountShell from "@/components/account/AccountShell";
import AccountDashboardView from "@/components/account/AccountDashboardView";
import AccountOrdersView from "@/components/account/AccountOrdersView";
import OrderDetailsView from "@/components/account/OrderDetailsView";
import AccountProfileView from "@/components/account/AccountProfileView";
import AccountClaimsView from "@/components/account/AccountClaimsView";
import AccountWarrantyCareView, {
  CareDeskModal,
} from "@/components/account/AccountWarrantyCareView";
import ShipmentTrackingView from "@/components/account/ShipmentTrackingView";
import AddOrderIdModal from "@/components/account/AddOrderIdModal";
import {
  LogoutConfirmModal,
  SignedOutView,
} from "@/components/account/LogoutConfirmModal";
import { resolveAccountReturnUrl } from "@/lib/masterAccountUrl";
import {
  AccountTab,
  AccountUser,
  CareDeskTab,
  CustomerProfileData,
  OrderStatusFilter,
} from "@/components/account/accountTypes";
import type { PromecOrder } from "@/lib/orderStore";
import type { PromecDispute } from "@/lib/disputeStore";

const CancelOrderModal = dynamic(
  () => import("@/components/account/CancelOrderModal"),
  { ssr: false }
);

function mapQueryTab(raw: string | null): AccountTab {
  switch (raw) {
    case "orders":
      return "orders";
    case "disputes":
    case "claims":
      return "claims";
    case "support":
    case "warranty":
      return "warranty";
    case "profile":
      return "profile";
    case "dashboard":
    default:
      return "dashboard";
  }
}

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryOrderId = searchParams.get("orderId") || "";
  const queryTab = searchParams.get("tab");

  const [user, setUser] = useState<AccountUser | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [activeTab, setActiveTab] = useState<AccountTab>(() =>
    mapQueryTab(queryTab)
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(() => !queryTab && !queryOrderId);

  const [orders, setOrders] = useState<PromecOrder[]>([]);
  const [disputes, setDisputes] = useState<PromecDispute[]>([]);
  const [profile, setProfile] = useState<CustomerProfileData | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<PromecOrder | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] =
    useState<OrderStatusFilter>("all");
  const [trackingOrder, setTrackingOrder] = useState<PromecOrder | null>(null);
  const [trackingCompact, setTrackingCompact] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState<PromecOrder | null>(
    null
  );
  const [addOrderOpen, setAddOrderOpen] = useState(false);
  const [careDeskOpen, setCareDeskOpen] = useState(false);
  const [careDeskTab, setCareDeskTab] = useState<CareDeskTab>("contact");
  const [careDeskOrderId, setCareDeskOrderId] = useState<string | undefined>(
    undefined
  );
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    resolveAccountReturnUrl();
  }, []);

  useEffect(() => {
    if (queryTab) {
      setActiveTab(mapQueryTab(queryTab));
      setMobileMenuOpen(false);
    }
  }, [queryTab]);

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem("aquaforce_user") ||
        localStorage.getItem("promec_verified_user");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.phone) {
          const userObj: AccountUser = {
            phone: parsed.phone,
            fullName: parsed.fullName || "Customer",
            verifiedAt: parsed.verifiedAt,
          };
          setUser(userObj);
          localStorage.setItem("aquaforce_user", JSON.stringify(userObj));
          localStorage.setItem("promec_verified_user", JSON.stringify(userObj));
        }
      }
    } catch {
      // Ignore parse errors
    } finally {
      setIsLoaded(true);
    }
  }, []);

  const fetchCustomerData = useCallback(async (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) return;

    let cachedProfile: CustomerProfileData | null = null;
    try {
      const localAddress = localStorage.getItem(
        `aquaforce_saved_address_${cleanPhone}`
      );
      if (localAddress) {
        const parsedAddress = JSON.parse(localAddress);
        cachedProfile = {
          fullName: parsedAddress.fullName || "",
          phone: cleanPhone,
          email: parsedAddress.email || "",
          shippingAddress:
            parsedAddress.address || parsedAddress.shippingAddress || "",
          addressLine2: parsedAddress.addressLine2 || "",
          city: parsedAddress.city || "",
          state: parsedAddress.state || "",
          pincode: parsedAddress.pincode || "",
          altPhone: parsedAddress.altPhone || "",
          gstNumber: parsedAddress.gstNumber || "",
          companyName: parsedAddress.companyName || "",
          savedAddresses: Array.isArray(parsedAddress.savedAddresses)
            ? parsedAddress.savedAddresses
            : undefined,
        };
      }
    } catch {
      // Ignore
    }

    let hasSessionCache = false;
    try {
      const cached = sessionStorage.getItem(
        `promec_cached_account_${cleanPhone}`
      );
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (Array.isArray(parsed.disputes)) setDisputes(parsed.disputes);
        if (parsed.profile) {
          setProfile({ ...cachedProfile, ...parsed.profile });
        } else if (cachedProfile) {
          setProfile(cachedProfile);
        }
        hasSessionCache = true;
      } else if (cachedProfile) {
        setProfile(cachedProfile);
      }
    } catch {
      // Ignore
    }

    if (!hasSessionCache) {
      setLoadingData(true);
    }

    try {
      const [ordersRes, disputesRes, profileRes] = await Promise.all([
        fetch(`/aquaforceforautocare/api/account/orders?phone=${cleanPhone}`),
        fetch(
          `/aquaforceforautocare/api/account/disputes?phone=${cleanPhone}`
        ),
        fetch(`/aquaforceforautocare/api/account/profile?phone=${cleanPhone}`),
      ]);

      const ordersData = await ordersRes.json();
      const disputesData = await disputesRes.json();
      const profileData = await profileRes.json();

      let nextOrders: PromecOrder[] = [];
      let nextDisputes: PromecDispute[] = [];
      let nextProfile: CustomerProfileData | null = cachedProfile;

      if (ordersData.success) {
        nextOrders = ordersData.orders || [];
        setOrders(nextOrders);
      }
      if (disputesData.success) {
        nextDisputes = disputesData.disputes || [];
        setDisputes(nextDisputes);
      }

      if (profileData.success && profileData.profile) {
        nextProfile = {
          fullName:
            profileData.profile.fullName || cachedProfile?.fullName || "",
          phone: profileData.profile.phone || cleanPhone,
          email: profileData.profile.email || cachedProfile?.email || "",
          shippingAddress:
            profileData.profile.shippingAddress ||
            cachedProfile?.shippingAddress ||
            "",
          addressLine2: cachedProfile?.addressLine2 || "",
          city: profileData.profile.city || cachedProfile?.city || "",
          state: profileData.profile.state || cachedProfile?.state || "",
          pincode: profileData.profile.pincode || cachedProfile?.pincode || "",
          altPhone:
            profileData.profile.altPhone || cachedProfile?.altPhone || "",
          gstNumber:
            profileData.profile.gstNumber || cachedProfile?.gstNumber || "",
          companyName:
            profileData.profile.companyName || cachedProfile?.companyName || "",
          savedAddresses:
            Array.isArray(profileData.profile.savedAddresses) &&
            profileData.profile.savedAddresses.length > 0
              ? profileData.profile.savedAddresses
              : cachedProfile?.savedAddresses,
        };
      } else if (nextOrders.length > 0) {
        const cust = nextOrders[0].customer;
        nextProfile = {
          fullName: cust.fullName || cachedProfile?.fullName || "",
          phone: cust.phone || cleanPhone,
          email: cust.email || cachedProfile?.email || "",
          shippingAddress:
            cust.shippingAddress || cachedProfile?.shippingAddress || "",
          addressLine2: cachedProfile?.addressLine2 || "",
          city: cust.city || cachedProfile?.city || "",
          state: cust.state || cachedProfile?.state || "",
          pincode: cust.pincode || cachedProfile?.pincode || "",
          altPhone: cust.altPhone || cachedProfile?.altPhone || "",
          gstNumber: cust.gstNumber || cachedProfile?.gstNumber || "",
          companyName: cust.companyName || cachedProfile?.companyName || "",
        };
      }

      if (nextProfile) {
        setProfile(nextProfile);
      }

      try {
        sessionStorage.setItem(
          `promec_cached_account_${cleanPhone}`,
          JSON.stringify({
            orders: nextOrders,
            disputes: nextDisputes,
            profile: nextProfile,
          })
        );
      } catch {
        // Ignore session storage quota errors
      }
    } catch {
      // Network failure falls back to existing state
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user?.phone) {
      fetchCustomerData(user.phone);
    }
  }, [user?.phone, fetchCustomerData]);

  // Deep-link ?orderId=... opens Order Details or Tracking
  useEffect(() => {
    if (!queryOrderId || orders.length === 0) return;
    const found = orders.find(
      (o) =>
        o.id === queryOrderId ||
        o.invoiceNumber === queryOrderId ||
        o.payment?.invoiceNumber === queryOrderId
    );
    if (found) {
      setSelectedOrder(found);
      setActiveTab("order_detail");
      setMobileMenuOpen(false);
      router.replace("/account", { scroll: false });
    }
  }, [queryOrderId, orders, router]);

  const handleLoginSuccess = (userData: {
    phone: string;
    fullName: string;
  }) => {
    const cleanUser: AccountUser = {
      phone: userData.phone,
      fullName: userData.fullName || "Customer",
      verifiedAt: new Date().toISOString(),
    };
    setJustLoggedOut(false);
    setUser(cleanUser);
    setMobileMenuOpen(!queryTab && !queryOrderId);
    localStorage.setItem("aquaforce_user", JSON.stringify(cleanUser));
    localStorage.setItem("promec_verified_user", JSON.stringify(cleanUser));
    fetchCustomerData(userData.phone);
  };

  const handleConfirmLogout = () => {
    const cleanPhone = user?.phone.replace(/\D/g, "").slice(-10);
    if (cleanPhone) {
      sessionStorage.removeItem(`promec_cached_account_${cleanPhone}`);
    }
    localStorage.removeItem("aquaforce_user");
    localStorage.removeItem("promec_verified_user");
    setLogoutConfirmOpen(false);
    setMobileMenuOpen(false);
    setUser(null);
    setOrders([]);
    setDisputes([]);
    setProfile(null);
    setJustLoggedOut(true);
  };

  const handleSaveProfile = async (updated: CustomerProfileData) => {
    if (!user) return;
    const cleanPhone = user.phone.replace(/\D/g, "").slice(-10);

    try {
      localStorage.setItem(
        `aquaforce_saved_address_${cleanPhone}`,
        JSON.stringify({
          fullName: updated.fullName,
          email: updated.email,
          address: updated.shippingAddress,
          shippingAddress: updated.shippingAddress,
          addressLine2: updated.addressLine2 || "",
          city: updated.city,
          state: updated.state,
          pincode: updated.pincode,
          altPhone: updated.altPhone || "",
          gstNumber: updated.gstNumber || "",
          companyName: updated.companyName || "",
          savedAddresses: updated.savedAddresses,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore storage error
    }

    const updatedUser: AccountUser = {
      ...user,
      fullName: updated.fullName || user.fullName,
    };
    setUser(updatedUser);
    localStorage.setItem("aquaforce_user", JSON.stringify(updatedUser));
    localStorage.setItem("promec_verified_user", JSON.stringify(updatedUser));

    const res = await fetch("/aquaforceforautocare/api/account/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: cleanPhone,
        fullName: updated.fullName,
        email: updated.email,
        shippingAddress: updated.shippingAddress,
        city: updated.city,
        state: updated.state,
        pincode: updated.pincode,
        altPhone: updated.altPhone || "",
        gstNumber: updated.gstNumber || "",
        customerType:
          updated.companyName || updated.gstNumber ? "commercial" : "retail",
        companyName: updated.companyName || "",
        savedAddresses: updated.savedAddresses,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to update profile");
    }

    const merged: CustomerProfileData = {
      ...updated,
      ...(data.profile || {}),
      addressLine2: updated.addressLine2 || "",
      savedAddresses:
        Array.isArray(data.profile?.savedAddresses) &&
        data.profile.savedAddresses.length > 0
          ? data.profile.savedAddresses
          : updated.savedAddresses,
    };
    setProfile(merged);

    try {
      sessionStorage.setItem(
        `promec_cached_account_${cleanPhone}`,
        JSON.stringify({ orders, disputes, profile: merged })
      );
    } catch {
      // Ignore
    }
  };

  const handleOrderLinked = (linkedOrder: PromecOrder) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === linkedOrder.id);
      const next = exists ? prev : [linkedOrder, ...prev];
      const cleanPhone = user?.phone.replace(/\D/g, "").slice(-10);
      if (cleanPhone) {
        try {
          sessionStorage.setItem(
            `promec_cached_account_${cleanPhone}`,
            JSON.stringify({ orders: next, disputes, profile })
          );
        } catch {
          // Ignore
        }
      }
      return next;
    });
    setSelectedOrder(linkedOrder);
    setActiveTab("orders");
  };

  const handleOrderCancelled = (updatedOrder: PromecOrder) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
    );
    if (selectedOrder?.id === updatedOrder.id) {
      setSelectedOrder(updatedOrder);
    }
    if (user?.phone) fetchCustomerData(user.phone);
  };

  const handleInlineCancelOrder = async (order: PromecOrder) => {
    if (!user) return;
    const res = await fetch(
      `/aquaforceforautocare/api/account/orders/${encodeURIComponent(
        order.id
      )}/cancel`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: user.phone,
          reason: "Cancelled by customer from account orders",
          notes: "Mobile inline cancellation request",
        }),
      }
    );
    const data = await res.json();
    if (res.ok && data.success && data.order) {
      handleOrderCancelled(data.order);
    }
  };

  const openCareDesk = (tab: CareDeskTab = "contact", orderId?: string) => {
    setCareDeskTab(tab);
    setCareDeskOrderId(orderId);
    setCareDeskOpen(true);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
        <div className="size-8 border-2 border-[#0066cc] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    if (justLoggedOut) {
      return <SignedOutView onSignInAgain={() => setJustLoggedOut(false)} />;
    }
    return (
      <div className="min-h-screen bg-[#f5f7fa] md:bg-[#f8fafc] flex items-center justify-center p-4">
        <AccountLoginModal
          onSuccess={handleLoginSuccess}
          onClose={() => {
            window.location.href = resolveAccountReturnUrl();
          }}
        />
      </div>
    );
  }

  const displayName = profile?.fullName || user.fullName || "Customer";
  const resolvedProfile: CustomerProfileData = profile || {
    fullName: displayName,
    phone: user.phone,
    email: "",
    shippingAddress: "",
    city: "",
    state: "",
    pincode: "",
  };
  const openClaimsCount = disputes.filter(
    (d) => d.status !== "resolved" && d.status !== "rejected"
  ).length;
  const hasPlacedOrder = orders.some(
    (o) => o.orderStatus !== "cancelled" && o.orderStatus !== "pending_payment"
  );

  return (
    <>
      <AccountShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === "orders") {
            setOrderStatusFilter("all");
          }
          if (tab !== "order_detail") {
            setSelectedOrder(null);
          }
        }}
        displayName={displayName}
        phone={user.phone}
        hasOrders={orders.length > 0}
        openClaimsCount={openClaimsCount}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={(open) =>
          setMobileMenuOpen((prev) =>
            typeof open === "boolean" ? open : !prev
          )
        }
        onRequestLogout={() => setLogoutConfirmOpen(true)}
        onOpenCareDesk={() => openCareDesk("contact")}
        showVipBadge={activeTab === "order_detail"}
        showFooter={activeTab === "order_detail"}
      >
        {activeTab === "dashboard" && (
          <AccountDashboardView
            displayName={displayName}
            orders={orders}
            disputes={disputes}
            onNavigateTab={(tab, orderFilter) => {
              if (tab === "orders") {
                setOrderStatusFilter(orderFilter || "all");
              }
              setActiveTab(tab);
            }}
            onSelectOrder={(order) => {
              setSelectedOrder(order);
              setActiveTab("order_detail");
            }}
            onTrackOrder={(order) => {
              setTrackingCompact(false);
              setTrackingOrder(order);
            }}
            onOpenCareDesk={() => openCareDesk("contact")}
            onOpenAddOrderId={() => setAddOrderOpen(true)}
          />
        )}

        {activeTab === "orders" && (
          <AccountOrdersView
            orders={orders}
            phone={user.phone}
            loading={loadingData}
            statusFilter={orderStatusFilter}
            onStatusFilterChange={setOrderStatusFilter}
            onSelectOrder={(order) => {
              setSelectedOrder(order);
              setActiveTab("order_detail");
            }}
            onTrackOrder={(order) => {
              setTrackingCompact(false);
              setTrackingOrder(order);
            }}
            onCancelOrderDesktop={(order) => setCancellingOrder(order)}
            onCancelOrderInline={handleInlineCancelOrder}
            onOpenCareDesk={() => openCareDesk("contact")}
            onOpenAddOrderId={() => setAddOrderOpen(true)}
          />
        )}

        {activeTab === "order_detail" && selectedOrder && (
          <OrderDetailsView
            order={selectedOrder}
            onBackToOrders={() => {
              setSelectedOrder(null);
              setActiveTab("orders");
            }}
            onTrackOrder={(order) => {
              setTrackingCompact(true);
              setTrackingOrder(order);
            }}
            onOpenOrderSupport={(order) => openCareDesk("contact", order.id)}
          />
        )}

        {activeTab === "claims" && (
          <AccountClaimsView
            orders={orders}
            disputes={disputes}
            userPhone={user.phone}
            userName={displayName}
            onClaimSubmitted={() => fetchCustomerData(user.phone)}
            onOpenCareDesk={() => openCareDesk("contact")}
          />
        )}

        {activeTab === "warranty" && (
          <AccountWarrantyCareView
            hasPlacedOrder={hasPlacedOrder}
            onOpenCareDesk={(tab) => openCareDesk(tab || "contact")}
          />
        )}

        {activeTab === "profile" && (
          <AccountProfileView
            profile={resolvedProfile}
            onSaveProfile={handleSaveProfile}
          />
        )}
      </AccountShell>

      {/* Modals */}
      <ShipmentTrackingView
        order={trackingOrder}
        isOpen={Boolean(trackingOrder)}
        compactTimelineOnly={trackingCompact}
        onClose={() => {
          setTrackingOrder(null);
          setTrackingCompact(false);
        }}
      />

      <AddOrderIdModal
        isOpen={addOrderOpen}
        onClose={() => setAddOrderOpen(false)}
        onOrderLinked={handleOrderLinked}
      />

      <CareDeskModal
        isOpen={careDeskOpen}
        initialTab={careDeskTab}
        onClose={() => setCareDeskOpen(false)}
        phone={user.phone}
        fullName={displayName}
        email={resolvedProfile.email}
        orders={orders}
        defaultOrderId={careDeskOrderId}
      />

      <CancelOrderModal
        order={cancellingOrder}
        isOpen={Boolean(cancellingOrder)}
        customerPhone={user.phone}
        onClose={() => setCancellingOrder(null)}
        onOrderCancelled={handleOrderCancelled}
      />

      <LogoutConfirmModal
        isOpen={logoutConfirmOpen}
        onStaySignedIn={() => setLogoutConfirmOpen(false)}
        onConfirmLogout={handleConfirmLogout}
      />
    </>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
          <div className="size-8 border-2 border-[#0066cc] border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
