/**
 * Browser port of AcadPath v2's address policy: which IP addresses may the server
 * connect to when it fetches a URL it didn't choose itself?
 * https://github.com/Anas-Abdul-El/acadpath-v2/blob/main/backend/src/web/address-policy.ts
 *
 * The original uses node:net. This version does the same checks with BigInt masks.
 */
type Range = readonly [network: string, prefix: number, label: string];

const BLOCKED_V4: readonly Range[] = [
  ["0.0.0.0", 8, "“this” network"],
  ["10.0.0.0", 8, "private network"],
  ["100.64.0.0", 10, "carrier-grade NAT"],
  ["127.0.0.0", 8, "loopback"],
  ["169.254.0.0", 16, "link-local, where cloud metadata lives"],
  ["172.16.0.0", 12, "private network"],
  ["192.0.0.0", 24, "protocol assignments"],
  ["192.0.2.0", 24, "documentation"],
  ["192.168.0.0", 16, "private network"],
  ["198.18.0.0", 15, "benchmarking"],
  ["198.51.100.0", 24, "documentation"],
  ["203.0.113.0", 24, "documentation"],
  ["224.0.0.0", 4, "multicast"],
  ["240.0.0.0", 4, "reserved"],
];

const BLOCKED_V6: readonly Range[] = [
  ["2001:db8::", 32, "documentation"],
  ["2001::", 32, "Teredo tunnel"],
  ["2002::", 16, "6to4 tunnel"],
];

export type Verdict =
  | { kind: "invalid" }
  | { kind: "allowed"; reason: string }
  | { kind: "blocked"; reason: string };

function parseV4(ip: string): bigint | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255) return null;
    value = (value << 8n) | BigInt(part);
  }
  return value;
}

function parseV6(ip: string): bigint | null {
  if (!/^[0-9a-f:.]+$/i.test(ip) || !ip.includes(":")) return null;
  let host: string;
  try {
    // The URL parser validates and normalises, including a dotted IPv4 tail.
    host = new URL(`http://[${ip}]`).hostname.slice(1, -1);
  } catch {
    return null;
  }
  const [head = "", tail] = host.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = Array<string>(8 - left.length - right.length).fill("0");
  return [...left, ...zeros, ...right].reduce((v, g) => (v << 16n) | BigInt(parseInt(g, 16)), 0n);
}

const inRange = (value: bigint, network: bigint, prefix: number, bits: number) =>
  value >> BigInt(bits - prefix) === network >> BigInt(bits - prefix);

const formatV4 = (v: bigint) => [24n, 16n, 8n, 0n].map((s) => (v >> s) & 255n).join(".");

function judgeV4(value: bigint): Verdict {
  for (const [network, prefix, label] of BLOCKED_V4) {
    if (inRange(value, parseV4(network)!, prefix, 32))
      return { kind: "blocked", reason: `${network}/${prefix}, ${label}` };
  }
  return { kind: "allowed", reason: "Public internet address" };
}

export function judgeAddress(input: string): Verdict {
  const ip = input.trim().replace(/^\[|\]$/g, "");

  const v4 = parseV4(ip);
  if (v4 !== null) return judgeV4(v4);

  const v6 = parseV6(ip);
  if (v6 === null) return { kind: "invalid" };

  // ::ffff:a.b.c.d and 64:ff9b::a.b.c.d reach an IPv4 host, so judge that host.
  const top = v6 >> 32n;
  if (top === 0xffffn || top === 0x64ff9bn << 64n) {
    const embedded = v6 & 0xffffffffn;
    const inner = judgeV4(embedded);
    return { ...inner, reason: `Hides ${formatV4(embedded)}. ${"reason" in inner ? inner.reason : ""}` };
  }

  if (!inRange(v6, parseV6("2000::")!, 3, 128))
    return { kind: "blocked", reason: "Outside 2000::/3, the public IPv6 range" };
  for (const [network, prefix, label] of BLOCKED_V6) {
    if (inRange(v6, parseV6(network)!, prefix, 128))
      return { kind: "blocked", reason: `${network}/${prefix}, ${label}` };
  }
  return { kind: "allowed", reason: "Public internet address" };
}
