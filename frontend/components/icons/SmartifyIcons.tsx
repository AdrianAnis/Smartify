import type { ComponentType, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement>;
export type IconComponent = ComponentType<IconProps>;

export {
  ChartColumnIcon as IconResult,
  CheckIcon as IconCheck,
  CirclePlayIcon as IconTutorial,
  CircleUserIcon as IconProfile,
  CreditCardIcon as IconBilling,
  EllipsisIcon as IconMore,
  FileCheckIcon as IconPaperCheck,
  FileIcon as IconPaper,
  FilePlusIcon as IconCreateQuiz,
  FileTextIcon as IconQuizzes,
  HouseIcon as IconHome,
  MessageSquareIcon as IconAssistant,
  MinusIcon as IconExcluded,
  PanelLeftCloseIcon as IconSidebarExpanded,
  PanelLeftOpenIcon as IconSidebarCollapsed,
  RefreshCwIcon as IconRemedial,
  SearchIcon as IconSearch,
  SettingsIcon as IconSettings,
  SmartphoneIcon as IconDevice,
  TableIcon as IconBlueprint,
  UploadIcon as IconUpload,
  UsersIcon as IconClasses,
  XIcon as IconClose,
} from "lucide-react";
