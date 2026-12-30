import React from "react";
import { Header } from "./Header";
import Footer from "./Footer";
import MobileBottomNav from "./MobileBottomNav";
import { SkipToContent } from "@/components/accessibility/SkipToContent";
import { AddListingFAB } from "./AddListingFAB";
import { useLanguage } from "@/i18n/useLanguage";

interface LayoutProps {
  children: React.ReactNode;
  hideListingButton?: boolean;
}

const Layout = ({ children, hideListingButton }: LayoutProps) => {
  const { lang } = useLanguage();
  const mainLabel =
    lang === "en" ? "Main content" : lang === "ru" ? "Основное содержимое" : "ძირითადი კონტენტი";
  return (
    <div className="min-h-screen flex flex-col">
      <SkipToContent />
      <Header />
      <main id="main-content" className="flex-grow pb-[70px] md:pb-0" role="main" aria-label={mainLabel}>
        {children}
      </main>
      <Footer />
      <MobileBottomNav />
      {!hideListingButton && <AddListingFAB />}
    </div>
  );
};

export default Layout;
