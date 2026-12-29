import {
  House, Users, Skull, Flag, Sparkles, Map, BookOpen, Library, Package, Coins, UserRound, LogOut,
  Search, SlidersHorizontal, Pencil, Trash2, Plus, Save, X, ArrowLeft, ArrowRight, Menu, Settings,
  CalendarDays, FileText, Image, Network, ShieldCheck, Dices, Check, TriangleAlert, Info, LockKeyhole,
  LoaderCircle, ChevronDown, ChevronUp, RotateCcw, RefreshCw, ChevronsLeft, Minus, Backpack, MessageSquare, Swords, CircleHelp,
} from 'lucide-react';
import { iconDefinition, iconSizes } from '../design/icon-registry.js';
const glyphs = { central: House, agents: Users, threats: Skull, campaigns: Flag, architect: Sparkles, aria: Map,
  homebrews: BookOpen, public: Library, objects: Package, money: Coins, profile: UserRound, logout: LogOut,
  search: Search, filter: SlidersHorizontal, edit: Pencil, remove: Trash2, add: Plus, save: Save, close: X,
  back: ArrowLeft, forward: ArrowRight, menu: Menu, settings: Settings, calendar: CalendarDays, document: FileText,
  media: Image, relations: Network, canon: ShieldCheck, dice: Dices, check: Check, warning: TriangleAlert,
  info: Info, lock: LockKeyhole, loading: LoaderCircle, expand: ChevronDown, collapse: ChevronUp,
  restore: RotateCcw, refresh: RefreshCw, reset: ChevronsLeft, decrease: Minus, increase: Plus,
  inventory: Backpack, description: FileText, charisma: MessageSquare, attacks: Swords, unknown: CircleHelp };
export default function Icon({ name, size = 'action', label, className = '' }) {
  const definition = iconDefinition(name), pixels = typeof size === 'number' ? size : iconSizes[size] || 20;
  const accessibility = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  if (definition.source === 'game-icons') return <span {...accessibility} className={`tt-icon tt-game-icon ${className}`}
    style={{ width: pixels, height: pixels, maskImage: `url("${definition.src}")`, WebkitMaskImage: `url("${definition.src}")` }} />;
  const Glyph = glyphs[name] || CircleHelp;
  return <Glyph {...accessibility} className={`tt-icon ${className}`} size={pixels} strokeWidth={1.7} focusable="false" />;
}
