import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/env";
import { logger } from "@/lib/logger";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

function generatePayFastSignature(
  params: Record<string, string>,
  passphrase?: string
): string {
  const orderedKeys = Object.keys(params).filter((k) => k !== "signature");
  const queryParts = orderedKeys.map((key) => {
    const val = params[key] ?? "";
    return `${key}=${encodeURIComponent(val.trim()).replace(/%20/g, "+")}`;
  });

  if (passphrase && passphrase.trim().length > 0) {
    queryParts.push(
      `passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, "+")}`
    );
  }

  return crypto.createHash("md5").update(queryParts.join("&")).digest("hex");
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    const rawBody = await req.text();
    const formData = new URLSearchParams(rawBody);
    const payload: Record<string, string> = {};
    formData.forEach((value, key) => {
      payload[key] = value;
    });

    const env = getServerEnv();
    const receivedSignature = payload.signature;
    const expectedSignature = generatePayFastSignature(
      payload,
      env.PAYFAST_PASSPHRASE
    );

    if (!receivedSignature || receivedSignature !== expectedSignature) {
      logger.error({
        event: "payfast_itn_invalid_signature",
        duration_ms: Date.now() - startedAt,
      });
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    if (
      env.PAYFAST_MERCHANT_ID &&
      payload.merchant_id !== env.PAYFAST_MERCHANT_ID
    ) {
      return NextResponse.json({ error: "Merchant mismatch" }, { status: 400 });
    }

    const pfPaymentId = payload.pf_payment_id;
    const learnerId = payload.custom_str1;
    const tier =
      payload.custom_str2 === "pro_annual" ? "pro_annual" : "pro_monthly";
    const paymentStatus = payload.payment_status;
    const amountZar = Number(payload.amount_gross || "0");

    if (!pfPaymentId || !learnerId) {
      return NextResponse.json(
        { error: "Missing pf_payment_id or learner_id" },
        { status: 400 }
      );
    }

    const admin = createAdminSupabaseClient();

    // Idempotent insert
    const { data: existingTx } = await admin
      .from("payment_transactions")
      .select("id")
      .eq("pf_payment_id", pfPaymentId)
      .maybeSingle();

    if (existingTx) {
      return NextResponse.json({ status: "already_processed" }, { status: 200 });
    }

    await admin.from("payment_transactions").insert({
      pf_payment_id: pfPaymentId,
      learner_id: learnerId,
      tier,
      amount_zar: amountZar > 0 ? amountZar : tier === "pro_annual" ? 790 : 79,
      payment_status: paymentStatus,
      raw_payload: payload,
    });

    if (paymentStatus === "COMPLETE") {
      await admin
        .from("profiles")
        .update({ subscription_tier: tier })
        .eq("id", learnerId);
    }

    logger.info({
      event: "payfast_itn_processed",
      userId: learnerId,
      duration_ms: Date.now() - startedAt,
      metadata: { pfPaymentId, tier, paymentStatus },
    });

    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (err) {
    logger.error({
      event: "payfast_itn_error",
      duration_ms: Date.now() - startedAt,
      error: err instanceof Error ? err.message : "Unknown PayFast error",
    });
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
