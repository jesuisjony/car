import {
  ArrowLeft,
  Bell,
  Calendar,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Home,
  Info,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  User,
  X,
  type LucideIcon,
} from 'lucide-react-native';

/**
 * Common Lucide exports for product-wide consistency.
 *
 * Name-based usage:
 * <Icon name="mapPin" className="text-primary-700" size={18} />
 *
 * Direct-import usage (preferred for stronger tree-shaking):
 * <Icon icon={MapPin} className="text-primary-700" strokeWidth={1.75} />
 */
// Keep this registry intentionally curated. For best tree-shaking, prefer direct
// icon imports when possible and only add string keys used by real UI screens.
export const iconRegistry = {
  arrowLeft: ArrowLeft,
  bell: Bell,
  calendar: Calendar,
  car: Car,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  circleAlert: CircleAlert,
  circleCheck: CircleCheck,
  clock: Clock,
  creditCard: CreditCard,
  edit3: Edit3,
  eye: Eye,
  eyeOff: EyeOff,
  home: Home,
  info: Info,
  loaderCircle: LoaderCircle,
  logOut: LogOut,
  mapPin: MapPin,
  menu: Menu,
  messageCircle: MessageCircle,
  phone: Phone,
  plus: Plus,
  search: Search,
  settings: Settings,
  shieldCheck: ShieldCheck,
  star: Star,
  trash2: Trash2,
  user: User,
  x: X,
} as const;

export type IconName = keyof typeof iconRegistry;
export type IconComponent = LucideIcon;

export {
  ArrowLeft,
  Bell,
  Calendar,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  Home,
  Info,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  User,
  X,
};
