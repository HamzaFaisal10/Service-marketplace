import type { FieldDef, ServiceOptions } from "./schema";

export const CATEGORIES: {
  slug: string;
  name: string;
  icon: string;
  description: string;
  priceHint: string;
  fields: FieldDef[];
}[] = [
  {
    slug: "cleaning",
    name: "Cleaning",
    icon: "sparkles",
    description: "End of tenancy, deep cleans and regular weekly cleaners.",
    priceHint: "From £18/hr",
    fields: [
      { key: "cleanType", label: "Type of clean", type: "select", options: ["End of tenancy", "Deep clean", "Regular clean", "Carpet and upholstery"], required: true },
      { key: "bedrooms", label: "Bedrooms", type: "select", options: ["Studio", "1", "2", "3", "4", "5+"], required: true },
      { key: "bathrooms", label: "Bathrooms", type: "select", options: ["1", "2", "3+"] },
      { key: "products", label: "Products", type: "select", options: ["Pro brings them", "I'll provide them"] },
    ],
  },
  {
    slug: "plumbing",
    name: "Plumbing",
    icon: "droplets",
    description: "Boilers, leaks, blocked drains and gas safety certificates.",
    priceHint: "From £55 call-out",
    fields: [
      { key: "issue", label: "Issue type", type: "select", options: ["Boiler not heating", "Leak", "Blocked drain", "New installation", "Gas safety certificate", "Low water pressure"], required: true },
      { key: "boilerMake", label: "Boiler or tap make", type: "text" },
      { key: "age", label: "Age of system", type: "select", options: ["Under 5 years", "5 to 10 years", "Over 10 years", "Not sure"] },
      { key: "urgency", label: "How urgent?", type: "select", options: ["Today", "Within 48 hours", "This week", "Flexible"], required: true },
    ],
  },
  {
    slug: "electrical",
    name: "Electrical",
    icon: "zap",
    description: "Fault finding, sockets, lighting and EICR certificates.",
    priceHint: "From £60 call-out",
    fields: [
      { key: "work", label: "Type of work", type: "select", options: ["Fault finding", "New sockets", "Lighting", "Rewire", "EICR certificate", "EV charger"], required: true },
      { key: "rooms", label: "Rooms involved", type: "number" },
      { key: "urgency", label: "How urgent?", type: "select", options: ["Today", "Within 48 hours", "This week", "Flexible"], required: true },
    ],
  },
  {
    slug: "handyman",
    name: "Handyman",
    icon: "hammer",
    description: "Furniture assembly, shelves, TV mounting and odd jobs.",
    priceHint: "From £35/hr",
    fields: [
      { key: "tasks", label: "Main task", type: "select", options: ["Furniture assembly", "Shelves and TV mounting", "Door and lock repair", "Odd jobs list"], required: true },
      { key: "duration", label: "How long do you think?", type: "select", options: ["1 to 2 hours", "Half a day", "Full day"] },
    ],
  },
  {
    slug: "painting",
    name: "Painting",
    icon: "paint-roller",
    description: "Interior and exterior painting and decorating.",
    priceHint: "From £180/day",
    fields: [
      { key: "rooms", label: "Number of rooms", type: "number", required: true },
      { key: "surfaces", label: "Surfaces", type: "select", options: ["Walls only", "Walls and ceilings", "Walls, ceilings and woodwork"] },
      { key: "paint", label: "Paint", type: "select", options: ["Pro supplies it", "I'll supply it"] },
    ],
  },
  {
    slug: "gardening",
    name: "Gardening",
    icon: "sprout",
    description: "Lawns, hedges, clearances and planting.",
    priceHint: "From £25/hr",
    fields: [
      { key: "work", label: "Type of work", type: "select", options: ["Lawn mowing", "Hedge cutting", "Garden clearance", "Planting and borders"], required: true },
      { key: "size", label: "Garden size", type: "select", options: ["Small", "Medium", "Large"] },
      { key: "waste", label: "Waste removal needed?", type: "select", options: ["Yes", "No"] },
    ],
  },
  {
    slug: "moving",
    name: "Moving",
    icon: "truck",
    description: "Man and van, house moves and single items.",
    priceHint: "From £45/hr",
    fields: [
      { key: "moveType", label: "Type of move", type: "select", options: ["Man and van", "Full house move", "Single item"], required: true },
      { key: "fromPostcode", label: "Moving from (postcode)", type: "text" },
      { key: "floors", label: "Floor", type: "select", options: ["Ground", "1st", "2nd or higher, no lift", "Lift available"] },
      { key: "helpers", label: "Helpers needed", type: "select", options: ["1", "2", "3"] },
    ],
  },
  {
    slug: "appliance-repair",
    name: "Appliance repair",
    icon: "washing-machine",
    description: "Washing machines, ovens, dishwashers and fridges.",
    priceHint: "From £65 call-out",
    fields: [
      { key: "appliance", label: "Appliance", type: "select", options: ["Washing machine", "Dishwasher", "Oven or hob", "Fridge freezer", "Tumble dryer"], required: true },
      { key: "brand", label: "Brand", type: "text" },
      { key: "age", label: "Age", type: "select", options: ["Under 2 years", "2 to 5 years", "5 to 10 years", "Over 10 years"] },
    ],
  },
];

type Tpl = { title: string; description: string; priceFrom: number; unit: "fixed" | "hour" | "callout" | "quote"; minimum?: number; durationMins: number; options?: ServiceOptions };

export const SERVICE_TEMPLATES: Record<string, Tpl[]> = {
  cleaning: [
    { title: "End of tenancy clean", description: "Fixed price by bedrooms. Oven, inside cupboards and skirting boards included.", priceFrom: 14500, unit: "fixed", durationMins: 300, options: { tiers: [{ label: "Studio", price: 14500 }, { label: "1 bed", price: 16000 }, { label: "2 bed", price: 18500 }, { label: "3 bed", price: 21000 }, { label: "4 bed", price: 25000 }], addons: [{ label: "Carpet steam clean, up to 3 rooms", price: 4500 }, { label: "Inside windows", price: 2000 }, { label: "Fridge freezer defrost", price: 1500 }] } },
    { title: "Deep clean", description: "Top to bottom clean of kitchen, bathrooms and living areas.", priceFrom: 2200, unit: "hour", minimum: 3, durationMins: 180 },
    { title: "Weekly regular clean", description: "Same cleaner every visit.", priceFrom: 1900, unit: "hour", minimum: 2, durationMins: 120 },
    { title: "Carpet and upholstery", description: "Price depends on rooms and stains.", priceFrom: 0, unit: "quote", durationMins: 120 },
  ],
  plumbing: [
    { title: "Boiler repair", description: "Diagnosis and repair on all major makes. Parts quoted separately.", priceFrom: 8500, unit: "callout", durationMins: 120 },
    { title: "Landlord gas safety certificate", description: "CP12 certificate, boiler and up to 2 appliances.", priceFrom: 6500, unit: "fixed", durationMins: 60, options: { tiers: [{ label: "Boiler only", price: 6500 }, { label: "Boiler + hob", price: 7500 }, { label: "Boiler + 2 appliances", price: 8500 }], addons: [{ label: "Boiler service at same visit", price: 4000 }] } },
    { title: "Annual boiler service", description: "Full service with flue gas analysis.", priceFrom: 7500, unit: "fixed", durationMins: 60, options: { tiers: [{ label: "Combi boiler", price: 7500 }, { label: "System boiler", price: 8500 }] } },
    { title: "Leaks and taps", description: "Dripping taps, leaking pipes, toilets that won't stop running.", priceFrom: 5500, unit: "callout", durationMins: 60 },
  ],
  electrical: [
    { title: "Fault finding", description: "Tripping circuits, dead sockets, flickering lights.", priceFrom: 6500, unit: "callout", durationMins: 90 },
    { title: "EICR certificate", description: "Electrical installation condition report for landlords.", priceFrom: 14000, unit: "fixed", durationMins: 180, options: { tiers: [{ label: "1–2 bed", price: 14000 }, { label: "3 bed", price: 16500 }, { label: "4+ bed", price: 19500 }] } },
    { title: "Install new sockets", description: "Double sockets, USB sockets and outdoor sockets.", priceFrom: 8000, unit: "fixed", durationMins: 90, options: { tiers: [{ label: "1 socket", price: 8000 }, { label: "2 sockets", price: 12500 }, { label: "3 sockets", price: 16500 }] } },
    { title: "Lighting and rewires", description: "New lights, downlights and partial rewires.", priceFrom: 0, unit: "quote", durationMins: 240 },
  ],
  handyman: [
    { title: "Handyman by the hour", description: "Shelves, curtain poles, flat-pack, small repairs.", priceFrom: 3500, unit: "hour", minimum: 2, durationMins: 120 },
    { title: "Flat-pack assembly", description: "Wardrobes, beds, desks and drawers.", priceFrom: 4500, unit: "fixed", durationMins: 120, options: { tiers: [{ label: "Small item", price: 4500 }, { label: "Bed or desk", price: 6500 }, { label: "Wardrobe", price: 9500 }] } },
    { title: "TV wall mounting", description: "Up to 65 inch, cables hidden in trunking.", priceFrom: 6000, unit: "fixed", durationMins: 90 },
  ],
  painting: [
    { title: "Painting by the day", description: "One decorator, walls and ceilings, prep included.", priceFrom: 18000, unit: "fixed", durationMins: 480, options: { tiers: [{ label: "1 day", price: 18000 }, { label: "2 days", price: 34000 }, { label: "3 days", price: 50000 }] } },
    { title: "Single room repaint", description: "Walls and ceiling, up to 4 x 4 m.", priceFrom: 24000, unit: "fixed", durationMins: 480 },
    { title: "Whole house or exterior", description: "Quoted after a short call or visit.", priceFrom: 0, unit: "quote", durationMins: 480 },
  ],
  gardening: [
    { title: "Gardener by the hour", description: "Mowing, weeding, pruning and tidy-ups.", priceFrom: 2500, unit: "hour", minimum: 2, durationMins: 120 },
    { title: "Hedge cutting", description: "Price by length. Cuttings taken away.", priceFrom: 6000, unit: "fixed", durationMins: 120, options: { tiers: [{ label: "Up to 10 m", price: 6000 }, { label: "10–25 m", price: 11000 }, { label: "25 m+", price: 16000 }] } },
    { title: "Garden clearance", description: "Overgrown gardens cleared, green waste removed.", priceFrom: 0, unit: "quote", durationMins: 360 },
  ],
  moving: [
    { title: "Man and van", description: "Luton van with one driver. Second helper available.", priceFrom: 4500, unit: "hour", minimum: 2, durationMins: 180, options: { addons: [{ label: "Second helper (per job)", price: 6000 }, { label: "Blankets and straps", price: 0 }] } },
    { title: "Single item delivery", description: "Sofas, fridges, wardrobes within 20 miles.", priceFrom: 6500, unit: "fixed", durationMins: 90 },
    { title: "Full house move", description: "Quoted by volume and distance.", priceFrom: 0, unit: "quote", durationMins: 480 },
  ],
  "appliance-repair": [
    { title: "Appliance repair call-out", description: "Washing machines, dishwashers, ovens. Labour for first 30 min included.", priceFrom: 6500, unit: "callout", durationMins: 60 },
    { title: "Oven deep clean", description: "Racks, door glass and fan cleaned in place.", priceFrom: 6000, unit: "fixed", durationMins: 120, options: { tiers: [{ label: "Single oven", price: 6000 }, { label: "Double oven", price: 8000 }, { label: "Range cooker", price: 11000 }] } },
  ],
};

export type ProSeed = {
  business: string;
  owner: string;
  cats: string[];
  outward: string;
  postcode: string;
  status: "approved" | "pending" | "rejected";
  plan?: "pro";
  insured?: boolean;
  accreditation?: string;
  years: number;
  radius: number;
  bio: string;
  weight?: number;
};

export const PROVIDERS: ProSeed[] = [
  { business: "Patel Plumbing & Heating", owner: "Raj Patel", cats: ["plumbing"], outward: "LS5", postcode: "LS5 3BT", status: "approved", plan: "pro", insured: true, accreditation: "Gas Safe registered", years: 9, radius: 12, weight: 6, bio: "Gas Safe registered engineer covering Kirkstall, Headingley and Bramley. Boilers, leaks, bathrooms and landlord gas certificates. Fixed prices, no call-out surprises." },
  { business: "Brightside Cleaning Co.", owner: "Laura Bright", cats: ["cleaning"], outward: "LS6", postcode: "LS6 1DE", status: "approved", plan: "pro", insured: true, years: 8, radius: 8, weight: 7, bio: "Family-run team of six cleaners covering north Leeds since 2017. We specialise in end of tenancy cleans that pass letting-agent inspections and bring all products and equipment. If your agent flags anything, we come back within 48 hours for free." },
  { business: "North Leeds Electrical", owner: "Tom Hargreaves", cats: ["electrical"], outward: "LS6", postcode: "LS6 4JN", status: "approved", plan: "pro", insured: true, accreditation: "NICEIC approved contractor", years: 12, radius: 15, weight: 6, bio: "NICEIC approved electrician. EICRs for landlords, consumer unit upgrades, extra sockets and outdoor lighting. Every job certified." },
  { business: "Oakwood Odd Jobs", owner: "Dave Kirk", cats: ["handyman", "painting"], outward: "LS8", postcode: "LS8 2NX", status: "approved", insured: true, years: 6, radius: 10, weight: 4, bio: "Reliable handyman for the jobs on your list: flat-pack, shelves, curtain poles, doors that stick and TV mounting. Tidy, on time and fully insured." },
  { business: "Sparkle & Shine Leeds", owner: "Aisha Begum", cats: ["cleaning"], outward: "LS6", postcode: "LS6 1AN", status: "approved", plan: "pro", insured: true, years: 5, radius: 8, weight: 5, bio: "Student lets and family homes across Hyde Park and Headingley. Oven, carpet and window add-ons available. Eco products on request." },
  { business: "Kirkstall Home Care", owner: "Joanne Fletcher", cats: ["cleaning"], outward: "LS5", postcode: "LS5 3HU", status: "approved", years: 4, radius: 6, weight: 3, bio: "Regular weekly and fortnightly cleans with the same cleaner every visit. One-off deep cleans too." },
  { business: "Meanwood Maids", owner: "Sophie Turner", cats: ["cleaning"], outward: "LS6", postcode: "LS6 4HL", status: "approved", insured: true, years: 3, radius: 7, weight: 3, bio: "Fixed-price end of tenancy packages from 1-bed flats to 5-bed houses. Inventory checklist provided." },
  { business: "Aire Heating Services", owner: "Mark Ellis", cats: ["plumbing"], outward: "LS12", postcode: "LS12 3QA", status: "approved", insured: true, accreditation: "Gas Safe registered", years: 15, radius: 14, weight: 4, bio: "Boiler repairs, servicing and full system power flushes. Worcester Bosch and Vaillant accredited installer." },
  { business: "Leeds Gas & Boiler Co.", owner: "Imran Hussain", cats: ["plumbing"], outward: "LS11", postcode: "LS11 6DR", status: "approved", accreditation: "Gas Safe registered", years: 5, radius: 12, weight: 3, bio: "Affordable boiler repairs and gas certificates across south and central Leeds. Evening and Saturday slots." },
  { business: "Green Mile Gardens", owner: "Chris Dale", cats: ["gardening"], outward: "LS6", postcode: "LS6 3BQ", status: "approved", insured: true, years: 7, radius: 10, weight: 3, bio: "Garden maintenance, hedge cutting and full clearances. Licensed waste carrier." },
  { business: "Chapel Allerton Decorators", owner: "Ben Walsh", cats: ["painting"], outward: "LS7", postcode: "LS7 3PD", status: "approved", insured: true, years: 10, radius: 12, weight: 3, bio: "Interior painting and decorating. Dust sheets, filling and two coats as standard." },
  { business: "Horsforth Handyman", owner: "Gary Moss", cats: ["handyman", "painting"], outward: "LS18", postcode: "LS18 4RF", status: "approved", years: 8, radius: 10, weight: 2, bio: "Small repairs and assembly across Horsforth, Rawdon and Cookridge." },
  { business: "White Rose Removals", owner: "Steve Lund", cats: ["moving"], outward: "LS12", postcode: "LS12 2LZ", status: "approved", insured: true, years: 11, radius: 30, weight: 3, bio: "Man and van and full house moves across Yorkshire. Goods in transit insurance up to £10,000." },
  { business: "Fix-It Fred Appliances", owner: "Fred Asante", cats: ["appliance-repair"], outward: "LS9", postcode: "LS9 6NF", status: "approved", years: 14, radius: 15, weight: 3, bio: "Washing machine, dishwasher and oven repairs. Most parts carried in the van." },
  { business: "Roundhay Gardens", owner: "Peter Lowe", cats: ["gardening"], outward: "LS8", postcode: "LS8 1DD", status: "pending", insured: true, years: 2, radius: 8, bio: "Lawn care and planting for gardens around Roundhay Park." },
  { business: "Bramley Sparks", owner: "Kyle Brown", cats: ["electrical"], outward: "LS13", postcode: "LS13 2EX", status: "rejected", years: 1, radius: 8, bio: "Domestic electrical work." },

  { business: "Ancoats Clean Co.", owner: "Natalia Nowak", cats: ["cleaning"], outward: "M4", postcode: "M4 6DE", status: "approved", plan: "pro", insured: true, years: 6, radius: 8, weight: 6, bio: "Apartment and house cleaning across the city centre, Ancoats and New Islington. Airbnb turnovers available." },
  { business: "Didsbury Plumbing", owner: "Rhys Owen", cats: ["plumbing"], outward: "M20", postcode: "M20 6RT", status: "approved", insured: true, accreditation: "Gas Safe registered", years: 9, radius: 10, weight: 4, bio: "South Manchester plumber and heating engineer. Leaks, boilers and bathroom fitting." },
  { business: "Chorlton Decorators", owner: "Liam Byrne", cats: ["painting"], outward: "M21", postcode: "M21 9PQ", status: "pending", insured: true, years: 4, radius: 10, bio: "Interior and exterior decorating, period homes a speciality." },
  { business: "Fresh Start Cleaning", owner: "Grace Okafor", cats: ["cleaning"], outward: "M20", postcode: "M20 2LR", status: "pending", years: 2, radius: 8, bio: "End of tenancy and after-builders cleans in Didsbury and Withington." },
  { business: "FixIt Appliances", owner: "Danny Shaw", cats: ["appliance-repair"], outward: "M6", postcode: "M6 5PW", status: "pending", years: 6, radius: 12, bio: "Appliance repairs across Salford and Manchester." },
  { business: "Northern Quarter Electrics", owner: "Hannah Price", cats: ["electrical"], outward: "M1", postcode: "M1 1JR", status: "approved", insured: true, accreditation: "NICEIC approved contractor", years: 7, radius: 12, weight: 4, bio: "Electrician for flats and offices in central Manchester. EICRs, lighting and fault finding." },
  { business: "Levenshulme Handyman Services", owner: "Tariq Mahmood", cats: ["handyman"], outward: "M19", postcode: "M19 3BW", status: "approved", insured: true, years: 5, radius: 10, weight: 3, bio: "Flat-pack, shelves, doors and general repairs. Same-week slots." },
  { business: "Mancunian Movers", owner: "Jamie Cole", cats: ["moving"], outward: "M15", postcode: "M15 5RJ", status: "approved", insured: true, years: 6, radius: 30, weight: 3, bio: "Student moves, flat moves and single items. Two-man teams available." },
  { business: "Fallowfield Gardens", owner: "Ella Moore", cats: ["gardening"], outward: "M14", postcode: "M14 6HP", status: "approved", years: 3, radius: 8, weight: 2, bio: "Regular garden maintenance and one-off tidy-ups." },
  { business: "Prestwich Heating", owner: "Daniel Cohen", cats: ["plumbing"], outward: "M25", postcode: "M25 1AJ", status: "approved", plan: "pro", insured: true, accreditation: "Gas Safe registered", years: 18, radius: 15, weight: 4, bio: "Boiler installs, repairs and servicing in north Manchester and Bury." },
  { business: "Salford Spark & Wire", owner: "Ryan Hughes", cats: ["electrical"], outward: "M5", postcode: "M5 4WT", status: "approved", years: 4, radius: 10, weight: 2, bio: "Domestic electrician. Sockets, lights, consumer units." },
  { business: "Hulme Painters", owner: "Marcus Reid", cats: ["painting"], outward: "M15", postcode: "M15 4FH", status: "rejected", years: 1, radius: 8, bio: "Painting and decorating." },
  { business: "Old Trafford Appliance Repairs", owner: "Sanjay Mistry", cats: ["appliance-repair"], outward: "M16", postcode: "M16 0BQ", status: "approved", insured: true, years: 10, radius: 12, weight: 3, bio: "Repairs to all major brands. Fixed call-out with 30 minutes labour included." },

  { business: "Hassan Electrical", owner: "Yusuf Hassan", cats: ["electrical"], outward: "B11", postcode: "B11 1LT", status: "pending", insured: true, accreditation: "NICEIC approved contractor", years: 7, radius: 12, bio: "Domestic and commercial electrician in south Birmingham." },
  { business: "Moseley Movers", owner: "Callum Ward", cats: ["moving"], outward: "B13", postcode: "B13 8HW", status: "pending", insured: true, years: 3, radius: 25, bio: "Man and van across Birmingham and the Midlands." },
  { business: "Brum Sparks Ltd", owner: "Jack Evans", cats: ["electrical"], outward: "B18", postcode: "B18 6JA", status: "approved", plan: "pro", insured: true, accreditation: "NICEIC approved contractor", years: 11, radius: 15, weight: 5, bio: "Electricians for homes and landlords across Birmingham. EICRs, rewires and EV chargers." },
  { business: "Selly Oak Handyman", owner: "Paul Green", cats: ["handyman"], outward: "B29", postcode: "B29 6EB", status: "approved", years: 6, radius: 10, weight: 3, bio: "Flat-pack assembly and repairs. Student houses welcome." },
  { business: "Edgbaston Cleaning Co.", owner: "Priya Shah", cats: ["cleaning"], outward: "B15", postcode: "B15 2TT", status: "approved", insured: true, years: 5, radius: 8, weight: 4, bio: "Domestic and end of tenancy cleaning across Edgbaston, Harborne and the city centre." },
  { business: "Harborne Plumbing & Heating", owner: "Kevin Doyle", cats: ["plumbing"], outward: "B17", postcode: "B17 9LE", status: "approved", insured: true, accreditation: "Gas Safe registered", years: 13, radius: 12, weight: 4, bio: "Plumbing and heating engineer. Boilers, bathrooms, leaks." },
  { business: "Kings Heath Gardens", owner: "Sam Bennett", cats: ["gardening"], outward: "B14", postcode: "B14 7JZ", status: "approved", insured: true, years: 4, radius: 8, weight: 2, bio: "Garden maintenance and design in south Birmingham." },
  { business: "Bournville Decorators", owner: "Neil Carter", cats: ["painting"], outward: "B30", postcode: "B30 2AA", status: "approved", insured: true, years: 16, radius: 12, weight: 3, bio: "Painting and wallpapering. Clean, careful and quick." },
  { business: "Jewellery Quarter Cleaners", owner: "Zoe Hall", cats: ["cleaning"], outward: "B18", postcode: "B18 6NF", status: "rejected", years: 1, radius: 5, bio: "Cleaning services." },
  { business: "Erdington Appliance Care", owner: "Femi Adeyemi", cats: ["appliance-repair"], outward: "B23", postcode: "B23 6SA", status: "rejected", years: 2, radius: 10, bio: "Appliance repairs." },
  { business: "Midlands Man & Van", owner: "Adam Price", cats: ["moving"], outward: "B1", postcode: "B1 1BD", status: "approved", insured: true, years: 9, radius: 40, weight: 3, bio: "Man and van, single items and full moves across the West Midlands." },
];

export const FIRST = ["James", "Olivia", "Mohammed", "Amelia", "Harry", "Isla", "Noah", "Ava", "Jack", "Mia", "Oscar", "Freya", "Leo", "Grace", "Arthur", "Zara", "Charlie", "Hannah", "Ethan", "Chloe", "Yusuf", "Ella", "Daniel", "Maya", "Joseph", "Lily", "Adam", "Sophie", "Thomas", "Amira"];
export const LAST = ["Smith", "Jones", "Ali", "Taylor", "Brown", "Williams", "Wilson", "Ahmed", "Davies", "Evans", "Thomas", "Roberts", "Walker", "Wright", "Robinson", "Thompson", "White", "Hughes", "Edwards", "Green", "Hall", "Wood", "Harris", "Martin", "Jackson", "Clarke", "Khan", "Lewis", "Morgan", "Patel"];

export const REVIEW_TEXT: Record<string, string[]> = {
  cleaning: [
    "Letting agent signed off the inventory first time and we got the full deposit back.",
    "Kitchen and bathrooms look brand new. Arrived on time and worked non-stop.",
    "Oven was spotless and they cleaned inside every cupboard without being asked.",
    "Same cleaner every week and she always remembers what we like. Highly recommend.",
    "Very thorough, brought everything they needed, and finished earlier than expected.",
    "Great clean overall. A couple of skirting boards missed but they fixed it the next day.",
  ],
  plumbing: [
    "Found the fault in ten minutes and had the heating back on the same morning.",
    "Clear price before starting and no surprises after. Left everything tidy.",
    "Fixed a leak two other plumbers couldn't find. Explained what went wrong.",
    "Gas certificate done quickly and the PDF was emailed to my letting agent the same day.",
    "Friendly, on time and cheaper than the other quotes.",
    "Good work, though he arrived about 40 minutes late.",
  ],
  electrical: [
    "EICR done in under three hours with a clear report. Will use again for my other flats.",
    "Added two double sockets and hid all the cables. Really neat job.",
    "Tracked down a tripping circuit that had been bugging us for months.",
    "Outdoor lights look great. Took time to get the positions right.",
    "Professional and explained everything. Certificate arrived the next day.",
  ],
  handyman: [
    "Built two wardrobes and a bed in one afternoon. Took all the packaging away.",
    "Mounted the TV and hid the cables perfectly. Very happy.",
    "Worked through my whole list of odd jobs in half a day.",
    "Fixed the sticking back door and the loose banister. Great value.",
    "Good work, just took a bit longer than estimated.",
  ],
  painting: [
    "Hallway and stairs look fantastic. Very clean lines and covered everything.",
    "Two coats on every wall and the woodwork done too. Left the house spotless.",
    "Finished a day early and the price stayed exactly as quoted.",
    "Lovely finish on the ceilings. Would book again.",
  ],
  gardening: [
    "Hedges cut back neatly and all the waste taken away.",
    "Turned an overgrown jungle into a usable garden in one day.",
    "Comes every fortnight and the lawn has never looked better.",
    "Good job, but one bag of cuttings was left behind.",
  ],
  moving: [
    "Moved our two-bed flat in four hours. Nothing damaged, very careful on the stairs.",
    "Picked up a sofa from across the city and carried it up three floors.",
    "Friendly team, well organised, wrapped all the furniture.",
    "Good value. Van was a little later than planned.",
  ],
  "appliance-repair": [
    "Washing machine fixed in one visit. He had the pump in the van.",
    "Oven is working again and he cleaned up afterwards.",
    "Honest advice that the dishwasher was worth repairing, and it was.",
    "Repair worked well, though the part took a few days to arrive.",
  ],
};

export const REPLIES = [
  "Thanks so much, it was a pleasure!",
  "Thank you for the kind words. See you next time.",
  "Really appreciate the review, thanks for choosing us.",
  "Thanks! Give us a shout if you need anything else.",
];
