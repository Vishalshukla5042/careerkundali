exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return { statusCode: 401, body: JSON.stringify({ error: "Razorpay keys not configured on server." }) };
  }

  try {
    const { amount, currency = "INR", receipt } = JSON.parse(event.body || "{}");
    if (!amount || Number(amount) < 100) {
      return { statusCode: 400, body: JSON.stringify({ error: "Amount must be at least 100 paise." }) };
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${auth}`
      },
      body: JSON.stringify({
        amount: Number(amount),
        currency,
        receipt: receipt || `ck_${Date.now()}`
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return { statusCode: response.status, body: JSON.stringify({ error: data.error?.description || "Order creation failed" }) };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: data.id,
        amount: data.amount,
        currency: data.currency,
        key_id: keyId
      })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server error creating order." }) };
  }
};
