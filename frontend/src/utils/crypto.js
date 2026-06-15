/**
 * e2e Crypto Utility — End-to-End Encrypted Chat
 *
 * Protocol:
 *  1. On first login each user generates an ECDH P-256 key pair.
 *  2. The public key (JWK) is uploaded to the server and stored in MongoDB.
 *  3. The private key (JWK) is stored in localStorage (client only, NEVER sent).
 *  4. To send a message:
 *       a. Import recipient's public key from server.
 *       b. Derive a shared AES-GCM key via ECDH.
 *       c. Encrypt the plaintext with a fresh random IV.
 *       d. Send { ciphertext, iv, senderPublicKey } to socket/server.
 *  5. To decrypt:
 *       a. Import sender's public key (from message).
 *       b. Derive the same shared key with your private key.
 *       c. Decrypt with stored IV.
 *
 * Security note: In a production system the private key should be stored in
 * an HSM or derived from the user's password via PBKDF2. localStorage is used
 * here for demonstration simplicity.
 */

const PRIVATE_KEY_STORAGE = "bazaar_privkey";
const PUBLIC_KEY_STORAGE = "bazaar_pubkey";


export async function generateKeyPair() {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey", "deriveBits"]
  );

  const publicKeyJwk = await window.crypto.subtle.exportKey("jwk", keyPair.publicKey);
  const privateKeyJwk = await window.crypto.subtle.exportKey("jwk", keyPair.privateKey);

  localStorage.setItem(PUBLIC_KEY_STORAGE, JSON.stringify(publicKeyJwk));
  localStorage.setItem(PRIVATE_KEY_STORAGE, JSON.stringify(privateKeyJwk));

  return {
    publicKeyJwk,
    privateKeyJwk,
    publicKeyString: JSON.stringify(publicKeyJwk),
  };
}

export function getStoredPublicKey() {
  const k = localStorage.getItem(PUBLIC_KEY_STORAGE);
  return k ? JSON.parse(k) : null;
}

export function getStoredPublicKeyString() {
  return localStorage.getItem(PUBLIC_KEY_STORAGE);
}

export async function getOrCreateKeyPair() {
  const existing = localStorage.getItem(PRIVATE_KEY_STORAGE);
  if (existing) {
    return {
      publicKeyString: localStorage.getItem(PUBLIC_KEY_STORAGE),
      publicKeyJwk: JSON.parse(localStorage.getItem(PUBLIC_KEY_STORAGE)),
    };
  }
  return generateKeyPair();
}

// ── Key Import Helpers ────────────────────────────────────────────────────────

async function importPublicKey(jwk) {
  if (typeof jwk === "string") jwk = JSON.parse(jwk);
  return window.crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
}

async function importPrivateKey(jwk) {
  if (typeof jwk === "string") jwk = JSON.parse(jwk);
  return window.crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveKey", "deriveBits"]
  );
}

// ── Shared Secret Derivation ──────────────────────────────────────────────────

async function deriveSharedKey(myPrivateKeyJwk, theirPublicKeyJwk) {
  const myPrivKey = await importPrivateKey(myPrivateKeyJwk);
  const theirPubKey = await importPublicKey(theirPublicKeyJwk);

  return window.crypto.subtle.deriveKey(
    { name: "ECDH", public: theirPubKey },
    myPrivKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// ── Encrypt ───────────────────────────────────────────────────────────────────

export async function encryptMessage(plaintext, recipientPublicKeyJwk) {
  const myPrivateKeyJwk = JSON.parse(localStorage.getItem(PRIVATE_KEY_STORAGE));
  if (!myPrivateKeyJwk) throw new Error("No private key found. Please re-login.");

  const sharedKey = await deriveSharedKey(myPrivateKeyJwk, recipientPublicKeyJwk);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);

  const cipherbuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    sharedKey,
    encoded
  );

  return {
    ciphertext: bufToBase64(cipherbuffer),
    iv: bufToBase64(iv),
    senderPublicKey: localStorage.getItem(PUBLIC_KEY_STORAGE), // JWK string
  };
}

// ── Decrypt ───────────────────────────────────────────────────────────────────

export async function decryptMessage(ciphertext, ivBase64, senderPublicKeyJwk) {
  const myPrivateKeyJwk = JSON.parse(localStorage.getItem(PRIVATE_KEY_STORAGE));
  if (!myPrivateKeyJwk) throw new Error("No private key found.");

  const sharedKey = await deriveSharedKey(myPrivateKeyJwk, senderPublicKeyJwk);
  const decrypted = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBuf(ivBase64) },
    sharedKey,
    base64ToBuf(ciphertext)
  );

  return new TextDecoder().decode(decrypted);
}

// ── Utils ─────────────────────────────────────────────────────────────────────

function bufToBase64(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function base64ToBuf(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
