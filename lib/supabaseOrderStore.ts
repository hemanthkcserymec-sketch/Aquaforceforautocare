import { IOrderStore, PromecOrder } from "./orderStore";
import { getSupabase } from "./supabase";

export class SupabaseOrderStore implements IOrderStore {
  private fallbackStore: IOrderStore;

  constructor(fallbackStore: IOrderStore) {
    this.fallbackStore = fallbackStore;
  }

  private mapRowToOrder(row: any): PromecOrder {
    if (row.raw_order) {
      return {
        ...row.raw_order,
        orderStatus: row.order_status || row.raw_order.orderStatus,
        updatedAt: row.updated_at || row.raw_order.updatedAt,
      };
    }
    return {
      id: row.id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      idempotencyKey: row.idempotency_key,
      orderStatus: row.order_status,
      customer: row.customer || {},
      items: row.items || [],
      pricing: row.pricing || {},
      payment: row.payment || {},
      fulfillment: row.fulfillment || {},
      cancellation: row.cancellation,
      refund: row.refund,
      processedWebhookEvents: row.processed_webhook_events || [],
    };
  }

  private mapOrderToRow(order: PromecOrder) {
    const cleanPhone = (order.customer.phone || "").replace(/\D/g, "").slice(-10);
    return {
      id: order.id,
      created_at: order.createdAt,
      updated_at: order.updatedAt,
      order_status: order.orderStatus,
      customer_phone: cleanPhone,
      customer_name: order.customer.fullName,
      customer_email: order.customer.email,
      customer_city: order.customer.city,
      customer_state: order.customer.state,
      customer_pincode: order.customer.pincode,
      customer: order.customer,
      items: order.items,
      pricing: order.pricing,
      payment: order.payment,
      fulfillment: order.fulfillment,
      cancellation: order.cancellation || null,
      refund: order.refund || null,
      idempotency_key: order.idempotencyKey || null,
      processed_webhook_events: order.processedWebhookEvents || [],
      raw_order: order,
    };
  }

  async createOrder(order: PromecOrder): Promise<PromecOrder> {
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.createOrder(order);

    try {
      const row = this.mapOrderToRow(order);
      const { data, error } = await supabase
        .from("promec_orders")
        .upsert(row, { onConflict: "id" })
        .select()
        .single();

      if (error) {
        console.error("[SupabaseOrderStore] createOrder error:", error);
        return this.fallbackStore.createOrder(order);
      }
      return this.mapRowToOrder(data);
    } catch (err) {
      console.error("[SupabaseOrderStore] createOrder exception:", err);
      return this.fallbackStore.createOrder(order);
    }
  }

  async getOrderById(orderId: string): Promise<PromecOrder | null> {
    if (!orderId || orderId.startsWith("SEQ-LOCK::")) return null;
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.getOrderById(orderId);

    try {
      const { data, error } = await supabase
        .from("promec_orders")
        .select("*")
        .eq("id", orderId)
        .not("id", "like", "SEQ-LOCK::%")
        .maybeSingle();

      if (data) return this.mapRowToOrder(data);

      // Also resolve by sequential invoice number, payment.invoiceNumber, or razorpayInvoiceId
      const { data: byInvoice } = await supabase
        .from("promec_orders")
        .select("*")
        .or(
          `raw_order->>invoiceNumber.eq.${orderId},payment->>invoiceNumber.eq.${orderId},payment->>razorpayInvoiceId.eq.${orderId}`
        )
        .not("id", "like", "SEQ-LOCK::%")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (byInvoice) return this.mapRowToOrder(byInvoice);

      if (error || !data) {
        return this.fallbackStore.getOrderById(orderId);
      }
      return null;
    } catch (err) {
      console.error("[SupabaseOrderStore] getOrderById exception:", err);
      return this.fallbackStore.getOrderById(orderId);
    }
  }

  async getOrderByRazorpayOrderId(rzpOrderId: string): Promise<PromecOrder | null> {
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.getOrderByRazorpayOrderId(rzpOrderId);

    try {
      const { data, error } = await supabase
        .from("promec_orders")
        .select("*")
        .eq("payment->>razorpayOrderId", rzpOrderId)
        .maybeSingle();

      if (error || !data) {
        return this.fallbackStore.getOrderByRazorpayOrderId(rzpOrderId);
      }
      return this.mapRowToOrder(data);
    } catch (err) {
      console.error("[SupabaseOrderStore] getOrderByRazorpayOrderId exception:", err);
      return this.fallbackStore.getOrderByRazorpayOrderId(rzpOrderId);
    }
  }

  async getByIdempotencyKey(key: string): Promise<PromecOrder | null> {
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.getByIdempotencyKey(key);

    try {
      const { data, error } = await supabase
        .from("promec_orders")
        .select("*")
        .eq("idempotency_key", key)
        .maybeSingle();

      if (error || !data) {
        return this.fallbackStore.getByIdempotencyKey(key);
      }
      return this.mapRowToOrder(data);
    } catch (err) {
      console.error("[SupabaseOrderStore] getByIdempotencyKey exception:", err);
      return this.fallbackStore.getByIdempotencyKey(key);
    }
  }

  async updateOrder(orderId: string, patch: Partial<PromecOrder>): Promise<PromecOrder | null> {
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.updateOrder(orderId, patch);

    try {
      const current = await this.getOrderById(orderId);
      if (!current) {
        return this.fallbackStore.updateOrder(orderId, patch);
      }

      const merged: PromecOrder = {
        ...current,
        ...patch,
        customer: {
          ...current.customer,
          ...(patch.customer || {}),
        },
        payment: {
          ...current.payment,
          ...(patch.payment || {}),
        },
        fulfillment: {
          ...current.fulfillment,
          ...(patch.fulfillment || {}),
        },
        updatedAt: new Date().toISOString(),
      };

      const row = this.mapOrderToRow(merged);
      const { data, error } = await supabase
        .from("promec_orders")
        .update(row)
        .eq("id", current.id)
        .select()
        .single();

      if (error) {
        console.error("[SupabaseOrderStore] updateOrder error:", error);
        return this.fallbackStore.updateOrder(current.id, patch);
      }

      // Also mirror to fallback for consistency
      this.fallbackStore.updateOrder(current.id, patch).catch(() => {});

      return this.mapRowToOrder(data);
    } catch (err) {
      console.error("[SupabaseOrderStore] updateOrder exception:", err);
      return this.fallbackStore.updateOrder(orderId, patch);
    }
  }

  private buildLockRow(id: string, extraRaw: Record<string, any> = {}) {
    const now = new Date().toISOString();
    return {
      id,
      created_at: now,
      updated_at: now,
      order_status: "sequence_lock",
      customer_phone: "0000000000",
      customer_name: "SYSTEM FULFILLMENT LOCK",
      customer_email: "",
      customer_city: "",
      customer_state: "",
      customer_pincode: "",
      customer: {},
      items: [],
      pricing: {},
      payment: {},
      fulfillment: {},
      cancellation: null,
      refund: null,
      idempotency_key: null,
      processed_webhook_events: [],
      raw_order: {
        id,
        createdAt: now,
        updatedAt: now,
        orderStatus: "sequence_lock",
        ...extraRaw,
      },
    };
  }

  private async acquireAtomicLease(
    lockId: string,
    staleMs: number,
    options: { force?: boolean; preserveIfSynced?: boolean; extraRaw?: Record<string, any> } = {}
  ): Promise<boolean> {
    const supabase = getSupabase();
    if (!supabase) return true;

    const { error: insertErr } = await supabase
      .from("promec_orders")
      .insert(this.buildLockRow(lockId, options.extraRaw));

    if (!insertErr) {
      return true;
    }

    if (insertErr.code !== "23505") {
      console.warn(`[SupabaseOrderStore] Lock insert warning (${lockId}):`, insertErr.message);
      return false;
    }

    const { data: existingLock } = await supabase
      .from("promec_orders")
      .select("id, updated_at, raw_order")
      .eq("id", lockId)
      .maybeSingle();

    if (!existingLock) {
      return false;
    }

    if (options.preserveIfSynced && existingLock.raw_order?.synced === true) {
      return false;
    }

    const ageMs = Date.now() - new Date(existingLock.updated_at).getTime();
    const isStale = !Number.isFinite(ageMs) || ageMs >= staleMs;
    if (!options.force && !isStale) {
      return false;
    }

    const { data: deletedRows } = await supabase
      .from("promec_orders")
      .delete()
      .eq("id", lockId)
      .eq("updated_at", existingLock.updated_at)
      .select("id");

    if (!deletedRows || deletedRows.length === 0) {
      return false;
    }

    const { error: retryErr } = await supabase
      .from("promec_orders")
      .insert(this.buildLockRow(lockId, options.extraRaw));

    return !retryErr;
  }

  private async releaseAtomicLease(lockId: string): Promise<void> {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.from("promec_orders").delete().eq("id", lockId);
  }

  async claimFulfillmentLock(orderId: string, force?: boolean): Promise<boolean> {
    const order = await this.getOrderById(orderId);
    if (!order) return false;

    const hasEmail = Boolean(order.customer?.email?.includes("@"));
    const smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    const whatsappConfigured = Boolean(process.env.AISENSY_API_KEY && order.customer?.phone);
    const missingCritical =
      !order.fulfillment.waybill ||
      !order.fulfillment.googleSheetSynced ||
      (whatsappConfigured && !order.fulfillment.whatsappSent) ||
      (hasEmail && smtpConfigured && (!order.fulfillment.invoiceEmailSent || !order.fulfillment.emailSent));

    if (!force && order.fulfillment.status === "completed" && !missingCritical) {
      return false;
    }

    if (!force && order.fulfillment.status === "processing") {
      const startedAt = order.fulfillment.fulfillmentStartedAt
        ? new Date(order.fulfillment.fulfillmentStartedAt).getTime()
        : 0;
      const isStale = !startedAt || Date.now() - startedAt > 90000;
      if (!isStale) {
        return false;
      }
    }

    const supabase = getSupabase();
    if (!supabase) {
      return this.fallbackStore.claimFulfillmentLock(order.id, force);
    }

    const acquired = await this.acquireAtomicLease(`SEQ-LOCK::FULFILL::${order.id}`, 90000, {
      force,
      extraRaw: { targetOrderId: order.id, status: "processing" },
    });
    if (!acquired) {
      return false;
    }

    await this.updateOrder(order.id, {
      fulfillment: {
        ...order.fulfillment,
        status: "processing",
        fulfillmentStartedAt: new Date().toISOString(),
      },
    });
    return true;
  }

  async claimSheetSyncLock(orderId: string): Promise<boolean> {
    const order = await this.getOrderById(orderId);
    if (!order || order.fulfillment?.googleSheetSynced) {
      return false;
    }

    const supabase = getSupabase();
    if (!supabase) {
      return this.fallbackStore.claimSheetSyncLock(order.id);
    }

    return this.acquireAtomicLease(`SEQ-LOCK::SHEET::${order.id}`, 60000, {
      preserveIfSynced: true,
      extraRaw: { targetOrderId: order.id, synced: false },
    });
  }

  async markSheetSyncResult(
    orderId: string,
    success: boolean,
    details?: Partial<PromecOrder["fulfillment"]>
  ): Promise<void> {
    const order = await this.getOrderById(orderId);
    const resolvedId = order?.id || orderId;
    const lockId = `SEQ-LOCK::SHEET::${resolvedId}`;
    const supabase = getSupabase();

    if (!supabase) {
      await this.fallbackStore.markSheetSyncResult(resolvedId, success, details);
      return;
    }

    if (success) {
      await supabase
        .from("promec_orders")
        .upsert(
          this.buildLockRow(lockId, { targetOrderId: resolvedId, synced: true }),
          { onConflict: "id" }
        );
      if (order) {
        await this.updateOrder(resolvedId, {
          fulfillment: {
            ...order.fulfillment,
            ...(details || {}),
            googleSheetSynced: true,
          },
        });
      }
    } else {
      await this.releaseAtomicLease(lockId);
    }
  }

  async claimDelhiveryLock(orderId: string): Promise<boolean> {
    const order = await this.getOrderById(orderId);
    if (!order || order.fulfillment?.waybill) {
      return false;
    }

    const supabase = getSupabase();
    if (!supabase) {
      return this.fallbackStore.claimDelhiveryLock(order.id);
    }

    return this.acquireAtomicLease(`SEQ-LOCK::DELHIVERY::${order.id}`, 60000, {
      preserveIfSynced: true,
      extraRaw: { targetOrderId: order.id, synced: false },
    });
  }

  async markDelhiveryResult(
    orderId: string,
    success: boolean,
    details?: Partial<PromecOrder["fulfillment"]>
  ): Promise<void> {
    const order = await this.getOrderById(orderId);
    const resolvedId = order?.id || orderId;
    const lockId = `SEQ-LOCK::DELHIVERY::${resolvedId}`;
    const supabase = getSupabase();

    if (!supabase) {
      await this.fallbackStore.markDelhiveryResult(resolvedId, success, details);
      return;
    }

    if (success && details?.waybill) {
      await supabase
        .from("promec_orders")
        .upsert(
          this.buildLockRow(lockId, {
            targetOrderId: resolvedId,
            synced: true,
            waybill: details.waybill,
          }),
          { onConflict: "id" }
        );
      if (order) {
        await this.updateOrder(resolvedId, {
          fulfillment: {
            ...order.fulfillment,
            ...details,
          },
        });
      }
    } else {
      await this.releaseAtomicLease(lockId);
    }
  }

  async claimChannelLock(orderId: string, channel: string): Promise<boolean> {
    const supabase = getSupabase();
    if (!supabase) {
      return this.fallbackStore.claimChannelLock(orderId, channel);
    }
    const cleanChannel = channel.replace(/[^a-zA-Z0-9_-]/g, "_").toUpperCase();
    return this.acquireAtomicLease(`SEQ-LOCK::CH::${cleanChannel}::${orderId}`, 60000, {
      preserveIfSynced: true,
      extraRaw: { targetOrderId: orderId, channel: cleanChannel, synced: false },
    });
  }

  async markChannelResult(orderId: string, channel: string, success: boolean): Promise<void> {
    const cleanChannel = channel.replace(/[^a-zA-Z0-9_-]/g, "_").toUpperCase();
    const lockId = `SEQ-LOCK::CH::${cleanChannel}::${orderId}`;
    const supabase = getSupabase();
    if (!supabase) {
      await this.fallbackStore.markChannelResult(orderId, channel, success);
      return;
    }
    if (success) {
      await supabase
        .from("promec_orders")
        .upsert(
          this.buildLockRow(lockId, { targetOrderId: orderId, channel: cleanChannel, synced: true }),
          { onConflict: "id" }
        );
    } else {
      await this.releaseAtomicLease(lockId);
    }
  }

  async completeFulfillment(
    orderId: string,
    details: Partial<PromecOrder["fulfillment"]>
  ): Promise<void> {
    const order = await this.getOrderById(orderId);
    const resolvedId = order?.id || orderId;
    try {
      if (!order) return;
      await this.updateOrder(resolvedId, {
        orderStatus: "confirmed",
        fulfillment: {
          ...order.fulfillment,
          ...details,
          status: details.status || "completed",
          fulfillmentCompletedAt: new Date().toISOString(),
        },
      });
    } finally {
      await this.releaseAtomicLease(`SEQ-LOCK::FULFILL::${resolvedId}`);
    }
  }

  async failFulfillment(orderId: string, error: string): Promise<void> {
    const order = await this.getOrderById(orderId);
    const resolvedId = order?.id || orderId;
    try {
      if (!order) return;
      await this.updateOrder(resolvedId, {
        fulfillment: {
          ...order.fulfillment,
          status: "failed",
          error,
        },
      });
    } finally {
      await this.releaseAtomicLease(`SEQ-LOCK::FULFILL::${resolvedId}`);
    }
  }

  async recordWebhookEvent(orderId: string, eventId: string): Promise<boolean> {
    const order = await this.getOrderById(orderId);
    if (!order) return false;

    if (order.processedWebhookEvents?.includes(eventId)) {
      return false;
    }

    const supabase = getSupabase();
    if (supabase) {
      const safeEvt = eventId.replace(/[^a-zA-Z0-9:_-]/g, "_").slice(0, 120);
      const evtLockId = `SEQ-LOCK::WH::${order.id}::${safeEvt}`;
      const { error: insertErr } = await supabase
        .from("promec_orders")
        .insert(this.buildLockRow(evtLockId, { targetOrderId: order.id, eventId, synced: true }));

      if (insertErr?.code === "23505") {
        return false;
      }
    }

    const updatedEvents = [...(order.processedWebhookEvents || []), eventId];
    await this.updateOrder(order.id, {
      processedWebhookEvents: updatedEvents,
    });
    return true;
  }

  async getOrdersByPhone(phone: string): Promise<PromecOrder[]> {
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.getOrdersByPhone(phone);

    try {
      const cleanPhone = phone.replace(/\D/g, "").slice(-10);
      const { data, error } = await supabase
        .from("promec_orders")
        .select("*")
        .or(`customer_phone.eq.${cleanPhone},customer->>altPhone.eq.${cleanPhone},customer->>phone.eq.${cleanPhone}`)
        .not("id", "like", "SEQ-LOCK::%")
        .order("created_at", { ascending: false });

      if (error || !data || data.length === 0) {
        return this.fallbackStore.getOrdersByPhone(phone);
      }
      return data
        .map((row) => this.mapRowToOrder(row))
        .filter((o) => !o.id.startsWith("SEQ-LOCK::") && o.orderStatus !== "sequence_lock");
    } catch (err) {
      console.error("[SupabaseOrderStore] getOrdersByPhone exception:", err);
      return this.fallbackStore.getOrdersByPhone(phone);
    }
  }

  async getAllOrders(): Promise<PromecOrder[]> {
    const supabase = getSupabase();
    if (!supabase) return this.fallbackStore.getAllOrders();

    try {
      const { data, error } = await supabase
        .from("promec_orders")
        .select("*")
        .not("id", "like", "SEQ-LOCK::%")
        .order("created_at", { ascending: false });

      if (error || !data || data.length === 0) {
        return this.fallbackStore.getAllOrders();
      }
      return data
        .map((row) => this.mapRowToOrder(row))
        .filter((o) => !o.id.startsWith("SEQ-LOCK::") && o.orderStatus !== "sequence_lock");
    } catch (err) {
      console.error("[SupabaseOrderStore] getAllOrders exception:", err);
      return this.fallbackStore.getAllOrders();
    }
  }
}
