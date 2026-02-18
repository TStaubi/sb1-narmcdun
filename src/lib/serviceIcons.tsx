import {
  Activity,
  Hand,
  Dumbbell,
  Brain,
  Droplets,
  Trophy,
  Scissors,
  Zap,
  Waves,
  Target,
  Gauge,
  CircleDot,
  Flame
} from 'lucide-react';

export const serviceIcons: Record<string, typeof Activity> = {
  'physiotherapie-kg': Activity,
  'manuelle-therapie': Hand,
  'kg-geraet-sensomotorik': Gauge,
  'bobath-kg-neuro': Brain,
  'lymphdrainage-kompression': Droplets,
  'sportphysiotherapie': Trophy,
  'kinesio-taping': Scissors,
  'klassisches-tape': Scissors,
  'lnb-schmerztherapie': Target,
  'osteopathische-techniken': Hand,
  'trx-training': Waves,
  'funktional-training': Dumbbell,
  'rip-trainer': Zap,
  'lang-kurzhantel': Dumbbell,
  'galileo-training': Gauge,
  'faszien-flossing': CircleDot,
};

export function getServiceIcon(slug: string) {
  return serviceIcons[slug] || Activity;
}
