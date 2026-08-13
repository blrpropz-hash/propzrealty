import type { LucideIcon } from "lucide-react";
import {
  ArrowUpDown,
  Baby,
  Bell,
  Bike,
  BookOpen,
  Building2,
  Car,
  CloudRain,
  Dog,
  Dumbbell,
  Droplets,
  Flame,
  Footprints,
  Gamepad2,
  Heart,
  Lock,
  Plug,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Trees,
  Trophy,
  Users,
  UtensilsCrossed,
  Waves,
  Wifi,
} from "lucide-react";

type AmenityIconRule = { test: (label: string) => boolean; Icon: LucideIcon };

const AMENITY_ICON_RULES: AmenityIconRule[] = [
  { test: (l) => /swim|pool|aqua/i.test(l), Icon: Waves },
  { test: (l) => /club\s*house|community\s*hall|party\s*hall/i.test(l), Icon: Building2 },
  { test: (l) => /gym|fitness|workout|health\s*club/i.test(l), Icon: Dumbbell },
  { test: (l) => /jog|walk|track|cycling|cycle/i.test(l), Icon: Footprints },
  { test: (l) => /child|kid|play\s*area|crèche|creche|day\s*care/i.test(l), Icon: Baby },
  { test: (l) => /garden|landscape|lawn|green|park|tree/i.test(l), Icon: Trees },
  { test: (l) => /power\s*backup|generator|dg\s|ups/i.test(l), Icon: Plug },
  { test: (l) => /security|cctv|surveillance|gated|guard/i.test(l), Icon: Shield },
  { test: (l) => /park(ing)?|car\s*park|basement\s*park|valet/i.test(l), Icon: Car },
  { test: (l) => /tennis|badminton|squash|sports\s*court|court/i.test(l), Icon: Trophy },
  { test: (l) => /indoor\s*game|billiard|snooker|table\s*tennis|games?\s*room/i.test(l), Icon: Gamepad2 },
  { test: (l) => /multipurpose|multi-purpose|banquet|amphitheatre|amphitheater/i.test(l), Icon: Users },
  { test: (l) => /spa|sauna|steam|jacuzzi/i.test(l), Icon: Flame },
  { test: (l) => /yoga|meditat|wellness/i.test(l), Icon: Heart },
  { test: (l) => /library|reading/i.test(l), Icon: BookOpen },
  { test: (l) => /concierge|reception|lobby\s*service/i.test(l), Icon: Bell },
  { test: (l) => /lift|elevator/i.test(l), Icon: ArrowUpDown },
  { test: (l) => /wifi|wi-fi|internet|broadband/i.test(l), Icon: Wifi },
  { test: (l) => /rain\s*water|harvest|stp|sewage|water\s*treat/i.test(l), Icon: CloudRain },
  { test: (l) => /solar|renewable/i.test(l), Icon: Sun },
  { test: (l) => /ev\s|charging|electric\s*vehicle/i.test(l), Icon: Plug },
  { test: (l) => /retail|shop|convenience|grocery|mall/i.test(l), Icon: ShoppingBag },
  { test: (l) => /café|cafe|restaurant|food|dining|kitchen/i.test(l), Icon: UtensilsCrossed },
  { test: (l) => /pet|dog/i.test(l), Icon: Dog },
  { test: (l) => /skate|skating/i.test(l), Icon: Bike },
  { test: (l) => /theatre|theater|mini\s*theatre|av\s*room/i.test(l), Icon: Users },
  { test: (l) => /bbq|barbeque|outdoor\s*dining/i.test(l), Icon: Flame },
  { test: (l) => /water\s*supply|bore|softener/i.test(l), Icon: Droplets },
  { test: (l) => /intercom|smart\s*home|automation/i.test(l), Icon: Lock },
];

const DEFAULT_AMENITY_ICON: LucideIcon = Sparkles;

export function getAmenityIcon(label: string): LucideIcon {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return DEFAULT_AMENITY_ICON;
  for (const rule of AMENITY_ICON_RULES) {
    if (rule.test(normalized)) return rule.Icon;
  }
  return DEFAULT_AMENITY_ICON;
}

export function AmenityIcon({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  const Icon = getAmenityIcon(label);
  return <Icon className={className} aria-hidden />;
}
