import {
  BookOpen,
  Coffee,
  CreditCard,
  FileText,
  Flag,
  Image as ImageIcon,
  Mail,
  Package,
  Shirt,
  Signpost,
  Sticker,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  "credit-card": CreditCard,
  "file-text": FileText,
  "book-open": BookOpen,
  image: ImageIcon,
  flag: Flag,
  sticker: Sticker,
  shirt: Shirt,
  coffee: Coffee,
  package: Package,
  mail: Mail,
  signpost: Signpost,
};

export function ProductIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = iconMap[name] ?? Package;
  return <Icon className={className} />;
}
