import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Mail, Phone, MapPin, MessageSquare, Send, ExternalLink } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { LocalBusinessSchema } from "@/components/seo/StructuredData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/i18n/useLanguage";
import type { SiteLang } from "@/i18n/translations";

function buildContactFormSchema(lang: SiteLang) {
  return z.object({
    name: z.string().min(2, {
      message:
        lang === "en"
          ? "Name must be at least 2 characters"
          : lang === "ru"
            ? "Имя должно содержать минимум 2 символа"
            : "სახელი უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს",
    }),
    email: z.string().email({
      message:
        lang === "en"
          ? "Please enter a valid email address"
          : lang === "ru"
            ? "Введите корректный адрес эл. почты"
            : "გთხოვთ შეიყვანეთ სწორი ელ-ფოსტა",
    }),
    subject: z.string().min(5, {
      message:
        lang === "en"
          ? "Subject must be at least 5 characters"
          : lang === "ru"
            ? "Тема должна содержать минимум 5 символов"
            : "თემა უნდა შეიცავდეს მინიმუმ 5 სიმბოლოს",
    }),
    message: z.string().min(10, {
      message:
        lang === "en"
          ? "Message must be at least 10 characters"
          : lang === "ru"
            ? "Сообщение должно содержать минимум 10 символов"
            : "შეტყობინება უნდა შეიცავდეს მინიმუმ 10 სიმბოლოს",
    }),
    topic: z.string().min(1, {
      message:
        lang === "en"
          ? "Please select a message topic"
          : lang === "ru"
            ? "Выберите тип обращения"
            : "აირჩიეთ შეტყობინების ტიპი",
    }),
  });
}

type ContactFormValues = z.infer<ReturnType<typeof buildContactFormSchema>>;

const CONTACT_TOPICS: Record<SiteLang, { value: string; label: string }[]> = {
  ka: [
    { value: "general", label: "ზოგადი კითხვა" },
    { value: "technical", label: "ტექნიკური დახმარება" },
    { value: "mechanics", label: "ხელოსნები და სერვისები" },
    { value: "partnership", label: "თანამშრომლობა" },
    { value: "suggestion", label: "წინადადება/უკუკავშირი" },
    { value: "other", label: "სხვა" },
  ],
  en: [
    { value: "general", label: "General Inquiry" },
    { value: "technical", label: "Technical Support" },
    { value: "mechanics", label: "Mechanics & Auto Services" },
    { value: "partnership", label: "Partnership & Advertising" },
    { value: "suggestion", label: "Feedback / Suggestion" },
    { value: "other", label: "Other" },
  ],
  ru: [
    { value: "general", label: "Общий вопрос" },
    { value: "technical", label: "Техническая поддержка" },
    { value: "mechanics", label: "Мастера и автосервисы" },
    { value: "partnership", label: "Сотрудничество и реклама" },
    { value: "suggestion", label: "Отзыв / предложение" },
    { value: "other", label: "Другое" },
  ],
};

const OFFICE_LOCATIONS: Record<
  SiteLang,
  { city: string; address: string; phone: string; email: string; hours: string }[]
> = {
  ka: [
    {
      city: "თბილისი",
      address: "ვაჟა-ფშაველას გამზ. 76",
      phone: "+995 574 04 79 94",
      email: "tbilisi@fixup.ge",
      hours: "ორშ - პარ: 10:00 - 18:00",
    },
    {
      city: "ბათუმი",
      address: "ჭავჭავაძის ქ. 78",
      phone: "+995 574 04 79 94",
      email: "batumi@fixup.ge",
      hours: "ორშ - პარ: 10:00 - 18:00",
    },
  ],
  en: [
    {
      city: "Tbilisi",
      address: "76 Vazha-Pshavela Ave",
      phone: "+995 574 04 79 94",
      email: "tbilisi@fixup.ge",
      hours: "Mon - Fri: 10:00 - 18:00",
    },
    {
      city: "Batumi",
      address: "78 Chavchavadze St",
      phone: "+995 574 04 79 94",
      email: "batumi@fixup.ge",
      hours: "Mon - Fri: 10:00 - 18:00",
    },
  ],
  ru: [
    {
      city: "Тбилиси",
      address: "пр. Важа-Пшавела, 76",
      phone: "+995 574 04 79 94",
      email: "tbilisi@fixup.ge",
      hours: "Пн - Пт: 10:00 - 18:00",
    },
    {
      city: "Батуми",
      address: "ул. Чавчавадзе, 78",
      phone: "+995 574 04 79 94",
      email: "batumi@fixup.ge",
      hours: "Пн - Пт: 10:00 - 18:00",
    },
  ],
};

const FAQ_ITEMS: Record<SiteLang, { question: string; answer: string }[]> = {
  ka: [
    {
      question: "როგორ დავრეგისტრირდე როგორც ხელოსანი?",
      answer:
        "ხელოსნად დასარეგისტრირებლად, გთხოვთ შეხვიდეთ რეგისტრაციის გვერდზე, აირჩიოთ 'ხელოსანი' და შეავსოთ საჭირო ინფორმაცია თქვენს შესახებ, კვალიფიკაციასა და სერვისებზე.",
    },
    {
      question: "როგორ დავჯავშნო სერვისი?",
      answer:
        "სერვისის დასაჯავშნად, მოძებნეთ შესაბამისი ხელოსანი ძიების გვერდზე, აირჩიეთ სასურველი სერვისი და დაუკავშირდით ხელოსანს პირდაპირ ტელეფონით ან დატოვეთ მოთხოვნა.",
    },
    {
      question: "შემიძლია თუ არა შევცვალო ან გავაუქმო დაჯავშნა?",
      answer:
        "დიახ, შეგიძლიათ შეცვალოთ ან გააუქმოთ დაჯავშნა თქვენი პირადი კაბინეტის 'დაჯავშნები' განყოფილებაში. გაითვალისწინეთ, რომ გაუქმება შესაძლებელია სერვისის დაწყებამდე 24 საათით ადრე.",
    },
    {
      question: "რა ღირს სერვისები?",
      answer:
        "სერვისების ფასები განისაზღვრება ინდივიდუალურად თითოეული ხელოსნის მიერ. ფასები შეგიძლიათ ნახოთ ხელოსნის პროფილზე ან სერვისის დეტალებში.",
    },
    {
      question: "როგორ შეუძლია მომხმარებელს შეაფასოს სერვისი?",
      answer:
        "სერვისის შესრულების შემდეგ, მომხმარებელს შეუძლია შეაფასოს ხელოსანი და დატოვოს შეფასება სერვისის დეტალურ გვერდზე ან პირად კაბინეტში.",
    },
  ],
  en: [
    {
      question: "How do I find and contact a verified mechanic?",
      answer:
        "Browse services by category, city, or car brand on FixUp.ge, open any service listing to reveal the mechanic's direct phone number, or call our free concierge hotline at +995 574 04 79 94.",
    },
    {
      question: "Is 24/7 tow truck and emergency roadside assistance available?",
      answer:
        "Yes! Our 24/7 tow truck (flatbed and crane manipulator) and mobile mechanic network operates across Tbilisi, Batumi, Kutaisi, Rustavi, and major highways.",
    },
    {
      question: "How much do auto repair services cost on FixUp?",
      answer:
        "Each mechanic sets transparent GEL rates shown directly on the service card. Calling FixUp's concierge matching hotline is completely free for drivers.",
    },
    {
      question: "How can an auto workshop or mechanic list services on FixUp.ge?",
      answer:
        "Click 'Add Service' in the top menu, register as a mechanic, and publish your workshop's services, photos, location, and phone number for free.",
    },
    {
      question: "How do customer reviews work?",
      answer:
        "Registered drivers can rate mechanics from 1 to 5 stars and leave verified written feedback directly on any service page.",
    },
  ],
  ru: [
    {
      question: "Как найти и связаться с проверенным автомехаником?",
      answer:
        "Выберите нужную категорию ремонта, город или марку автомобиля в каталоге FixUp.ge, откройте карточку услуги для просмотра прямого телефона мастера или позвоните на бесплатную горячую линию +995 574 04 79 94.",
    },
    {
      question: "Работает ли эвакуатор и выездная автопомощь 24/7?",
      answer:
        "Да, служба эвакуации (платформа и манипулятор) и выездные мастера (шиномонтаж, автоэлектрик, прикуривание авто) работают круглосуточно в Тбилиси, Батуми, Кутаиси, Рустави и на трассах.",
    },
    {
      question: "Сколько стоят услуги автосервисов на платформе?",
      answer:
        "Цены в лари (₾) указываются непосредственно мастерами и СТО в карточках услуг. Подбор специалиста через горячую линию FixUp для водителей полностью бесплатный.",
    },
    {
      question: "Как мастеру или СТО добавить свои услуги на FixUp.ge?",
      answer:
        "Нажмите «Добавить сервис» в верхнем меню, зарегистрируйтесь как мастер и бесплатно разместите описание услуг, цены, фотографии и локацию на карте.",
    },
    {
      question: "Как оставить отзыв об автосервисе?",
      answer:
        "Авторизованные пользователи могут поставить оценку от 1 до 5 звёзд и оставить отзыв прямо на странице конкретной услуги.",
    },
  ],
};

const Contact = () => {
  const { lang, lPath } = useLanguage();
  const { user } = useAuth();
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const schema = useMemo(() => buildContactFormSchema(lang), [lang]);
  const contactTopics = CONTACT_TOPICS[lang];
  const officeLocations = OFFICE_LOCATIONS[lang];
  const faqItems = FAQ_ITEMS[lang];

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user ? `${user.firstName} ${user.lastName}` : "",
      email: user?.email || "",
      subject: "",
      message: "",
      topic: "",
    },
  });

  const onSubmit = async (data: ContactFormValues) => {
    setFormSubmitting(true);
    try {
      const { error } = await supabase.rpc("submit_contact_message", {
        p_name: data.name,
        p_email: data.email,
        p_subject: data.subject,
        p_message: data.message,
        p_topic: data.topic,
        p_user_id: user?.id || null,
      });

      if (error) throw error;

      toast.success(
        lang === "en"
          ? "Your message has been sent!"
          : lang === "ru"
            ? "Ваше сообщение успешно отправлено!"
            : "თქვენი შეტყობინება გაიგზავნა",
      );
      form.reset({
        name: user ? `${user.firstName} ${user.lastName}` : "",
        email: user?.email || "",
        subject: "",
        message: "",
        topic: "",
      });
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error(
        lang === "en"
          ? "Failed to send message. Please try calling us."
          : lang === "ru"
            ? "Не удалось отправить сообщение. Пожалуйста, позвоните нам."
            : "შეტყობინების გაგზავნა ვერ მოხერხდა",
      );
    } finally {
      setFormSubmitting(false);
    }
  };

  const canonicalUrl = `https://fixup.ge${lPath("/contact")}`;
  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={
          lang === "en"
            ? "Contact FixUp.ge — 24/7 Hotline & Support in Georgia"
            : lang === "ru"
              ? "Контакты FixUp.ge — горячая линия и поддержка в Грузии"
              : "კონტაქტი — FixUp.ge"
        }
        description={
          lang === "en"
            ? "Contact FixUp.ge in Tbilisi & Batumi. 24/7 mechanic matching & roadside hotline: +995 574 04 79 94."
            : lang === "ru"
              ? "Свяжитесь с командой FixUp.ge в Тбилиси и Батуми. Горячая линия подбора автосервиса и эвакуатора: +995 574 04 79 94."
              : "დაგვიკავშირდით FixUp.ge-ს გუნდთან თბილისსა და ბათუმში. საკონტაქტო ტელეფონი: +995 574 04 79 94."
        }
        keywords="contact fixup, auto repair hotline georgia, კონტაქტი, ავტოხელოსანი, ტელეფონი"
        url={canonicalUrl}
        canonical={canonicalUrl}
      />
      {officeLocations.map((o) => (
        <LocalBusinessSchema
          key={o.city}
          name={`FixUp — ${o.city}`}
          address={{ streetAddress: o.address, addressLocality: o.city, addressCountry: "GE" }}
          telephone={o.phone}
          url={canonicalUrl}
          openingHours={["Mo-Fr 10:00-18:00"]}
        />
      ))}
      <Header />

      <main className="flex-grow bg-muted py-12">
        <div className="container mx-auto px-4">
          {/* Hero Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">
              {lang === "en" ? "Contact Us" : lang === "ru" ? "Свяжитесь с нами" : "დაგვიკავშირდით"}
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {lang === "en"
                ? "Need help finding a car mechanic, ordering a 24/7 tow truck, or partnering with FixUp? Call +995 574 04 79 94 or send us a message below."
                : lang === "ru"
                  ? "Нужна помощь с подбором автосервиса, вызовом эвакуатора 24/7 или сотрудничеством? Позвоните по номеру +995 574 04 79 94 или напишите нам."
                  : "გაქვთ შეკითხვები ან გჭირდებათ დახმარება? ჩვენი გუნდი მზადაა დაგეხმაროთ. გამოგვიგზავნეთ შეტყობინება და უმოკლეს ვადაში გიპასუხებთ."}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
            {/* Contact Form */}
            <div className="lg:col-span-2">
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-2xl font-semibold mb-6">
                    {lang === "en" ? "Send Us a Message" : lang === "ru" ? "Напишите нам" : "მოგვწერეთ"}
                  </h2>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {lang === "en" ? "Full Name" : lang === "ru" ? "Имя и фамилия" : "სახელი და გვარი"}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={
                                    lang === "en"
                                      ? "Your full name"
                                      : lang === "ru"
                                        ? "Ваше имя и фамилия"
                                        : "თქვენი სახელი და გვარი"
                                  }
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {lang === "en" ? "Email" : lang === "ru" ? "Эл. почта" : "ელ-ფოსტა"}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={
                                    lang === "en"
                                      ? "you@example.com"
                                      : lang === "ru"
                                        ? "Ваш адрес эл. почты"
                                        : "თქვენი ელ-ფოსტა"
                                  }
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="topic"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {lang === "en" ? "Topic" : lang === "ru" ? "Тип обращения" : "შეტყობინების ტიპი"}
                              </FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue
                                      placeholder={
                                        lang === "en"
                                          ? "Select a topic"
                                          : lang === "ru"
                                            ? "Выберите тему"
                                            : "აირჩიეთ ტიპი"
                                      }
                                    />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {contactTopics.map((topic) => (
                                    <SelectItem key={topic.value} value={topic.value}>
                                      {topic.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="subject"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {lang === "en" ? "Subject" : lang === "ru" ? "Тема" : "თემა"}
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder={
                                    lang === "en"
                                      ? "Message subject"
                                      : lang === "ru"
                                        ? "Тема сообщения"
                                        : "შეტყობინების თემა"
                                  }
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              {lang === "en" ? "Message" : lang === "ru" ? "Сообщение" : "შეტყობინება"}
                            </FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder={
                                  lang === "en"
                                    ? "Write your message..."
                                    : lang === "ru"
                                      ? "Напишите ваше сообщение..."
                                      : "დაწერეთ თქვენი შეტყობინება..."
                                }
                                className="min-h-32"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={formSubmitting}>
                        {formSubmitting
                          ? lang === "en"
                            ? "Sending..."
                            : lang === "ru"
                              ? "Отправка..."
                              : "იგზავნება..."
                          : lang === "en"
                            ? "Send Message"
                            : lang === "ru"
                              ? "Отправить сообщение"
                              : "გაგზავნა"}
                        <Send className="ml-2 h-4 w-4" />
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <div>
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-2xl font-semibold mb-6">
                    {lang === "en"
                      ? "Contact Information"
                      : lang === "ru"
                        ? "Контактная информация"
                        : "საკონტაქტო ინფორმაცია"}
                  </h2>
                  <div className="space-y-6">
                    <div className="flex items-start">
                      <Phone className="h-5 w-5 text-primary mr-3 mt-0.5" />
                      <div>
                        <h3 className="font-medium">
                          {lang === "en" ? "Phone & 24/7 Hotline" : lang === "ru" ? "Телефон и горячая линия" : "ტელეფონი"}
                        </h3>
                        <a href="tel:+995574047994" className="text-muted-foreground hover:text-primary font-medium">
                          +995 574 04 79 94
                        </a>
                        <p className="text-sm text-muted-foreground">
                          {lang === "en"
                            ? "Mon - Fri: 10:00 - 18:00 (Roadside 24/7)"
                            : lang === "ru"
                              ? "Пн - Пт: 10:00 - 18:00 (Автопомощь 24/7)"
                              : "ორშ - პარ: 10:00 - 18:00"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <Mail className="h-5 w-5 text-primary mr-3 mt-0.5" />
                      <div>
                        <h3 className="font-medium">
                          {lang === "en" ? "Email" : lang === "ru" ? "Эл. почта" : "ელ-ფოსტა"}
                        </h3>
                        <a href="mailto:info@fixup.ge" className="block text-muted-foreground hover:text-primary">
                          info@fixup.ge
                        </a>
                        <a href="mailto:support@fixup.ge" className="block text-muted-foreground hover:text-primary">
                          support@fixup.ge
                        </a>
                      </div>
                    </div>

                    <Separator />

                    <h3 className="font-semibold text-lg">
                      {lang === "en" ? "Our Offices" : lang === "ru" ? "Наши офисы" : "ჩვენი ოფისები"}
                    </h3>

                    {officeLocations.map((office, index) => (
                      <div key={index} className="flex items-start">
                        <MapPin className="h-5 w-5 text-primary mr-3 mt-0.5" />
                        <div>
                          <h3 className="font-medium">{office.city}</h3>
                          <p className="text-muted-foreground">{office.address}</p>
                          <p className="text-muted-foreground">{office.phone}</p>
                          <p className="text-sm text-muted-foreground">{office.hours}</p>
                        </div>
                      </div>
                    ))}

                    <Separator />

                    <h3 className="font-semibold text-lg">
                      {lang === "en"
                        ? "Need a Mechanic Right Away?"
                        : lang === "ru"
                          ? "Нужен быстрый подбор мастера?"
                          : "გვიპასუხეთ სწრაფად"}
                    </h3>
                    <div className="flex items-start">
                      <MessageSquare className="h-5 w-5 text-primary mr-3 mt-0.5" />
                      <div>
                        <p className="text-muted-foreground">
                          {lang === "en"
                            ? "Leave a quick callback request with your car problem and our concierge will match you with a specialist."
                            : lang === "ru"
                              ? "Оставьте быструю заявку с описанием поломки, и наш оператор бесплатно подберёт проверенного мастера."
                              : "გჭირდებათ სწრაფი დახმარება ხელოსნის მოძიებაში? დატოვეთ მოთხოვნა და ჩვენი ოპერატორი დაგიკავშირდებათ."}
                        </p>
                        <Button variant="outline" className="mt-2" asChild>
                          <Link to={lPath("/request")}>
                            {lang === "en"
                              ? "Request Mechanic Callback"
                              : lang === "ru"
                                ? "Оставить заявку мастеру"
                                : "ხელოსნის მოთხოვნა"}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="mb-16">
            <h2 className="text-2xl font-semibold mb-6 text-center">
              {lang === "en"
                ? "Frequently Asked Questions"
                : lang === "ru"
                  ? "Часто задаваемые вопросы"
                  : "ხშირად დასმული კითხვები"}
            </h2>
            <div className="max-w-3xl mx-auto">
              {faqItems.map((faq, index) => (
                <div key={index} className="mb-4">
                  <button
                    className="flex justify-between items-center w-full px-4 py-3 bg-white rounded-lg shadow-sm hover:bg-gray-50 transition-all"
                    onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                  >
                    <span className="font-medium text-left">{faq.question}</span>
                    <span className="text-primary">{expandedFaq === index ? "−" : "+"}</span>
                  </button>
                  {expandedFaq === index && (
                    <div className="px-4 py-3 bg-white rounded-b-lg shadow-sm -mt-1 border-t">
                      <p className="text-muted-foreground">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Map Section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-2xl font-semibold">
                {lang === "en" ? "Our Location" : lang === "ru" ? "Наше расположение" : "ჩვენი მდებარეობა"}
              </h2>
              <a
                href="https://www.google.com/maps/search/?api=1&query=41.7252,44.7369"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                {lang === "en"
                  ? "Open in Google Maps"
                  : lang === "ru"
                    ? "Открыть в Google Maps"
                    : "Google Maps-ში გახსნა"}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm h-[360px]">
              <iframe
                title={
                  lang === "en"
                    ? "FixUp Tbilisi Office — 76 Vazha-Pshavela Ave"
                    : lang === "ru"
                      ? "Офис FixUp в Тбилиси — пр. Важа-Пшавела, 76"
                      : "FixUp თბილისის ოფისი — ვაჟა-ფშაველას გამზ. 76"
                }
                src="https://www.openstreetmap.org/export/embed.html?bbox=44.7269%2C41.7192%2C44.7469%2C41.7312&layer=mapnik&marker=41.7252%2C44.7369"
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Contact;
