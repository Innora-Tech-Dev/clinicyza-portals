import {
  Activity, ArrowRight, ArrowUp, Award, Building2, Calendar, CalendarCheck, Check,
  ChevronDown, ChevronLeft, ChevronRight, Clock, CreditCard, Droplet, Eye, Feather,
  FileText, Gauge, Globe, Heart, Info, Lock, Mail, MapPin, Mars, Menu, MessageCircleHeart,
  MessageSquare, Mic, Minus, Moon, Phone, Pill, Plane, Plus, Quote, RefreshCw, Search,
  Share2, ShieldCheck, SlidersHorizontal, Smile, Sparkles, Star, Stethoscope, Sun,
  Thermometer, TriangleAlert, Upload, User, Users, Venus, Video, Wind, X,
  // Portal shell & admin/doctor/patient screens
  House, Flag, Zap, Hospital, Monitor, Shield, Repeat, ClipboardList, Undo2, Tag, LayoutGrid,
  Store, Earth, Scale, Megaphone, Image, Inbox, MailX, Terminal, Settings, LogOut, Bell,
  ChevronUp, Columns3, ListFilter, Download, Camera, CameraOff, MicOff, ScreenShare, PhoneOff,
  Folder, FlaskConical, ScanLine, BedSingle, FileSignature, Euro, CalendarClock, List, History,
  BookOpen, CircleHelp, CircleUser, Layers, Signal, Ban, CircleCheck, CircleX, CircleDot, Pencil,
  Trash2, Copy, EyeOff, Paperclip, Send, ArrowUpRight, ArrowDownRight, ArrowLeftRight, Keyboard,
  CornerDownLeft, PanelLeftClose, PanelLeftOpen, Syringe, HeartPulse, MessageCircle, Mails,
  FileClock, Wrench, Wallet, Receipt, ShieldAlert, RotateCw, Rows3, Rows4, CalendarDays,
  Ellipsis, Microscope, ArrowLeft, UserPlus, BadgeCheck, CircleAlert, Grid2x2, GripVertical, Archive,
} from "lucide-react";

/**
 * Design-system icon set (24px grid · 1.75px stroke · rounded caps).
 * Names match the labels in clinicyza-ui-design.pdf → "Icon set".
 */
const LINE_ICONS = {
  logo: MessageCircleHeart, video: Video, phone: Phone, mail: Mail, pin: MapPin,
  shield: ShieldCheck, lock: Lock, globe: Globe, heart: Heart, pill: Pill, doc: FileText,
  clock: Clock, calendar: Calendar, calcheck: CalendarCheck, star: Star, check: Check,
  arrow: ArrowRight, down: ChevronDown, right: ChevronRight, left: ChevronLeft, up: ArrowUp,
  user: User, users: Users, search: Search, menu: Menu, x: X, plus: Plus, minus: Minus,
  message: MessageSquare, upload: Upload, stetho: Stethoscope, thermo: Thermometer,
  droplet: Droplet, sun: Sun, wind: Wind, sparkle: Sparkles, activity: Activity,
  smile: Smile, moon: Moon, gauge: Gauge, plane: Plane, feather: Feather, venus: Venus,
  mars: Mars, mic: Mic, info: Info, alert: TriangleAlert, sliders: SlidersHorizontal,
  card: CreditCard, building: Building2, award: Award, eye: Eye, quote: Quote,
  refresh: RefreshCw, share: Share2,
  // ---- Portals ----
  grip: GripVertical, archive: Archive,
  home: House, flag: Flag, zap: Zap, hospital: Hospital, monitor: Monitor, shieldPlain: Shield,
  repeat: Repeat, clipboard: ClipboardList, undo: Undo2, tag: Tag, grid: LayoutGrid, store: Store,
  earth: Earth, scale: Scale, megaphone: Megaphone, image: Image, inbox: Inbox, mailX: MailX,
  terminal: Terminal, settings: Settings, logout: LogOut, bell: Bell, chevronUp: ChevronUp,
  columns: Columns3, filter: ListFilter, download: Download, camera: Camera, cameraOff: CameraOff,
  micOff: MicOff, screenShare: ScreenShare, phoneOff: PhoneOff, folder: Folder, flask: FlaskConical,
  scan: ScanLine, bed: BedSingle, signature: FileSignature, euro: Euro, calClock: CalendarClock,
  list: List, history: History, book: BookOpen, help: CircleHelp, userCircle: CircleUser,
  layers: Layers, signal: Signal, ban: Ban, circleCheck: CircleCheck, circleX: CircleX,
  circleDot: CircleDot, pencil: Pencil, trash: Trash2, copy: Copy, eyeOff: EyeOff, clip: Paperclip,
  send: Send, deltaUp: ArrowUpRight, deltaDown: ArrowDownRight, swap: ArrowLeftRight,
  keyboard: Keyboard, enter: CornerDownLeft, collapse: PanelLeftClose, expand: PanelLeftOpen,
  syringe: Syringe, heartPulse: HeartPulse, chat: MessageCircle, mails: Mails, fileClock: FileClock,
  wrench: Wrench, wallet: Wallet, receipt: Receipt, shieldAlert: ShieldAlert, retry: RotateCw,
  rowsComfortable: Rows3, rowsCompact: Rows4, calDays: CalendarDays, more: Ellipsis,
  microscope: Microscope, back: ArrowLeft, userPlus: UserPlus, verified: BadgeCheck,
  circleAlert: CircleAlert, apps: Grid2x2,
};

export const ICON_NAMES = Object.keys(LINE_ICONS);

export default function Icon({ name, size = 24, strokeWidth = 1.75, className, ...rest }) {
  const Line = LINE_ICONS[name];
  if (Line) {
    return (
      <Line
        size={size}
        strokeWidth={strokeWidth}
        absoluteStrokeWidth={false}
        className={className}
        aria-hidden="true"
        {...rest}
      />
    );
  }
  return null;
}
