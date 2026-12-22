import { useLanguage } from "@/i18n/useLanguage";

const BannerCallCTA = () => {
  const { lang } = useLanguage();
  const label =
    lang === "en"
      ? "Your Ad Space Here"
      : lang === "ru"
        ? "Место для вашей рекламы"
        : "შენი რეკლამის ადგილი";
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 text-center leading-tight text-primary-foreground">
      <p className="text-lg font-bold">{label}</p>
    </div>
  );
};

export default BannerCallCTA;
