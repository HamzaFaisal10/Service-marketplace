import { Sparkles, Droplets, Zap, Hammer, PaintRoller, Sprout, Truck, WashingMachine, Wrench, type LucideProps } from "lucide-react";

const MAP: Record<string, React.ComponentType<LucideProps>> = {
  sparkles: Sparkles,
  droplets: Droplets,
  zap: Zap,
  hammer: Hammer,
  "paint-roller": PaintRoller,
  sprout: Sprout,
  truck: Truck,
  "washing-machine": WashingMachine,
};

export function CategoryIcon({ icon, ...props }: { icon: string } & LucideProps) {
  const I = MAP[icon] ?? Wrench;
  return <I aria-hidden="true" {...props} />;
}
