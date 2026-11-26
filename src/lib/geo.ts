// UK postcode geocoding. Uses postcodes.io (free, no key) with a built-in
// table of outward codes so search still works if the API is unreachable.

export type Place = { lat: number; lng: number; area: string; city: string; postcode: string };

export const DISTRICTS: Record<string, { lat: number; lng: number; area: string; city: string }> = {
  LS1: { lat: 53.7997, lng: -1.5492, area: "City Centre", city: "Leeds" },
  LS2: { lat: 53.8035, lng: -1.5465, area: "Woodhouse", city: "Leeds" },
  LS3: { lat: 53.8020, lng: -1.5640, area: "Burley", city: "Leeds" },
  LS4: { lat: 53.8125, lng: -1.5850, area: "Burley Park", city: "Leeds" },
  LS5: { lat: 53.8152, lng: -1.6037, area: "Kirkstall", city: "Leeds" },
  LS6: { lat: 53.8196, lng: -1.5768, area: "Headingley", city: "Leeds" },
  LS7: { lat: 53.8290, lng: -1.5370, area: "Chapel Allerton", city: "Leeds" },
  LS8: { lat: 53.8270, lng: -1.5100, area: "Roundhay", city: "Leeds" },
  LS9: { lat: 53.7990, lng: -1.5150, area: "Harehills", city: "Leeds" },
  LS11: { lat: 53.7820, lng: -1.5540, area: "Holbeck", city: "Leeds" },
  LS12: { lat: 53.7980, lng: -1.5900, area: "Armley", city: "Leeds" },
  LS13: { lat: 53.8090, lng: -1.6330, area: "Bramley", city: "Leeds" },
  LS16: { lat: 53.8450, lng: -1.5960, area: "Adel", city: "Leeds" },
  LS17: { lat: 53.8600, lng: -1.5400, area: "Moortown", city: "Leeds" },
  LS18: { lat: 53.8410, lng: -1.6380, area: "Horsforth", city: "Leeds" },
  M1: { lat: 53.4794, lng: -2.2360, area: "Northern Quarter", city: "Manchester" },
  M4: { lat: 53.4840, lng: -2.2260, area: "Ancoats", city: "Manchester" },
  M5: { lat: 53.4800, lng: -2.2800, area: "Salford", city: "Manchester" },
  M6: { lat: 53.4920, lng: -2.2920, area: "Pendleton", city: "Manchester" },
  M14: { lat: 53.4430, lng: -2.2190, area: "Fallowfield", city: "Manchester" },
  M15: { lat: 53.4660, lng: -2.2470, area: "Hulme", city: "Manchester" },
  M16: { lat: 53.4550, lng: -2.2680, area: "Old Trafford", city: "Manchester" },
  M19: { lat: 53.4440, lng: -2.1930, area: "Levenshulme", city: "Manchester" },
  M20: { lat: 53.4167, lng: -2.2310, area: "Didsbury", city: "Manchester" },
  M21: { lat: 53.4410, lng: -2.2770, area: "Chorlton", city: "Manchester" },
  M25: { lat: 53.5330, lng: -2.2850, area: "Prestwich", city: "Manchester" },
  B1: { lat: 52.4800, lng: -1.9030, area: "City Centre", city: "Birmingham" },
  B11: { lat: 52.4630, lng: -1.8760, area: "Sparkbrook", city: "Birmingham" },
  B13: { lat: 52.4460, lng: -1.8880, area: "Moseley", city: "Birmingham" },
  B14: { lat: 52.4330, lng: -1.8930, area: "Kings Heath", city: "Birmingham" },
  B15: { lat: 52.4600, lng: -1.9230, area: "Edgbaston", city: "Birmingham" },
  B17: { lat: 52.4600, lng: -1.9520, area: "Harborne", city: "Birmingham" },
  B18: { lat: 52.4880, lng: -1.9120, area: "Jewellery Quarter", city: "Birmingham" },
  B23: { lat: 52.5230, lng: -1.8390, area: "Erdington", city: "Birmingham" },
  B29: { lat: 52.4380, lng: -1.9370, area: "Selly Oak", city: "Birmingham" },
  B30: { lat: 52.4250, lng: -1.9300, area: "Bournville", city: "Birmingham" },
};

export function normalisePostcode(raw: string) {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.length > 4) return `${s.slice(0, -3)} ${s.slice(-3)}`;
  return s;
}

export function outward(raw: string) {
  const n = normalisePostcode(raw);
  return n.includes(" ") ? n.split(" ")[0] : n;
}

export async function geocode(raw: string): Promise<Place | null> {
  const postcode = normalisePostcode(raw);
  if (!postcode) return null;
  const out = outward(postcode);
  const local = DISTRICTS[out];
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const path = postcode.includes(" ") ? `postcodes/${encodeURIComponent(postcode)}` : `outcodes/${encodeURIComponent(out)}`;
    const res = await fetch(`https://api.postcodes.io/${path}`, { signal: ctrl.signal, cache: "force-cache" });
    clearTimeout(t);
    if (res.ok) {
      const j = (await res.json()) as {
        result?: { latitude: number; longitude: number; admin_district?: string | string[]; admin_ward?: string };
      };
      if (j.result && j.result.latitude) {
        const district = Array.isArray(j.result.admin_district) ? j.result.admin_district[0] : j.result.admin_district;
        return {
          lat: j.result.latitude,
          lng: j.result.longitude,
          area: local?.area ?? j.result.admin_ward ?? out,
          city: local?.city ?? district ?? "",
          postcode,
        };
      }
    }
  } catch {
    // fall back to the local table
  }
  if (local) return { ...local, postcode };
  return null;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
