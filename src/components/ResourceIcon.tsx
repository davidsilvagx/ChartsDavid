import {
  BarChart3,
  CalendarDays,
  Clock3,
  Crown,
  Film,
  Fingerprint,
  Heart,
  ImageDown,
  Library,
  Link2,
  Medal,
  Play,
  Radio,
  RefreshCcw,
  Settings2,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import type { ResourceId } from '../lib/workspacePrefs';
import { GramophoneIcon } from './Gramophone';

export function ResourceIcon({ id, size = 18 }: { id: ResourceId; size?: number }) {
  switch (id) {
    case 'recap-stories':
      return <Play size={size} />;
    case 'recap-report':
      return <Sparkles size={size} />;
    case 'hall-of-fame':
      return <Crown size={size} />;
    case 'charts-weekly':
      return <BarChart3 size={size} />;
    case 'charts-live':
      return <Radio size={size} />;
    case 'charts-records':
      return <Medal size={size} />;
    case 'history-explorer':
      return <CalendarDays size={size} />;
    case 'weekly-card':
      return <ImageDown size={size} />;
    case 'studio':
      return <Film size={size} />;
    case 'awards':
      return <GramophoneIcon size={size + 2} />;
    case 'profile':
      return <Fingerprint size={size} />;
    case 'achievements':
      return <Trophy size={size} />;
    case 'compare':
      return <Users size={size} />;
    case 'insights':
      return <Sparkles size={size} />;
    case 'edition':
      return <Trophy size={size} />;
    case 'library':
      return <Library size={size} />;
    case 'favorites':
      return <Heart size={size} />;
    case 'catalog':
      return <Clock3 size={size} />;
    case 'platforms':
      return <Link2 size={size} />;
    case 'sync-devices':
      return <RefreshCcw size={size} />;
    case 'settings':
      return <Settings2 size={size} />;
  }
}
