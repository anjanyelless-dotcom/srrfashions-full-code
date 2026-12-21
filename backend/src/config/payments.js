function methods() {
  const base = process.env.CASHFREE_BASE_URL?.trim().replace(/\/+$/, "");
  const sandbox = base === "https://sandbox.cashfree.com";
  const configured = !!(
    base &&
    process.env.CASHFREE_CLIENT_ID?.trim() &&
    process.env.CASHFREE_CLIENT_SECRET?.trim()
  );
  const demo =
    process.env.SRR_LOCAL_DEMO === "1" && base === "http://127.0.0.1:3000/mock";
  const blocked =
    process.env.LIVE_PAYMENT_TEST_MODE === "true" && !sandbox && !demo;
  return {
    cashfree_enabled: configured && !blocked,
    manual_upi_enabled:
      process.env.ENABLE_MANUAL_UPI === "true" && !!process.env.UPI_ID?.trim(),
    cashfree_mode: demo
      ? "demo"
      : !configured || blocked
        ? null
        : sandbox
          ? "sandbox"
          : "production",
    demo_mode: demo,
  };
}
module.exports = methods;
