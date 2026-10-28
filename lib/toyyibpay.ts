import crypto from "crypto";

export interface CreateToyyibPayBillParams {
  invoiceId: string;
  invoiceNumber: number;
  formattedInvoiceNumber?: string;
  amount: number; // in MYR, e.g., 100.00
  clientName: string;
  clientEmail?: string | null;
  clientPhone?: string | null;
  host: string;
}

export interface ToyyibPayBillResult {
  success: boolean;
  billCode?: string;
  checkoutUrl?: string;
  error?: string;
}

export interface ToyyibPayTransaction {
  billpaymentStatus: string; // '1' = Success, '2' = Pending, '3' = Failed
  billCode: string;
  billExternalReferenceNo: string;
  billpaymentAmount: string;
  billpaymentDate: string;
  billPaymentChannel: string;
  billpaymentInvoiceNo: string;
}

export function getToyyibPayConfig() {
  const userSecretKey =
    process.env.TOYYIBPAY_USER_SECRET_KEY || "ga575gjk-c6k1-iqh7-5fp3-mxfac1i1atsm";
  const categoryCode = process.env.TOYYIBPAY_CATEGORY_CODE || "mlez5eea";
  let baseUrl = process.env.TOYYIBPAY_BASE_URL || "https://dev.toyyibpay.com/";
  if (!baseUrl.endsWith("/")) {
    baseUrl += "/";
  }

  return {
    userSecretKey,
    categoryCode,
    baseUrl,
  };
}

/**
 * Creates a bill on ToyyibPay Sandbox / Production
 */
export async function createToyyibPayBill(
  params: CreateToyyibPayBillParams
): Promise<ToyyibPayBillResult> {
  const { userSecretKey, categoryCode, baseUrl } = getToyyibPayConfig();

  const amountInCents = Math.round(params.amount * 100);
  if (amountInCents <= 0) {
    return { success: false, error: "Invalid bill amount." };
  }

  // Ensure clean protocol on host
  const protocol = params.host.startsWith("http")
    ? ""
    : params.host.includes("localhost")
    ? "http://"
    : "https://";
  const origin = `${protocol}${params.host}`.replace(/\/+$/, "");

  const returnUrl = `${origin}/portal/invoices/${params.invoiceId}/payment-return`;
  const callbackUrl = `${origin}/api/payments/toyyibpay/callback`;

  const displayInvoiceNo =
    params.formattedInvoiceNumber || `INV-${params.invoiceNumber}`;

  const body = new URLSearchParams();
  body.append("userSecretKey", userSecretKey);
  body.append("categoryCode", categoryCode);
  // billName is displayed as bill title on ToyyibPay (Max 30 chars)
  body.append("billName", displayInvoiceNo);
  // billDescription is displayed below title (Max 100 chars)
  body.append("billDescription", `PsycheSync Consultation Bill ${displayInvoiceNo}`);
  body.append("billPriceSetting", "1"); // fixed amount
  body.append("billPayorInfo", "1"); // 1 = Required & pre-filled from API payload
  body.append("billAmount", amountInCents.toString());
  body.append("billReturnUrl", returnUrl);
  body.append("billCallbackUrl", callbackUrl);
  body.append("billExternalReferenceNo", params.invoiceId);
  body.append("billTo", params.clientName.trim() || "Valued Client");
  body.append("billEmail", params.clientEmail?.trim() || "billing@psychesync.clinic");
  body.append("billPhone", params.clientPhone?.trim() || "0123456789");
  body.append("billSplitPayment", "0");
  body.append("billPaymentChannel", "0"); // 0 = Both FPX and Credit/Debit Card
  body.append("billContentEmail", "Thank you for settling your healthcare invoice with PsycheSync.");
  body.append("billChargeToCustomer", "1"); // 1 = Merchant/Company absorbs processing fees

  try {
    const res = await fetch(`${baseUrl}index.php/api/createBill`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      console.error("Non-JSON response from ToyyibPay createBill:", text);
      return { success: false, error: "Invalid gateway response." };
    }

    if (Array.isArray(data) && data.length > 0 && data[0].BillCode) {
      const billCode = data[0].BillCode;
      return {
        success: true,
        billCode,
        checkoutUrl: `${baseUrl}${billCode}`,
      };
    }

    if (data.status === "error" || data.msg) {
      return {
        success: false,
        error: data.msg || "Failed to generate checkout bill.",
      };
    }

    return {
      success: false,
      error: "Unexpected response structure from gateway.",
    };
  } catch (err: unknown) {
    console.error("Exception creating ToyyibPay bill:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to connect to gateway.",
    };
  }
}

/**
 * Queries transactions for a bill from ToyyibPay
 */
export async function getToyyibPayTransactions(
  billCode: string
): Promise<ToyyibPayTransaction[] | null> {
  const { userSecretKey, baseUrl } = getToyyibPayConfig();

  const body = new URLSearchParams();
  body.append("billCode", billCode);
  body.append("userSecretKey", userSecretKey);

  try {
    const res = await fetch(`${baseUrl}index.php/api/getBillTransactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const text = await res.text();
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data as ToyyibPayTransaction[];
    }
    return null;
  } catch (err) {
    console.error("Error fetching ToyyibPay transactions:", err);
    return null;
  }
}

/**
 * Validates MD5 checksum if provided by ToyyibPay callback
 */
export function verifyToyyibPayChecksum(
  billCode: string,
  statusId: string,
  amount: string,
  providedChecksum: string
): boolean {
  const { userSecretKey } = getToyyibPayConfig();
  const rawString = `${userSecretKey}${billCode}${statusId}${amount}`;
  const computedHash = crypto.createHash("md5").update(rawString).digest("hex");
  return computedHash.toLowerCase() === providedChecksum.toLowerCase();
}
