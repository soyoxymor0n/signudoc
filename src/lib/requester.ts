// Local patch: the person an app sends for.
//
// Envelopes made through the API belong to the account of the API key, so
// signers would otherwise be told that account's owner asked them to sign,
// and to write there with questions about a document that person has never
// read. An app can name the real requester in the envelope's metadata
// (requester_name, requester_email). Signers are then shown that person, and
// replies and questions go to them. The audit trail still records the account
// that sent the envelope, and its notices still go to that account.

import { queryOne, type DbExecutor } from "./db/connection.ts";

export type Requester = { email: string; name: string };

const EMAIL = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[^\s@<>"',;]{2,24}$/;

export function requesterFromMetadata(metadata: unknown): Requester | null {
  if (!metadata || typeof metadata !== "object") {
    return null;
  }

  const { requester_email: email, requester_name: name } = metadata as Record<
    string,
    unknown
  >;

  if (typeof email !== "string" || typeof name !== "string") {
    return null;
  }

  const cleanName = name
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .trim()
    .slice(0, 120);

  return cleanName && EMAIL.test(email.trim())
    ? { email: email.trim(), name: cleanName }
    : null;
}

export async function readRequester(
  envelopeId: string,
  database: DbExecutor,
): Promise<Requester | null> {
  try {
    const row = await queryOne<{ api_metadata: unknown }>(
      database,
      `SELECT api_metadata FROM envelopes WHERE id = $1`,
      [envelopeId],
    );

    return requesterFromMetadata(row?.api_metadata);
  } catch (error) {
    // Naming the requester never fails a send, a reminder or a signature.
    console.error(`Reading the requester of ${envelopeId} failed:`, error);
    return null;
  }
}

/**
 * What signers of a business agreement agree to when an app names the
 * requester. The built-in words offer signing on paper, which US law asks
 * for with consumers; these envelopes are between businesses.
 */
export const BUSINESS_DISCLOSURE = [
  "## Signing electronically",
  "{sender} asks you to receive this document and sign it electronically. If you agree, your electronic signature has the same effect as a handwritten one, and the documents you receive this way count as delivered to you in writing.",
  "",
  "## Questions, or if you do not want to sign",
  "Questions about the document go to {contact}. You can decline at any time before you sign. Declining does not undo a signature you already gave.",
  "",
  "## What you need",
  "A current web browser and a device that can open and save PDF files. You will receive the signed document by email. Download and keep it: it is your record.",
].join("\n");
