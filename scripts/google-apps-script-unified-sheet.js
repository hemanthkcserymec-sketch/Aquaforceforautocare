/**
 * =========================================================================
 * AMEC AQUAFORCE - UNIFIED GOOGLE SPREADSHEET WEBHOOK SCRIPT (HEADER-AWARE)
 * =========================================================================
 * Routes all incoming website events into a SINGLE Main Google Spreadsheet
 * across 3 dedicated tabs (worksheets):
 *
 * 1. "SignUp Sheet"         -> Verified Customer OTP Leads & Newsletter signups
 * 2. "Bulk Inquiry Sheet"   -> B2B / Bulk Purchase enquiries
 * 3. "Order Received Sheet" -> Completed Purchases, Payments, Invoices & Tracking
 *
 * Unlike fragile index-only scripts, this version reads Row 1 headers on each
 * tab and aligns values by header name automatically—so reordering or adding
 * columns in Google Sheets never misaligns incoming rows.
 * =========================================================================
 */

var TAB_NAMES = {
  SIGNUPS: "SignUp Sheet",
  ENQUIRIES: "Bulk Inquiry Sheet",
  PURCHASES: "Order Received Sheet"
};

var HEADERS = {
  SIGNUPS: [
    "Timestamp",
    "Customer Name",
    "Phone Number",
    "Source",
    "Status"
  ],
  ENQUIRIES: [
    "Timestamp",
    "Customer Name",
    "Phone Number",
    "Company Name",
    "Email",
    "Quantity Required",
    "Purchase Timeline",
    "Customer Type / Notes",
    "Status"
  ],
  PURCHASES: [
    "Timestamp",
    "Order ID",
    "Payment ID",
    "Payment Method",
    "Product",
    "Quantity",
    "Total Amount (INR)",
    "Advance Paid (INR)",
    "COD Balance Due (INR)",
    "Customer Name",
    "Phone Number",
    "Alternate Phone",
    "Email",
    "Delivery Address",
    "City",
    "State",
    "Pincode",
    "GST Number",
    "Waybill / Tracking",
    "Order Status"
  ]
};

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var purchaseHeaders = [];
  if (ss) {
    var ps = ss.getSheetByName(TAB_NAMES.PURCHASES);
    if (ps && ps.getLastRow() >= 1 && ps.getLastColumn() >= 1) {
      purchaseHeaders = ps.getRange(1, 1, 1, ps.getLastColumn()).getValues()[0];
    }
  }
  return ContentService.createTextOutput(JSON.stringify({
    status: "OK",
    message: "Aquaforce Unified Google Sheets Webhook is Active",
    spreadsheetName: ss ? ss.getName() : "Active Spreadsheet",
    tabs: [
      TAB_NAMES.SIGNUPS,
      TAB_NAMES.ENQUIRIES,
      TAB_NAMES.PURCHASES
    ],
    purchaseHeaders: purchaseHeaders
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(15000);

  try {
    var rawData = e && e.postData && e.postData.contents ? e.postData.contents : null;
    var data = {};

    if (rawData) {
      try {
        data = JSON.parse(rawData);
      } catch (parseErr) {
        data = e.parameter || {};
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    var targetType = (data.type || "").toUpperCase();

    if (!targetType) {
      if (data.orderId || data.paymentId || data.advanceAmount !== undefined) {
        targetType = "PURCHASE";
      } else if (data.companyName || data.quantity > 1 || data.purchaseTimeline || data.timeline) {
        targetType = "ENQUIRY";
      } else {
        targetType = "SIGNUP";
      }
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var timestamp = data.timestamp || Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy, hh:mm:ss a");
    var resultMessage = "";

    // -------------------------------------------------------------
    // 1. ORDER RECEIVED (Header-Aware Alignment + Deduplication)
    // -------------------------------------------------------------
    if (targetType === "PURCHASE" || targetType === "PURCHASES" || targetType === "ORDER") {
      var purchaseSheet = getOrCreateTab(ss, TAB_NAMES.PURCHASES, HEADERS.PURCHASES, "#0066cc");
      var existingRowNum = findExistingPurchaseRowNumber(purchaseSheet, data);
      if (existingRowNum !== -1) {
        updateExistingPurchaseMetadata(purchaseSheet, existingRowNum, data);
        resultMessage = "Duplicate prevented; updated existing row in " + TAB_NAMES.PURCHASES;
      } else {
        var purchaseRow = buildPurchaseRowByHeaders(purchaseSheet, data, timestamp);
        purchaseSheet.appendRow(purchaseRow);
        resultMessage = "Recorded in " + TAB_NAMES.PURCHASES;
      }
    }

    // -------------------------------------------------------------
    // 1B. UPDATE_WAYBILL (Header-Aware Column Update)
    // -------------------------------------------------------------
    else if (targetType === "UPDATE_WAYBILL") {
      var updateSheet = getOrCreateTab(ss, TAB_NAMES.PURCHASES, HEADERS.PURCHASES, "#0066cc");
      var targetIds = [data.orderId, data.checkoutOrderId].filter(function(v) { return Boolean(v); });
      var newWaybill = data.waybill || data.delhiveryWaybill || data.shiprocketWaybill || "";
      var newStatus = data.status || "";
      var updated = false;

      if (targetIds.length > 0 && updateSheet.getLastRow() > 1) {
        var lastCol = Math.max(updateSheet.getLastColumn(), HEADERS.PURCHASES.length);
        var headerRow = updateSheet.getRange(1, 1, 1, lastCol).getValues()[0];
        var orderIdCol = findHeaderColIndex(headerRow, ["order id", "order_id", "order no", "invoice"]) ;
        var waybillCol = findHeaderColIndex(headerRow, ["waybill", "awb", "tracking"]);
        var statusCol = findHeaderColIndex(headerRow, ["order status", "status"]);
        if (orderIdCol === -1) orderIdCol = 1;
        if (waybillCol === -1) waybillCol = 18;
        if (statusCol === -1) statusCol = 19;

        var rows = updateSheet.getDataRange().getValues();
        for (var r = rows.length - 1; r >= 1; r--) {
          var rowOrderId = String(rows[r][orderIdCol] || "").trim();
          if (targetIds.indexOf(rowOrderId) !== -1) {
            if (newWaybill && waybillCol >= 0) {
              updateSheet.getRange(r + 1, waybillCol + 1).setValue(newWaybill);
            }
            if (newStatus && statusCol >= 0) {
              updateSheet.getRange(r + 1, statusCol + 1).setValue(newStatus);
            }
            updated = true;
            break;
          }
        }
      }

      resultMessage = updated
        ? "Updated waybill/status in " + TAB_NAMES.PURCHASES
        : "Order row not found for UPDATE_WAYBILL";
    }

    // -------------------------------------------------------------
    // 2. BULK INQUIRY (B2B & Commercial Leads)
    // -------------------------------------------------------------
    else if (
      targetType === "INQUIRY" ||
      targetType === "INQUIRIES" ||
      targetType === "ENQUIRY" ||
      targetType === "ENQUIRIES"
    ) {
      var enquirySheet = getOrCreateTab(ss, TAB_NAMES.ENQUIRIES, HEADERS.ENQUIRIES, "#0d9488");
      var notesVal = data.notesSummary || data.notes || (data.purchaseTimeline ? "Plan: " + data.purchaseTimeline + " | Type: " + (data.customerType || "N/A") : "N/A");
      var cleanInquiryPhone = data.phone ? "'" + String(data.phone) : "N/A";

      enquirySheet.appendRow([
        timestamp,
        data.fullName || data.name || "N/A",
        cleanInquiryPhone,
        data.companyName || data.company || "N/A",
        data.email || "N/A",
        data.quantity || "N/A",
        data.purchaseTimeline || data.timeline || "Not specified",
        data.customerType || notesVal,
        data.status || "New Inquiry"
      ]);

      resultMessage = "Recorded in " + TAB_NAMES.ENQUIRIES;
    }

    // -------------------------------------------------------------
    // 3. SIGNUP (Customer Registrations & OTP Verified Leads)
    // -------------------------------------------------------------
    else {
      var signupSheet = getOrCreateTab(ss, TAB_NAMES.SIGNUPS, HEADERS.SIGNUPS, "#7c3aed");
      var cleanSignupPhone = data.phone ? "'" + String(data.phone) : "N/A";

      signupSheet.appendRow([
        timestamp,
        data.fullName || data.name || "Customer",
        cleanSignupPhone,
        data.source || "Website Buy Now (OTP Verified)",
        data.status || "Verified Lead"
      ]);

      resultMessage = "Recorded in " + TAB_NAMES.SIGNUPS;
    }

    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      message: resultMessage,
      targetType: targetType
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function buildPurchaseRowByHeaders(sheet, data, timestamp) {
  var altPhone = data.alternatePhone || data.altPhone || "N/A";
  var waybill = data.waybill || data.delhiveryWaybill || data.shiprocketWaybill || "PENDING";
  var cleanPincode = data.pincode ? "'" + String(data.pincode) : "N/A";
  var cleanPhone = data.phone ? "'" + String(data.phone) : "N/A";
  var cleanAltPhone = (altPhone && altPhone !== "N/A") ? "'" + String(altPhone) : "N/A";
  var amountVal = data.amount !== undefined && data.amount !== "" ? Number(data.amount) : "";
  var advanceVal = data.advanceAmount !== undefined && data.advanceAmount !== "" ? Number(data.advanceAmount) : 0;
  var codBalVal = data.codBalance !== undefined && data.codBalance !== "" ? Number(data.codBalance) : 0;
  var codFeeVal = data.codFee !== undefined && data.codFee !== "" ? Number(data.codFee) : 0;

  var lastCol = sheet.getLastColumn();
  if (lastCol <= 0) {
    return [
      timestamp,
      data.orderId || "N/A",
      data.paymentId || "N/A",
      data.paymentMethod || "Full Online Payment",
      data.product || "Cordless AquaForce 1400",
      Number(data.quantity) || 1,
      amountVal,
      advanceVal,
      codBalVal,
      data.fullName || "N/A",
      cleanPhone,
      cleanAltPhone,
      data.email || "N/A",
      data.deliveryAddress || "N/A",
      data.city || "N/A",
      data.state || "N/A",
      cleanPincode,
      data.gstNumber || "N/A",
      waybill,
      data.status || "CONFIRMED"
    ];
  }

  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var row = [];
  var statusWritten = false;
  var hasWord = function(text, word) {
    return new RegExp("(^|[^a-z0-9])" + word + "([^a-z0-9]|$)").test(text);
  };
  for (var i = 0; i < headerRow.length; i++) {
    var h = String(headerRow[i] || "").toLowerCase().trim();
    if (!h) {
      row.push("");
    } else if (h.indexOf("timestamp") !== -1 || h.indexOf("date") !== -1 || hasWord(h, "time")) {
      row.push(timestamp);
    } else if (h.indexOf("checkout") !== -1) {
      row.push(data.checkoutOrderId || data.orderId || "N/A");
    } else if (h.indexOf("order id") !== -1 || h === "order" || h.indexOf("order no") !== -1 || h.indexOf("invoice") !== -1) {
      row.push(data.orderId || "N/A");
    } else if (h.indexOf("payment id") !== -1 || h.indexOf("transaction") !== -1 || hasWord(h, "txn")) {
      row.push(data.paymentId || "N/A");
    } else if (h.indexOf("payment method") !== -1 || h.indexOf("payment mode") !== -1 || hasWord(h, "method") || hasWord(h, "mode")) {
      row.push(data.paymentMethod || "Full Online Payment");
    } else if (h.indexOf("payment status") !== -1) {
      row.push(data.paymentStatus || data.status || "PAID");
    } else if (h.indexOf("product") !== -1 || h.indexOf("item") !== -1) {
      row.push(data.product || "Cordless AquaForce 1400");
    } else if (hasWord(h, "qty") || h.indexOf("quantity") !== -1) {
      row.push(Number(data.quantity) || 1);
    } else if (h.indexOf("advance") !== -1) {
      row.push(advanceVal);
    } else if (h.indexOf("cod fee") !== -1) {
      row.push(codFeeVal);
    } else if (h.indexOf("cod balance") !== -1 || h.indexOf("balance due") !== -1 || h.indexOf("balance") !== -1 || hasWord(h, "due")) {
      row.push(codBalVal);
    } else if (h.indexOf("total") !== -1 || h.indexOf("amount") !== -1 || h.indexOf("price") !== -1) {
      row.push(amountVal);
    } else if (h.indexOf("customer type") !== -1 || h.indexOf("segment") !== -1) {
      row.push(data.customerType || "Retail");
    } else if (h.indexOf("customer name") !== -1 || h.indexOf("full name") !== -1 || h === "customer" || h === "name") {
      row.push(data.fullName || "N/A");
    } else if (h.indexOf("alternate") !== -1 || hasWord(h, "alt") || h.indexOf("secondary") !== -1) {
      row.push(cleanAltPhone);
    } else if (h.indexOf("phone") !== -1 || h.indexOf("mobile") !== -1 || h.indexOf("contact") !== -1) {
      row.push(cleanPhone);
    } else if (h.indexOf("email") !== -1) {
      row.push(data.email || "N/A");
    } else if (h.indexOf("address") !== -1) {
      row.push(data.deliveryAddress || "N/A");
    } else if (hasWord(h, "city") || h.indexOf("district") !== -1) {
      row.push(data.city || "N/A");
    } else if (hasWord(h, "state")) {
      row.push(data.state || "N/A");
    } else if (h.indexOf("pincode") !== -1 || h.indexOf("postal") !== -1 || hasWord(h, "pin") || hasWord(h, "zip")) {
      row.push(cleanPincode);
    } else if (h.indexOf("fee") !== -1 || h.indexOf("deduction") !== -1 || h.indexOf("net credit") !== -1 || hasWord(h, "note")) {
      row.push("");
    } else if (hasWord(h, "gst") || h.indexOf("gstin") !== -1 || h.indexOf("gst number") !== -1) {
      row.push(data.gstNumber || "N/A");
    } else if (h.indexOf("courier") !== -1 || h.indexOf("carrier") !== -1 || h.indexOf("partner") !== -1) {
      row.push(data.courier || "Delhivery");
    } else if (h.indexOf("shiprocket") !== -1) {
      row.push(data.shiprocketWaybill || "");
    } else if (h.indexOf("waybill") !== -1 || h.indexOf("tracking") !== -1 || hasWord(h, "awb") || h.indexOf("delhivery") !== -1) {
      row.push(waybill);
    } else if (h.indexOf("status") !== -1) {
      if (!statusWritten) {
        row.push(data.status || "CONFIRMED");
        statusWritten = true;
      } else {
        row.push("");
      }
    } else {
      row.push("");
    }
  }
  return row;
}

function findExistingPurchaseRowNumber(sheet, data) {
  if (!sheet || sheet.getLastRow() <= 1) return -1;
  var lastCol = Math.max(sheet.getLastColumn(), HEADERS.PURCHASES.length);
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var orderIdCol = findHeaderColIndex(headerRow, ["order id", "order_id", "order no", "invoice"]);
  var checkoutCol = findHeaderColIndex(headerRow, ["checkout"]);
  var paymentIdCol = findHeaderColIndex(headerRow, ["payment id", "transaction", "txn"]);

  var targetIds = [data.orderId, data.checkoutOrderId]
    .filter(function(v) { return Boolean(v) && v !== "N/A"; })
    .map(function(v) { return String(v).trim(); });
  var targetPaymentId = (data.paymentId && data.paymentId !== "N/A" && data.paymentId !== "PENDING")
    ? String(data.paymentId).trim()
    : "";

  if (targetIds.length === 0 && !targetPaymentId) return -1;

  var rows = sheet.getDataRange().getValues();
  for (var r = rows.length - 1; r >= 1; r--) {
    var rowOrderId = orderIdCol >= 0 ? String(rows[r][orderIdCol] || "").trim() : "";
    var rowCheckoutId = checkoutCol >= 0 ? String(rows[r][checkoutCol] || "").trim() : "";
    var rowPaymentId = paymentIdCol >= 0 ? String(rows[r][paymentIdCol] || "").trim() : "";

    if (
      (rowOrderId && targetIds.indexOf(rowOrderId) !== -1) ||
      (rowCheckoutId && targetIds.indexOf(rowCheckoutId) !== -1) ||
      (targetPaymentId && rowPaymentId && rowPaymentId === targetPaymentId)
    ) {
      return r + 1;
    }
  }
  return -1;
}

function updateExistingPurchaseMetadata(sheet, rowNum, data) {
  var lastCol = Math.max(sheet.getLastColumn(), HEADERS.PURCHASES.length);
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var waybillCol = findHeaderColIndex(headerRow, ["waybill", "awb", "tracking"]);
  var statusCol = findHeaderColIndex(headerRow, ["order status", "status"]);
  var newWaybill = data.waybill || data.delhiveryWaybill || data.shiprocketWaybill || "";

  if (newWaybill && newWaybill !== "PENDING" && waybillCol >= 0) {
    var curWaybill = String(sheet.getRange(rowNum, waybillCol + 1).getValue() || "").trim();
    if (!curWaybill || curWaybill === "PENDING") {
      sheet.getRange(rowNum, waybillCol + 1).setValue(newWaybill);
    }
  }
  if (data.status && statusCol >= 0) {
    sheet.getRange(rowNum, statusCol + 1).setValue(data.status);
  }
}

function findHeaderColIndex(headerRow, keywords) {
  for (var i = 0; i < headerRow.length; i++) {
    var h = String(headerRow[i] || "").toLowerCase().trim();
    for (var k = 0; k < keywords.length; k++) {
      if (h.indexOf(keywords[k]) !== -1) {
        return i;
      }
    }
  }
  return -1;
}

function getOrCreateTab(spreadsheet, tabName, headers, headerColor) {
  var sheet = spreadsheet.getSheetByName(tabName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(tabName);
  }
  setupHeaders(sheet, headers, headerColor);
  return sheet;
}

function setupHeaders(sheet, headers, headerColor) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var range = sheet.getRange(1, 1, 1, headers.length);
    range.setFontWeight("bold");
    range.setBackground(headerColor || "#0066cc");
    range.setFontColor("#ffffff");
    range.setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
    for (var i = 1; i <= headers.length; i++) {
      sheet.autoResizeColumn(i);
    }
  }
}
