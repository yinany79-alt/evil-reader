const DOMAIN_PALETTE = [
  { bg: "bg-[#dbeafe]", border: "border-[#bfdbfe]", text: "text-[#1e40af]" },
  { bg: "bg-[#f3e8ff]", border: "border-[#e9d5ff]", text: "text-[#6b21a8]" },
  { bg: "bg-[#dcfce7]", border: "border-[#bbf7d0]", text: "text-[#166534]" },
  { bg: "bg-[#fef3c7]", border: "border-[#fde68a]", text: "text-[#92400e]" },
  { bg: "bg-[#fce7f3]", border: "border-[#fbcfe8]", text: "text-[#9f1239]" },
  { bg: "bg-[#cffafe]", border: "border-[#a5f3fc]", text: "text-[#155e75]" },
];

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i);
    hash = ((hash << 5) - hash + chr) | 0;
  }
  return Math.abs(hash);
}

export interface DomainStyle {
  bg: string;
  border: string;
  text: string;
}

export function getDomainStyle(domain: string): DomainStyle {
  if (!domain || domain === "lookup") {
    return DOMAIN_PALETTE[0];
  }
  return DOMAIN_PALETTE[hashString(domain) % DOMAIN_PALETTE.length];
}
