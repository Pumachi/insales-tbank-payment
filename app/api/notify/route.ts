import { NextRequest } from "next/server";
import axios from "axios";

export async function GET() {

  return new Response("OK", {
    status: 200,
  });

}

export async function POST(req: NextRequest) {

  try {

    const data = await req.json();

    console.log("=================================");
    console.log("TBANK WEBHOOK RECEIVED");
    console.log(data);
    console.log("=================================");

    const status = String(data.Status);
    const orderId = String(data.OrderId);

    console.log("STATUS:", status);
    console.log("ORDER ID:", orderId);

    if (
      status === "CONFIRMED" ||
      status === "AUTHORIZED"
    ) {

      const apiKey =
        process.env.INSALES_API_KEY!;

      const password =
        process.env.INSALES_API_PASSWORD!;

      const domain =
        process.env.INSALES_DOMAIN!;

      const url =
`https://${apiKey}:${password}@${domain}/admin/orders/${orderId}.json`;

      console.log("UPDATE URL:", url);

      const response = await axios.put(
        url,
        {
          order: {
            financial_status: "paid"
          }
        }
      );

      console.log(
        "ORDER UPDATED:",
        response.data
      );

    }

    return new Response("OK", {
      status: 200,
    });

  } catch (error: any) {

    console.error(
      "WEBHOOK ERROR:",
      error?.response?.data || error
    );

    return new Response("ERROR", {
      status: 500,
    });

  }

}