import { NextRequest } from "next/server";

import axios from "axios";
import crypto from "crypto";

function generateToken(
  data: Record<string, any>
) {

  const password =
    process.env.TERMINAL_PASSWORD!;

  const tokenData: Record<string, any> = {
    ...data,
    Password: password
  };

  const sortedKeys =
    Object.keys(tokenData).sort();

  const tokenString =
    sortedKeys
      .map(key => String(tokenData[key]))
      .join("");

  return crypto
    .createHash("sha256")
    .update(tokenString)
    .digest("hex");

}

async function updateOrderPaid(
  orderId: string
) {

  const apiKey =
    process.env.INSALES_API_KEY!;

  const password =
    process.env.INSALES_API_PASSWORD!;

  const domain =
    process.env.INSALES_DOMAIN!;

  const url =
`https://${apiKey}:${password}@${domain}/admin/orders/${orderId}.json`;

  await axios.put(
    url,
    {
      order: {
        financial_status: "paid"
      }
    }
  );

  console.log(
    "ORDER PAID:",
    orderId
  );

}

export async function GET(
  req: NextRequest
) {

  try {

    const searchParams =
      req.nextUrl.searchParams;

    const paymentId =
      searchParams.get("paymentId");

    const orderId =
      searchParams.get("orderId");

    if (
      !paymentId ||
      !orderId
    ) {

      return Response.json({
        success: false,
        error: "NO_PARAMS"
      });

    }

    const TerminalKey =
      process.env.TERMINAL_KEY!;

    const token = generateToken({
      TerminalKey,
      PaymentId: paymentId
    });

    // 100 * 2 сек = 200 секунд
    for (
      let attempt = 1;
      attempt <= 100;
      attempt++
    ) {

      console.log(
        `CHECK ATTEMPT ${attempt}`
      );

      const response =
        await axios.post(
          "https://securepay.tinkoff.ru/v2/GetState",
          {
            TerminalKey,
            PaymentId: paymentId,
            Token: token
          }
        );

      console.log(
        "GET STATE:",
        response.data
      );

      const status =
        response.data.Status;

      if (
        status === "CONFIRMED" ||
        status === "AUTHORIZED"
      ) {

        await updateOrderPaid(
          orderId
        );

        return Response.json({
          success: true,
          paid: true,
          status
        });

      }

      await new Promise(resolve =>
        setTimeout(resolve, 2000)
      );

    }

    console.log(
      "PAYMENT TIMEOUT:",
      paymentId
    );

    return Response.json({
      success: true,
      paid: false,
      status: "TIMEOUT"
    });

  } catch (error: any) {

    console.error(
      "CHECK PAYMENT ERROR:",
      error?.response?.data ||
      error
    );

    return Response.json({
      success: false,
      error:
        error?.response?.data ||
        error.message,
    });

  }
// 
}