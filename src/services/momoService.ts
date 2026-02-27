import { randomUUID } from "crypto";
import { env } from "../config/env";

const MOMO_BASE_URL = "https://sandbox.momodeveloper.mtn.com";

// ─── Token cache (simple in-memory, valid for 1 hour) ───────────────────────

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getAccessToken(): Promise<string> {
    const now = Date.now();
    if (cachedToken && now < tokenExpiresAt - 30_000) {
        return cachedToken;
    }

    const credentials = Buffer.from(
        `${env.MOMO_API_USER}:${env.MOMO_API_KEY}`
    ).toString("base64");

    const response = await fetch(
        `${MOMO_BASE_URL}/collection/token/`,
        {
            method: "POST",
            headers: {
                Authorization: `Basic ${credentials}`,
                "Ocp-Apim-Subscription-Key": env.MOMO_PRIMARY_KEY,
                "Content-Length": "0",
            },
        }
    );

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`MoMo token error ${response.status}: ${text}`);
    }

    const data = (await response.json()) as {
        access_token: string;
        expires_in: number;
    };

    cachedToken = data.access_token;
    // expires_in is in seconds
    tokenExpiresAt = now + data.expires_in * 1000;

    return cachedToken;
}

// ─── Request to Pay ──────────────────────────────────────────────────────────

export type RequestToPayInput = {
    /** MTN number in international format, no '+', e.g. 250700000000 */
    phoneNumber: string;
    /** Amount in RWF (integer) */
    amount: number;
    /** Short description shown to the payer */
    payerMessage?: string;
    /** Note for the payee */
    payeeNote?: string;
};

/**
 * Sends a Request-to-Pay push notification to the payer's phone.
 * Returns the referenceId (UUID) used to track the payment.
 */
export async function requestToPay(input: RequestToPayInput): Promise<string> {
    const token = await getAccessToken();
    const referenceId = randomUUID();

    const response = await fetch(
        `${MOMO_BASE_URL}/collection/v1_0/requesttopay`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "X-Reference-Id": referenceId,
                "X-Target-Environment": "sandbox",
                "Ocp-Apim-Subscription-Key": env.MOMO_PRIMARY_KEY,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                amount: String(input.amount),
                currency: "EUR", // sandbox only accepts EUR
                externalId: referenceId,
                payer: {
                    partyIdType: "MSISDN",
                    partyId: input.phoneNumber,
                },
                payerMessage: input.payerMessage ?? "Parking payment",
                payeeNote: input.payeeNote ?? "E-Parking",
            }),
        }
    );

    if (response.status !== 202) {
        const text = await response.text();
        throw new Error(`MoMo requestToPay error ${response.status}: ${text}`);
    }

    return referenceId;
}

// ─── Payment Status ──────────────────────────────────────────────────────────

export type MoMoPaymentStatus = "PENDING" | "SUCCESSFUL" | "FAILED";

/**
 * Polls MoMo for the current payment status of a referenceId.
 */
export async function getPaymentStatus(referenceId: string): Promise<MoMoPaymentStatus> {
    const token = await getAccessToken();

    const response = await fetch(
        `${MOMO_BASE_URL}/collection/v1_0/requesttopay/${referenceId}`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                "X-Target-Environment": "sandbox",
                "Ocp-Apim-Subscription-Key": env.MOMO_PRIMARY_KEY,
            },
        }
    );

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`MoMo getPaymentStatus error ${response.status}: ${text}`);
    }

    const data = (await response.json()) as { status: string };

    const raw = data.status.toUpperCase();
    if (raw === "SUCCESSFUL") return "SUCCESSFUL";
    if (raw === "FAILED") return "FAILED";
    return "PENDING";
}
