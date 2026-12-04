const accessToken = async (req, res, next) => {
  try {
    const consumerKey = process.env.SAFARICOM_CONSUMER_KEY;
    const consumerSecret = process.env.SAFARICOM_CONSUMER_SECRET;

    // Validate M-Pesa configuration
    if (!consumerKey || !consumerSecret) {
      console.error("M-Pesa credentials are missing");

      return res.status(500).json({
        success: false,
        message: "M-Pesa configuration is incomplete"
      });
    }

    // Safaricom sandbox OAuth endpoint
    const url =
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

    // Generate Basic Authentication credentials
    const auth = Buffer.from(
      `${consumerKey}:${consumerSecret}`
    ).toString("base64");

    // Request Safaricom access token
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: "application/json"
      },
      signal: AbortSignal.timeout(10000)
    });

    // Check Safaricom API response
    if (!response.ok) {
  const errorData = await response.json().catch(() => ({}));

  console.error("Safaricom OAuth failed:", {
    httpStatus: response.status,
    errorCode: errorData.errorCode || errorData.error || null,
    errorMessage:
      errorData.errorMessage ||
      errorData.error_description ||
      errorData.message ||
      "No error details returned"
  });

  return res.status(502).json({
    success: false,
    message: "Unable to authenticate with Safaricom"
  });
}

    const data = await response.json();

    // Verify access token exists
    if (!data.access_token) {
      console.error("Safaricom returned no access token");

      return res.status(502).json({
        success: false,
        message: "Invalid response from Safaricom"
      });
    }

    // Attach access token to the request
    req.safaricom_access_token = data.access_token;

    // Continue to the M-Pesa controller
    return next();

  } catch (error) {
    console.error("M-Pesa access token error:", error.message);

    return res.status(502).json({
      success: false,
      message: "Unable to connect to M-Pesa authentication service"
    });
  }
};

module.exports = {
  accessToken
};