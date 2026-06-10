import {
  NextRequest,
  NextResponse
} from "next/server";

import axios from "axios";
import crypto from "crypto";

function generateToken(
  data: Record<string, any>,
  password: string
) {

  const tokenData: Record<string, any> = {
    ...data,
    Password: password,
  };

  const sortedKeys =
    Object.keys(tokenData).sort();

  const concatenated =
    sortedKeys
      .map(key => String(tokenData[key]))
      .join("");

  return crypto
    .createHash("sha256")
    .update(concatenated)
    .digest("hex");

}

export async function POST(
  req: NextRequest
) {

  try {

    const body =
      await req.formData();

    const amount =
      Number(body.get("amount"));

    const orderId =
      String(body.get("order_id"));

    console.log(
      "InSales POST:",
      {
        amount,
        orderId,
      }
    );

    const TERMINAL_KEY =
      process.env.TERMINAL_KEY!;

    const PASSWORD =
      process.env.TERMINAL_PASSWORD!;

    const NOTIFICATION_URL =
      process.env.NOTIFICATION_URL!;

    const SITE_URL =
      process.env.NEXT_PUBLIC_SITE_URL!;

    if (
      !TERMINAL_KEY ||
      !PASSWORD ||
      !NOTIFICATION_URL ||
      !SITE_URL
    ) {

      return NextResponse.json({
        success: false,
        error:
          "ENV variables are missing",
      });

    }

    const paymentData = {
      TerminalKey: TERMINAL_KEY,
      Amount: amount * 100,
      OrderId: orderId,
      NotificationURL:
        NOTIFICATION_URL,
    };

    const Token = generateToken(
      paymentData,
      PASSWORD
    );

    console.log(
      "PAYMENT DATA:",
      paymentData
    );

    console.log(
      "TOKEN:",
      Token
    );

    const response = await axios.post(
      "https://securepay.tinkoff.ru/v2/Init",
      {
        ...paymentData,
        Token,
      }
    );

    console.log(
      "TBANK RESPONSE:",
      response.data
    );

    if (!response.data.Success) {

      return NextResponse.json({
        success: false,
        tbank: response.data,
      });

    }

    fetch(
      `${SITE_URL}/api/check-payment?paymentId=${response.data.PaymentId}&orderId=${orderId}`,
      {
        method: "GET",
      }
    ).catch(error => {

      console.error(
        "CHECK PAYMENT START ERROR:",
        error
      );

    });

    return new Response(
`
<html>

<head>

<meta
http-equiv="refresh"
content="0; url=${response.data.PaymentURL}"
/>

</head>

<body>

<script>

window.location.href =
"${response.data.PaymentURL}";

</script>

<p>
Redirecting to payment...
</p>

</body>

</html>
`,
      {
        headers: {
          "Content-Type":
            "text/html",
        },
      }
    );

  } catch (error: any) {

    console.error(
      "PAY ERROR:",
      error?.response?.data ||
      error
    );

    return NextResponse.json({
      success: false,
      error:
        error?.response?.data ||
        error.message,
    });

  }

}