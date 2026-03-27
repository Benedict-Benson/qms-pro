import { defineNuxtPlugin } from '#app'
import {
  Shield, X, Plus, Calendar, AlertCircle, CheckCircle, XCircle,
  Bell, Settings, LogOut, ChevronDown, ChevronRight, Search,
  FileText, Users, Package, ClipboardList, BarChart2, Home,
  Edit, Trash2, Eye, Download, Upload, Filter, RefreshCw,
  AlertTriangle, Info, Check, Minus, ArrowRight, ArrowLeft,
  Clock, Tag, Link, Mail, Phone, MapPin, Building,
  LayoutDashboard, FlaskConical, Wrench, GraduationCap,
  File, PieChart, BarChart3,
} from 'lucide-vue-next'

export default defineNuxtPlugin((nuxtApp) => {
  const icons: Record<string, any> = {
    IconShield: Shield,
    IconX: X,
    IconPlus: Plus,
    IconCalendar: Calendar,
    IconAlertCircle: AlertCircle,
    IconCheckCircle: CheckCircle,
    IconXCircle: XCircle,
    IconBell: Bell,
    IconSettings: Settings,
    IconLogOut: LogOut,
    IconChevronDown: ChevronDown,
    IconChevronRight: ChevronRight,
    IconSearch: Search,
    IconFileText: FileText,
    IconUsers: Users,
    IconPackage: Package,
    IconClipboardList: ClipboardList,
    IconBarChart2: BarChart2,
    IconHome: Home,
    IconEdit: Edit,
    IconTrash2: Trash2,
    IconEye: Eye,
    IconDownload: Download,
    IconUpload: Upload,
    IconFilter: Filter,
    IconRefreshCw: RefreshCw,
    IconAlertTriangle: AlertTriangle,
    IconInfo: Info,
    IconCheck: Check,
    IconMinus: Minus,
    IconArrowRight: ArrowRight,
    IconArrowLeft: ArrowLeft,
    IconClock: Clock,
    IconTag: Tag,
    IconLink: Link,
    IconMail: Mail,
    IconPhone: Phone,
    IconMapPin: MapPin,
    IconBuilding: Building,
    // Sidebar icons
    IconLayoutDashboard: LayoutDashboard,
    IconChartBar: BarChart3,
    IconFlask: FlaskConical,
    IconTool: Wrench,
    IconSchool: GraduationCap,
    IconFile: File,
    IconChartPie: PieChart,
  }

  Object.entries(icons).forEach(([name, component]) => {
    nuxtApp.vueApp.component(name, component)
  })
})