import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export const AddListingFAB = () => {
  const { lang } = useLanguage();
  const label =
    lang === "en" ? "Add Free Listing" : lang === "ru" ? "Добавить бесплатно" : "დაამატე უფასოდ";
  return (
    <Button
      asChild
      size="sm"
      className="hidden lg:flex fixed bottom-5 right-5 z-40 rounded-full shadow-lg h-11 px-4 hover:scale-105 transition-transform"
    >
      <Link to="/add-listing">
        <Plus className="h-4 w-4 mr-1.5" />
        <span className="font-medium text-xs">{label}</span>
      </Link>
    </Button>
  );
};
