import { queryClient } from "@/lib/queryClient";

import { CategoryBootShell } from "@/components/layout/CategoryBootShell";
import { lazy, Suspense, type ComponentType } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { SavedServicesProvider } from "@/hooks/useSavedServices";
import { AuthProvider } from "@/context/AuthContext";
import ScrollToTop from "@/components/layout/ScrollToTop";
import { InstallPWA } from "@/components/mobile/InstallPWA";
import { IOSAppPromo } from "@/components/mobile/IOSAppPromo";
import ErrorBoundary from "@/components/ErrorBoundary";
import ReviewPrompt from "./components/reviews/ReviewPrompt";

// Lazy load routes so each page downloads only the code it needs.
const Index = lazy(() => import("./pages/Index"));
const LocationLanding = lazy(() => import("./pages/LocationLanding"));
const ServicesDetail = lazy(() => import("./pages/ServicesDetail"));
// /service-search was a second search page that loaded every matching service in one
// request. The catalogue reads the same q, category and city parameters and pages its results.
const ServiceSearchRedirect = () => <Navigate to={{ pathname: "/services", search: useLocation().search }} replace />;
const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const Search = lazy(() => import("./pages/Search"));
const Saved = lazy(() => import("./pages/Saved"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Vip = lazy(() => import("./pages/Vip"));
const SmsLink = lazy(() => import("./pages/SmsLink"));
const DriverRequest = lazy(() => import("./pages/DriverRequest"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const UpdatePassword = lazy(() => import("./pages/UpdatePassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AddService = lazy(() => import("./pages/AddService"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Book = lazy(() => import("./pages/Book"));
const MechanicProfile = lazy(() => import("./pages/MechanicProfile"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Chat = lazy(() => import("./pages/Chat"));
const Laundries = lazy(() => import("./pages/Laundries"));
const FuelImporters = lazy(() => import("./pages/FuelImporters"));
const FuelBrands = lazy(() => import("./pages/FuelBrands"));
const Community = lazy(() => import("./pages/Community"));
const Mechanics = lazy(() => import("./pages/Mechanics"));
const ServiceCategory = lazy(() => import("./pages/ServiceCategory"));
const CategoryList = lazy(() => import("./pages/CategoryList"));
const ModelLanding = lazy(() => import("./pages/ModelLanding"));
const BrandLanding = lazy(() => import("./pages/BrandLanding"));
const BrandIndex = lazy(() => import("./pages/BrandIndex"));
const Map = lazy(() => import("./pages/Map"));
const Vacancies = lazy(() => import("./pages/Vacancies"));
const VacancyDetail = lazy(() => import("./pages/VacancyDetail"));
const Leasing = lazy(() => import("./pages/Leasing"));
const Dealers = lazy(() => import("./pages/Dealers"));
const Insurance = lazy(() => import("./pages/Insurance"));
const AddListing = lazy(() => import("./pages/AddListing"));
const OrderParts = lazy(() => import("./pages/OrderParts"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const EvacuatorLanding = lazy(() => import("./pages/EvacuatorLanding"));
const SeoSolutionLanding = lazy(() => import("./pages/SeoSolutionLanding"));
const EnglishServiceLanding = lazy(() => import("./pages/EnglishServiceLanding"));



interface AppProps {
  initialHomeComponent?: ComponentType;
  initialServiceComponent?: ComponentType;
  initialFuelComponent?: ComponentType;
  initialMapComponent?: ComponentType;
  queryClientOverride?: QueryClient;
}

function App({ initialHomeComponent, initialServiceComponent, queryClientOverride, initialFuelComponent, initialMapComponent }: AppProps = {}) {
  const HomePage = initialHomeComponent || Index;
  const ServicePage = initialServiceComponent || ServiceDetail;
  const FuelPage = initialFuelComponent || FuelImporters;
  const MapPage = initialMapComponent || Map;
  return (
    <QueryClientProvider client={queryClientOverride || queryClient}>
      <HelmetProvider>
        <TooltipProvider>
            <Toaster />
            <InstallPWA />
            <IOSAppPromo />
          <BrowserRouter>
            <ScrollToTop />
            <AuthProvider>
              <SavedServicesProvider>
              <ErrorBoundary>
                <Suspense fallback={<CategoryBootShell />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/services" element={<ServicesDetail />} />
                  <Route path="/city/:citySlug" element={<LocationLanding />} />
                  <Route path="/category/:categorySlug/city/:citySlug" element={<LocationLanding />} />
                  <Route path="/mechanic" element={<Mechanics />} />
                  <Route path="/service-search" element={<ServiceSearchRedirect />} />
                  <Route path="/service/:id" element={<ServicePage />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/saved" element={<Saved />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/map" element={<MapPage />} />
                  <Route path="/map/:tab" element={<MapPage />} />
                  <Route path="/laundries" element={<Laundries />} />
                  <Route path="/fuel-importers" element={<FuelPage />} />
                  <Route path="/fuel-prices/company/:company" element={<FuelPage />} />
                  <Route path="/fuel-prices/self-service/:fuelType" element={<FuelPage />} />
                  <Route path="/fuel-prices/:fuelType" element={<FuelPage />} />
                  <Route path="/fuel-brands" element={<FuelBrands />} />
                  <Route path="/community" element={<Community />} />
                  <Route path="/vacancies" element={<Vacancies />} />
                  <Route path="/vacancy/:id" element={<VacancyDetail />} />
                  <Route path="/leasing" element={<Leasing />} />
                  <Route path="/dealers" element={<Dealers />} />
                  <Route path="/insurance" element={<Insurance />} />
                  <Route path="/add-listing" element={<AddListing />} />
                  <Route path="/order-parts" element={<OrderParts />} />
                  <Route path="/evakuatori" element={<EvacuatorLanding />} />
                  <Route path="/evakuatori/:citySlug" element={<EvacuatorLanding />} />
                  <Route path="/servisi" element={<SeoSolutionLanding />} />
                  <Route path="/servisi/:topicSlug" element={<SeoSolutionLanding />} />

                  {/* Multilingual English (/en/*) & Russian (/ru/*) SEO Hubs & Catalogues */}
                  <Route path="/en" element={<EnglishServiceLanding />} />
                  <Route path="/ru" element={<EnglishServiceLanding />} />
                  {["/en", "/ru"].flatMap((prefix) => [
                    <Route key={`${prefix}/services`} path={`${prefix}/services`} element={<ServicesDetail />} />,
                    <Route key={`${prefix}/service`} path={`${prefix}/service/:id`} element={<ServicePage />} />,
                    <Route key={`${prefix}/city`} path={`${prefix}/city/:citySlug`} element={<LocationLanding />} />,
                    <Route key={`${prefix}/cat-city`} path={`${prefix}/category/:categorySlug/city/:citySlug`} element={<LocationLanding />} />,
                    <Route key={`${prefix}/category`} path={`${prefix}/category`} element={<CategoryList />} />,
                    <Route key={`${prefix}/category-slug`} path={`${prefix}/category/:categorySlug`} element={<ServiceCategory />} />,
                    <Route key={`${prefix}/brand`} path={`${prefix}/brand`} element={<BrandIndex />} />,
                    <Route key={`${prefix}/brand-slug`} path={`${prefix}/brand/:brandSlug`} element={<BrandLanding />} />,
                    <Route key={`${prefix}/model`} path={`${prefix}/brand/:brandSlug/model/:modelSlug`} element={<ModelLanding />} />,
                    <Route key={`${prefix}/model-cat`} path={`${prefix}/brand/:brandSlug/model/:modelSlug/service/:categorySlug`} element={<ModelLanding />} />,
                    <Route key={`${prefix}/evakuatori`} path={`${prefix}/evakuatori`} element={<EvacuatorLanding />} />,
                    <Route key={`${prefix}/evakuatori-city`} path={`${prefix}/evakuatori/:citySlug`} element={<EvacuatorLanding />} />,
                    <Route key={`${prefix}/servisi`} path={`${prefix}/servisi`} element={<SeoSolutionLanding />} />,
                    <Route key={`${prefix}/servisi-slug`} path={`${prefix}/servisi/:topicSlug`} element={<SeoSolutionLanding />} />,
                    <Route key={`${prefix}/fuel`} path={`${prefix}/fuel-importers`} element={<FuelPage />} />,
                    <Route key={`${prefix}/fuel-co`} path={`${prefix}/fuel-prices/company/:company`} element={<FuelPage />} />,
                    <Route key={`${prefix}/fuel-ss`} path={`${prefix}/fuel-prices/self-service/:fuelType`} element={<FuelPage />} />,
                    <Route key={`${prefix}/fuel-type`} path={`${prefix}/fuel-prices/:fuelType`} element={<FuelPage />} />,
                    <Route key={`${prefix}/map`} path={`${prefix}/map`} element={<MapPage />} />,
                    <Route key={`${prefix}/map-tab`} path={`${prefix}/map/:tab`} element={<MapPage />} />,
                    <Route key={`${prefix}/request`} path={`${prefix}/request`} element={<DriverRequest />} />,
                    <Route key={`${prefix}/about`} path={`${prefix}/about`} element={<About />} />,
                    <Route key={`${prefix}/contact`} path={`${prefix}/contact`} element={<Contact />} />,
                    <Route key={`${prefix}/*`} path={`${prefix}/*`} element={<NotFound />} />,
                  ])}
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/vip" element={<Vip />} />
                  <Route path="/s/:code" element={<SmsLink />} />
                  <Route path="/request" element={<DriverRequest />} />
                  <Route path="/chat" element={<Chat />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/blog/:slug" element={<BlogPost />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/update-password" element={<UpdatePassword />} />
                  <Route path="/dashboard/*" element={<Dashboard />} />
                  <Route path="/add-service" element={<AddService />} />
                  <Route path="/book" element={<Book />} />
                  <Route path="/book/:mechanicId" element={<Book />} />
                  <Route path="/mechanic/:id" element={<MechanicProfile />} />
                  <Route path="/category" element={<CategoryList />} />
                  <Route path="/category/:categorySlug" element={<ServiceCategory />} />
                  <Route path="/category/:categorySlug/:district" element={<ServiceCategory />} />
                  <Route path="/brand" element={<BrandIndex />} />
                  <Route path="/brand/:brandSlug" element={<BrandLanding />} />
                  <Route path="/brand/:brandSlug/model/:modelSlug" element={<ModelLanding />} />
                  <Route path="/brand/:brandSlug/model/:modelSlug/service/:categorySlug" element={<ModelLanding />} />
                  <Route path="/brand/:brandSlug/model/:modelSlug/service/:categorySlug/district/:district" element={<ModelLanding />} />
                  <Route path="/brand/:brandSlug/:district" element={<BrandLanding />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
              </ErrorBoundary>
              <ErrorBoundary fallback={null}><ReviewPrompt /></ErrorBoundary>
              </SavedServicesProvider>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

export default App;
