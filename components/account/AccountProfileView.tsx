"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import {
  ACCOUNT_ASSET_PREFIX,
  CustomerProfileData,
  SavedAddress,
  SavedAddressLabel,
} from "@/components/account/accountTypes";

interface AccountProfileViewProps {
  profile: CustomerProfileData;
  onSaveProfile: (updated: CustomerProfileData) => Promise<void>;
}

const ADDRESS_LABELS: SavedAddressLabel[] = ["Home", "Work", "Other"];

function getNormalizedAddresses(profile: CustomerProfileData): SavedAddress[] {
  if (Array.isArray(profile.savedAddresses) && profile.savedAddresses.length > 0) {
    const hasDefault = profile.savedAddresses.some((a) => a.isDefault);
    return profile.savedAddresses.map((addr, idx) => ({
      ...addr,
      label: ADDRESS_LABELS.includes(addr.label) ? addr.label : "Home",
      isDefault: hasDefault ? addr.isDefault : idx === 0,
    }));
  }

  if (profile.shippingAddress || profile.city || profile.pincode) {
    const cleanPhone = profile.phone.startsWith("+")
      ? profile.phone
      : `+91 ${profile.phone}`;
    const validAltPhone =
      profile.altPhone && profile.altPhone.trim().toLowerCase() !== "n/a"
        ? profile.altPhone
        : "";
    return [
      {
        id: "addr-default",
        label: "Home",
        fullName: profile.fullName || "Customer",
        phone: validAltPhone || cleanPhone,
        addressLine1: profile.shippingAddress || "",
        addressLine2: profile.addressLine2 || "",
        city: profile.city || "",
        state: profile.state || "",
        pincode: profile.pincode || "",
        isDefault: true,
      },
    ];
  }

  return [];
}

export default function AccountProfileView({
  profile,
  onSaveProfile,
}: AccountProfileViewProps) {
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toastText, setToastText] = useState("");
  const [errorText, setErrorText] = useState("");

  const savedAddresses = useMemo(
    () => getNormalizedAddresses(profile),
    [profile]
  );

  const [profileForm, setProfileForm] = useState({
    fullName: profile.fullName || "",
    email: profile.email || "",
    companyName: profile.companyName || "",
    gstNumber: profile.gstNumber || "",
  });

  const formattedPhone = profile.phone.startsWith("+")
    ? profile.phone
    : `+91 ${profile.phone}`;

  const [addressForm, setAddressForm] = useState<{
    label: SavedAddressLabel;
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2: string;
    pincode: string;
    city: string;
    state: string;
    isDefault: boolean;
  }>({
    label: "Home",
    fullName: profile.fullName || "",
    phone: formattedPhone,
    addressLine1: "",
    addressLine2: "",
    pincode: "",
    city: "",
    state: "",
    isDefault: false,
  });

  useEffect(() => {
    setProfileForm({
      fullName: profile.fullName || "",
      email: profile.email || "",
      companyName: profile.companyName || "",
      gstNumber: profile.gstNumber || "",
    });
  }, [profile]);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(""), 3200);
  };

  const persistAddressList = async (nextList: SavedAddress[], toastMsg: string) => {
    const normalized =
      nextList.length > 0 && !nextList.some((a) => a.isDefault)
        ? nextList.map((a, idx) => ({ ...a, isDefault: idx === 0 }))
        : nextList;

    const defaultAddr = normalized.find((a) => a.isDefault) || normalized[0];
    const combinedDefaultAddress = defaultAddr
      ? [defaultAddr.addressLine1, defaultAddr.addressLine2]
          .filter(Boolean)
          .join(", ")
      : "";

    await onSaveProfile({
      ...profile,
      shippingAddress: combinedDefaultAddress,
      addressLine2: defaultAddr?.addressLine2 || "",
      city: defaultAddr?.city || "",
      state: defaultAddr?.state || "",
      pincode: defaultAddr?.pincode || "",
      altPhone: defaultAddr?.phone || profile.altPhone || "",
      savedAddresses: normalized,
    });
    showToast(toastMsg);
  };

  const handleSaveAccountDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorText("");
    try {
      await onSaveProfile({
        ...profile,
        fullName: profileForm.fullName.trim() || profile.fullName,
        email: profileForm.email.trim(),
        companyName: profileForm.companyName.trim(),
        gstNumber: profileForm.gstNumber.trim(),
        savedAddresses,
      });
      setEditProfileOpen(false);
      showToast("Profile details saved");
    } catch (err: unknown) {
      setErrorText(
        err instanceof Error ? err.message : "Could not save profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorText("");
    try {
      const cleanEntry: SavedAddress = {
        id:
          editingAddressId ||
          `addr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        label: addressForm.label,
        fullName: addressForm.fullName.trim() || profile.fullName || "Customer",
        phone: addressForm.phone.trim() || formattedPhone,
        addressLine1: addressForm.addressLine1.trim(),
        addressLine2: addressForm.addressLine2.trim(),
        city: addressForm.city.trim(),
        state: addressForm.state.trim(),
        pincode: addressForm.pincode.trim(),
        isDefault: savedAddresses.length === 0 ? true : addressForm.isDefault,
      };

      const baseList = editingAddressId
        ? savedAddresses.map((addr) =>
            addr.id === editingAddressId ? cleanEntry : addr
          )
        : [...savedAddresses, cleanEntry];

      const nextList = cleanEntry.isDefault
        ? baseList.map((addr) => ({
            ...addr,
            isDefault: addr.id === cleanEntry.id,
          }))
        : baseList;

      await persistAddressList(nextList, "Delivery address saved");
      setAddressModalOpen(false);
    } catch (err: unknown) {
      setErrorText(
        err instanceof Error ? err.message : "Could not save delivery address."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefaultAddress = async (targetId: string) => {
    setSaving(true);
    try {
      const nextList = savedAddresses.map((addr) => ({
        ...addr,
        isDefault: addr.id === targetId,
      }));
      await persistAddressList(nextList, "Default address updated");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async (targetId: string) => {
    if (savedAddresses.length <= 1) return;
    setSaving(true);
    try {
      const nextList = savedAddresses.filter((addr) => addr.id !== targetId);
      await persistAddressList(nextList, "Delivery address removed");
    } finally {
      setSaving(false);
    }
  };

  const openAddAddress = () => {
    setEditingAddressId(null);
    const hasHome = savedAddresses.some((a) => a.label === "Home");
    setAddressForm({
      label: hasHome ? "Work" : "Home",
      fullName: profile.fullName || "",
      phone: formattedPhone,
      addressLine1: "",
      addressLine2: "",
      pincode: "",
      city: "",
      state: "",
      isDefault: savedAddresses.length === 0,
    });
    setErrorText("");
    setAddressModalOpen(true);
  };

  const openEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddressForm({
      label: addr.label || "Home",
      fullName: addr.fullName || profile.fullName || "",
      phone: addr.phone || formattedPhone,
      addressLine1: addr.addressLine1 || "",
      addressLine2: addr.addressLine2 || "",
      pincode: addr.pincode || "",
      city: addr.city || "",
      state: addr.state || "",
      isDefault: addr.isDefault,
    });
    setErrorText("");
    setAddressModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-[16px] md:gap-[20px] w-full">
      {/* Page Heading */}
      <div className="flex flex-col gap-[6px]">
        <h1 className="font-montserrat font-bold text-[23px] md:text-[30px] leading-tight text-[#0f172a]">
          Profile
        </h1>
        <p className="font-open-sans text-[13px] md:text-[14px] text-[#526176]">
          <span className="md:hidden">Manage contact and delivery details.</span>
          <span className="hidden md:inline">
            Manage your contact details and saved delivery addresses.
          </span>
        </p>
      </div>

      {/* Inline Saved Banner */}
      {toastText && (
        <div className="bg-[#ecfdf5] border border-[#a7f3d0] rounded-[10px] px-[14px] py-[10px] flex items-center gap-[8px] text-[#065f46] font-open-sans font-bold text-[13px]">
          <CheckCircle2 className="size-[16px] shrink-0 text-[#059669]" />
          <span>{toastText}</span>
        </div>
      )}

      {/* Account Details Card */}
      <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[16px] md:p-[24px] flex flex-col gap-[18px]">
        <div className="flex items-center justify-between gap-[12px]">
          <h2 className="font-montserrat font-bold text-[17px] md:text-[18px] text-[#0f172a]">
            Account details
          </h2>
          <button
            type="button"
            onClick={() => {
              setErrorText("");
              setEditProfileOpen(true);
            }}
            className="bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[12px] py-[8px] font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer transition-colors"
          >
            Edit profile
          </button>
        </div>

        <div className="flex flex-col gap-[5px]">
          <span className="font-open-sans font-bold text-[12px] text-[#526176]">
            Full name
          </span>
          <span className="font-open-sans text-[14px] text-[#0f172a]">
            {profile.fullName || "Customer"}
          </span>
        </div>

        <div className="flex flex-col gap-[5px]">
          <span className="font-open-sans font-bold text-[12px] text-[#526176]">
            Mobile number
          </span>
          <div className="flex items-center gap-[8px]">
            <span className="font-open-sans text-[14px] text-[#0f172a]">
              {formattedPhone}
            </span>
            <span className="bg-[#dcfce7] px-[7px] py-[3px] rounded-[6px] font-open-sans font-bold text-[11px] text-[#166534]">
              Verified
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-[5px]">
          <span className="font-open-sans font-bold text-[12px] text-[#526176]">
            Email address
          </span>
          <span className="font-open-sans text-[14px] text-[#0f172a] break-all">
            {profile.email || "Not added yet"}
          </span>
        </div>

        {((profile.companyName && profile.companyName !== "N/A") ||
          (profile.gstNumber && profile.gstNumber !== "N/A")) && (
          <div className="pt-[10px] border-t border-[#f1f5f9] grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            {profile.companyName && profile.companyName !== "N/A" && (
              <div className="flex flex-col gap-[3px]">
                <span className="font-open-sans font-bold text-[12px] text-[#526176]">
                  Business name
                </span>
                <span className="font-open-sans text-[14px] text-[#0f172a]">
                  {profile.companyName}
                </span>
              </div>
            )}
            {profile.gstNumber && profile.gstNumber !== "N/A" && (
              <div className="flex flex-col gap-[3px]">
                <span className="font-open-sans font-bold text-[12px] text-[#526176]">
                  GSTIN
                </span>
                <span className="font-open-sans text-[14px] text-[#0f172a]">
                  {profile.gstNumber}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delivery Addresses Card */}
      <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[16px] md:p-[24px] flex flex-col gap-[16px]">
        <div className="flex items-center justify-between gap-[12px]">
          <h2 className="font-montserrat font-bold text-[17px] md:text-[18px] text-[#0f172a]">
            Delivery address{savedAddresses.length > 1 ? "es" : ""}
          </h2>
          <button
            type="button"
            onClick={openAddAddress}
            className="hidden md:flex bg-[#0066cc] hover:bg-[#0052b3] rounded-[8px] px-[12px] py-[8px] font-open-sans font-bold text-[13px] text-white cursor-pointer transition-colors"
          >
            + Add address
          </button>
        </div>

        {savedAddresses.length > 0 ? (
          <div className="flex flex-col gap-[12px]">
            {savedAddresses.map((addr) => (
              <div
                key={addr.id}
                className="border border-[#e2e8f0] rounded-[12px] p-[14px] md:p-[16px] flex flex-col gap-[6px] bg-white"
              >
                <div className="flex items-center justify-between gap-[10px]">
                  <div className="flex items-center gap-[10px] flex-wrap">
                    <span className="font-montserrat font-bold text-[15px] md:text-[16px] text-[#0f172a]">
                      {addr.label}
                    </span>
                    {addr.isDefault && (
                      <span className="bg-[#dbeafe] px-[10px] py-[3px] rounded-[6px] font-open-sans font-bold text-[11px] leading-[16px] text-[#1d4ed8]">
                        Default address
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-[8px] shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditAddress(addr)}
                      aria-label={`Edit ${addr.label} address`}
                      className="size-[34px] bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] flex items-center justify-center text-[#0066cc] cursor-pointer transition-colors"
                    >
                      <img
                        src={`${ACCOUNT_ASSET_PREFIX}/6142c.svg`}
                        alt=""
                        className="size-[14px] block shrink-0"
                      />
                    </button>

                    {savedAddresses.length > 1 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label={`Remove ${addr.label} address`}
                        className="size-[34px] bg-white border border-[#e2e8f0] hover:border-rose-300 hover:bg-rose-50/40 rounded-[8px] flex items-center justify-center text-[#dc2626] cursor-pointer transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="size-[15px]" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-[2px] text-[13px] md:text-[14px] pt-[2px]">
                  <p className="leading-[20px]">
                    <span className="font-bold text-[#0f172a]">
                      {addr.fullName}
                    </span>
                    {addr.phone && addr.phone.trim().toLowerCase() !== "n/a" ? (
                      <span className="font-normal text-[#64748b] ml-[8px]">
                        {addr.phone}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[#64748b] leading-[20px]">
                    {[addr.addressLine1, addr.addressLine2]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  {(addr.city || addr.state || addr.pincode) && (
                    <p className="text-[#64748b] leading-[20px]">
                      {[addr.city, addr.state].filter(Boolean).join(", ")}
                      {addr.pincode ? ` \u2013 ${addr.pincode}` : ""}
                    </p>
                  )}
                </div>

                {!addr.isDefault && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSetDefaultAddress(addr.id)}
                    className="mt-[8px] w-full bg-white border border-[#e2e8f0] hover:border-[#0066cc] hover:bg-[#f8fbff] rounded-[8px] min-h-[38px] font-open-sans font-bold text-[12px] text-[#0066cc] cursor-pointer transition-colors disabled:opacity-50"
                  >
                    Select as default
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="py-[12px] flex flex-col items-start gap-[10px]">
            <p className="font-open-sans text-[13px] text-[#526176]">
              No default delivery address saved yet.
            </p>
            <button
              type="button"
              onClick={openAddAddress}
              className="bg-[#0066cc] hover:bg-[#0052b3] rounded-[8px] px-[14px] py-[9px] font-open-sans font-bold text-[13px] text-white cursor-pointer transition-colors"
            >
              + Add address
            </button>
          </div>
        )}
      </div>

      {/* Mobile Bottom + Add address CTA */}
      <button
        type="button"
        onClick={openAddAddress}
        className="md:hidden w-full bg-[#0068c9] hover:bg-[#0057ab] text-white rounded-[10px] min-h-[46px] font-open-sans font-bold text-[14px] cursor-pointer transition-colors"
      >
        + Add address
      </button>

      {/* Edit Profile Modal / Mobile Screen */}
      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-[#f5f7fa] md:bg-slate-900/50 md:backdrop-blur-xs md:p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveAccountDetails}
            className="w-full max-w-[580px] md:my-auto bg-white md:border md:border-[#e2e8f0] md:rounded-[16px] md:p-[24px] p-[16px] md:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col gap-[16px]"
          >
            <div className="md:hidden">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="flex items-center min-h-[40px] font-open-sans font-bold text-[14px] text-[#0066cc] cursor-pointer"
              >
                ‹  Back
              </button>
            </div>

            <div className="flex items-start justify-between gap-[12px]">
              <div className="flex flex-col gap-[4px]">
                <h2 className="font-montserrat font-bold text-[23px] md:text-[26px] text-[#0f172a]">
                  Edit profile
                </h2>
                <p className="font-open-sans text-[13px] text-[#526176]">
                  Update your name, email, and optional business details for
                  invoices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="hidden md:flex size-[32px] items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/d011a.svg`}
                  alt="Close"
                  className="size-[28px] block"
                />
              </button>
            </div>

            {errorText && (
              <p className="bg-rose-50 border border-rose-200 rounded-[8px] px-[12px] py-[8px] text-[12px] text-rose-700 font-open-sans font-bold">
                {errorText}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
              <div className="flex flex-col gap-[6px]">
                <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.fullName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, fullName: e.target.value })
                  }
                  className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[11px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                />
              </div>

              <div className="flex flex-col gap-[6px]">
                <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                  Email address
                </label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, email: e.target.value })
                  }
                  placeholder="Enter your email address"
                  className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[11px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-[6px]">
              <div className="flex items-center gap-[8px]">
                <span className="font-open-sans font-bold text-[12px] text-[#526176]">
                  Registered mobile number
                </span>
                <span className="bg-[#dcfce7] px-[7px] py-[3px] rounded-[6px] font-open-sans font-bold text-[11px] text-[#166534]">
                  Verified
                </span>
              </div>
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[9px] p-[11px] font-open-sans text-[14px] text-[#526176]">
                {formattedPhone}
              </div>
              <p className="font-open-sans text-[12px] text-[#526176]">
                Your registered number is used to sign in.
              </p>
            </div>

            {/* Business Details Optional Box */}
            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-[16px] flex flex-col gap-[12px]">
              <div className="flex items-center gap-[8px]">
                <h3 className="font-montserrat font-bold text-[16px] text-[#0f172a]">
                  Business details
                </h3>
                <span className="bg-[#ecf0f5] px-[7px] py-[3px] rounded-[5px] font-open-sans font-bold text-[11px] text-[#526176]">
                  Optional
                </span>
              </div>
              <p className="font-open-sans text-[13px] text-[#526176]">
                Add these details if you need a business invoice.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                <div className="flex flex-col gap-[6px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    Business name
                  </label>
                  <input
                    type="text"
                    value={profileForm.companyName}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        companyName: e.target.value,
                      })
                    }
                    placeholder="Enter registered business name"
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] font-open-sans text-[14px] text-[#0f172a] placeholder:text-[#64748b] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[6px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    GSTIN
                  </label>
                  <input
                    type="text"
                    value={profileForm.gstNumber}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        gstNumber: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="Enter GSTIN"
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] font-open-sans text-[14px] text-[#0f172a] placeholder:text-[#64748b] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-[10px] pt-[6px] border-t border-[#e2e8f0]">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="bg-white border border-[#e2e8f0] rounded-[9px] px-[14px] py-[9px] min-h-[40px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[9px] px-[16px] py-[9px] min-h-[40px] font-open-sans font-bold text-[13px] cursor-pointer disabled:opacity-60 transition-colors"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Delivery Address Modal / Mobile Screen */}
      {addressModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-[#f5f7fa] md:bg-slate-900/50 md:backdrop-blur-xs md:p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddressModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveAddress}
            className="w-full max-w-[600px] md:my-auto bg-white md:border md:border-[#e2e8f0] md:rounded-[16px] md:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden flex flex-col"
          >
            <div className="bg-[#f8fafc] p-[16px] md:p-[22px] flex items-start justify-between gap-[12px] border-b border-[#f1f5f9]">
              <div className="flex flex-col gap-[6px]">
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  className="md:hidden self-start font-open-sans font-bold text-[14px] text-[#0066cc] mb-[4px] cursor-pointer"
                >
                  ‹  Back
                </button>
                <h2 className="font-montserrat font-bold text-[22px] text-[#0f172a]">
                  {editingAddressId
                    ? "Edit delivery address"
                    : "Add delivery address"}
                </h2>
                <p className="font-open-sans text-[13px] text-[#526176]">
                  {editingAddressId
                    ? "Update your saved delivery destination."
                    : "Save an address as Home, Work, or Other for future orders."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddressModalOpen(false)}
                className="hidden md:flex size-[32px] items-center justify-center rounded-full hover:bg-slate-200/70 cursor-pointer shrink-0"
              >
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/d011a.svg`}
                  alt="Close"
                  className="size-[28px] block"
                />
              </button>
            </div>

            <div className="p-[16px] md:p-[22px] flex flex-col gap-[12px]">
              {errorText && (
                <p className="bg-rose-50 border border-rose-200 rounded-[8px] px-[12px] py-[8px] text-[12px] text-rose-700 font-open-sans font-bold">
                  {errorText}
                </p>
              )}

              {/* Save address as: Home / Work / Other */}
              <div className="flex flex-col gap-[6px]">
                <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                  Save address as
                </label>
                <div className="flex items-center gap-[8px]">
                  {ADDRESS_LABELS.map((lbl) => {
                    const active = addressForm.label === lbl;
                    return (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() =>
                          setAddressForm({ ...addressForm, label: lbl })
                        }
                        className={`px-[14px] py-[7px] rounded-[8px] border font-open-sans font-bold text-[13px] cursor-pointer transition-colors ${
                          active
                            ? "bg-[#eff6ff] border-[#0066cc] text-[#0066cc]"
                            : "bg-white border-[#e2e8f0] text-[#526176] hover:border-slate-300"
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.fullName}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        fullName: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    Mobile number
                  </label>
                  <input
                    type="text"
                    value={addressForm.phone}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        phone: e.target.value,
                      })
                    }
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-[14px]">
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    Address line 1
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.addressLine1}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        addressLine1: e.target.value,
                      })
                    }
                    placeholder="House / Flat / Street"
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    Address line 2 (optional)
                  </label>
                  <input
                    type="text"
                    value={addressForm.addressLine2}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        addressLine2: e.target.value,
                      })
                    }
                    placeholder="Area / Landmark"
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-[14px]">
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    PIN code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={addressForm.pincode}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                      })
                    }
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, city: e.target.value })
                    }
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-[5px]">
                  <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                    State
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, state: e.target.value })
                    }
                    className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[10px] font-open-sans text-[14px] text-[#0f172a] outline-none"
                  />
                </div>
              </div>

              {savedAddresses.length > 0 && (
                <label className="flex items-center gap-[8px] pt-[2px] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        isDefault: e.target.checked,
                      })
                    }
                    className="size-[16px] accent-[#0066cc] cursor-pointer"
                  />
                  <span className="font-open-sans text-[13px] text-[#334155]">
                    Make this my default delivery address
                  </span>
                </label>
              )}

              <div className="border-t border-[#e2e8f0] pt-[12px] mt-[4px] flex items-center justify-end gap-[8px]">
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  className="bg-white border border-[#e2e8f0] rounded-[9px] px-[12px] py-[8px] min-h-[38px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[9px] px-[14px] py-[8px] min-h-[38px] font-open-sans font-bold text-[13px] cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {saving ? "Saving..." : "Save address"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
