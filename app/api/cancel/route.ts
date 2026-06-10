import { NextRequest, NextResponse } from "next/server";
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

  const sortedKeys = Object.keys(tokenData).sort();

  const concatenated = sortedKeys
    .map((key) => String(tokenData[key]))
    .join("");

  return crypto
    .createHash("sha256")
    .update(concatenated)
    .digest("hex");
}

export async function POST(req: NextRequest) {
  try {

    const body = await req.json();

    const TERMINAL_KEY =
      process.env.TERMINAL_KEY!;

    const PASSWORD =
      process.env.TERMINAL_PASSWORD!;

    const data = {
      TerminalKey: TERMINAL_KEY,
      PaymentId: body.paymentId,
    };

    const Token = generateToken(
      data,
      PASSWORD
    );

    const response = await axios.post(
      "https://securepay.tinkoff.ru/v2/Cancel",
      {
        ...data,
        Token,
      }
    );

    console.log(
      "CANCEL RESPONSE:",
      response.data
    );

    return NextResponse.json(
      response.data
    );

  } catch (error: any) {

    console.error(error);

    return NextResponse.json({
      success: false,
      error: error.message,
    });
  }
}