import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Minus, Loader2, AlertCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useFuelImporters } from "@/hooks/useFuelImporters";
import { useFuelHistory, supportsHistoricalData, getDateRangeOptions } from "@/hooks/useFuelHistory";
import type { CompanyName } from "@/services/fuelPricesApi";
import { useLanguage } from "@/i18n/useLanguage";
import { formatFuelProductLabel } from "@/i18n/solutionTranslations";

const FuelPriceHistory = ({
  selfService = false,
  initialCompany = "wissol",
  initialProduct = "",
  companyOnly = false,
}: {
  selfService?: boolean;
  initialCompany?: CompanyName;
  initialProduct?: string;
  companyOnly?: boolean;
}) => {
  const { lang } = useLanguage();
  const [selectedCompany, setSelectedCompany] = useState<CompanyName>(initialCompany);
  const [product, setSelectedFuelType] = useState(initialProduct);
  const [dateRange, setDateRange] = useState<number>(
    () =>
      getDateRangeOptions(initialCompany).find((option) => option.value === 30)?.value ??
      getDateRangeOptions(initialCompany)[0].value,
  );

  const { data: importers = [] } = useFuelImporters({ english: true });

  const companiesWithHistory = useMemo(() => {
    return importers.filter(
      (importer) =>
        supportsHistoricalData(importer.name) && (!selfService || importer.fuelPrices?.some(f => (f.selfServicePrice ?? 0) > 0)) && (!companyOnly || importer.name.toLowerCase() === initialCompany),
    );
  }, [importers, companyOnly, initialCompany, selfService]);

  const selectedImporter = useMemo(() => {
    return importers.find((imp) => imp.name.toLowerCase() === selectedCompany);
  }, [importers, selectedCompany]);

  const fuelTypes = (selectedImporter?.fuelPrices ?? []).filter(f => !selfService || (f.selfServicePrice ?? 0) > 0);
  const selectedFuelType = fuelTypes.find(f => f.fuelType === product)?.fuelType ?? fuelTypes[0]?.fuelType ?? "";

  const { data: historyData, isLoading, error } = useFuelHistory(
    selectedCompany,
    selectedFuelType,
    dateRange,
    Boolean(selectedFuelType),
    selfService,
  );

  const dateLocale = lang === "en" ? "en-US" : lang === "ru" ? "ru-RU" : "ka-GE";

  const chartData = useMemo(() => {
    if (!historyData?.data?.historicalPrices) return [];
    return historyData.data.historicalPrices.map((record) => ({
      date: new Date(record.date).toLocaleDateString(dateLocale, {
        month: "short",
        day: "numeric",
      }),
      price: record.price,
      fullDate: record.date,
    }));
  }, [historyData, dateLocale]);

  const priceTrend = useMemo(() => {
    if (!historyData?.data?.priceChange) return null;
    const change = historyData.data.priceChange;
    return {
      amount: change.amount,
      percentage: change.percentage,
      direction: change.amount > 0 ? "up" : change.amount < 0 ? "down" : "stable",
    };
  }, [historyData]);

  const dateRangeOptions = getDateRangeOptions(selectedCompany);
  const formatRangeLabel = (val: number, kaLabel: string) => {
    if (lang === "ka") return kaLabel;
    if (val >= 3650) return lang === "en" ? "All Time" : "За всё время";
    if (val === 365) return lang === "en" ? "1 Year" : "1 год";
    return lang === "en" ? `${val} Days` : `${val} дней`;
  };

  const selectedFuelObj = fuelTypes.find((f) => f.fuelType === selectedFuelType);
  const displaySelectedFuel = selectedFuelObj
    ? formatFuelProductLabel(selectedFuelObj.fuelType, selectedFuelObj.fuelTypeEnglish, lang)
    : selectedFuelType;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          {lang === "en" ? "Price History" : lang === "ru" ? "История цен" : "ფასების ისტორია"}
          <span className="text-sm font-normal">
            {selfService
              ? lang === "en"
                ? "Self-Service"
                : lang === "ru"
                  ? "Самообслуживание"
                  : "თვითმომსახურება"
              : lang === "en"
                ? "Standard"
                : lang === "ru"
                  ? "Стандарт"
                  : "სტანდარტული"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              {lang === "en" ? "Company" : lang === "ru" ? "Сеть АЗС" : "კომპანია"}
            </label>
            <Select
              value={selectedCompany}
              onValueChange={(value) => {
                setSelectedCompany(value as CompanyName);
                const options = getDateRangeOptions(value as CompanyName);
                setDateRange(options.find((option) => option.value === 30)?.value ?? options[0].value);
                setSelectedFuelType("");
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {companiesWithHistory.map((importer) => (
                  <SelectItem key={importer.id} value={importer.name.toLowerCase()}>
                    {importer.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {lang === "en" ? "Fuel Type" : lang === "ru" ? "Вид топлива" : "საწვავის ტიპი"}
            </label>
            <Select value={selectedFuelType} onValueChange={setSelectedFuelType}>
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    lang === "en" ? "Select fuel..." : lang === "ru" ? "Выберите топливо..." : "აირჩიეთ საწვავი..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {fuelTypes.map((fuel, index) => (
                  <SelectItem key={index} value={fuel.fuelType}>
                    {formatFuelProductLabel(fuel.fuelType, fuel.fuelTypeEnglish, lang)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {lang === "en" ? "Period" : lang === "ru" ? "Период" : "პერიოდი"}
            </label>
            <Select value={dateRange.toString()} onValueChange={(value) => setDateRange(parseInt(value))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dateRangeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value.toString()}>
                    {formatRangeLabel(option.value, option.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {priceTrend && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              {priceTrend.direction === "up" && <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />}
              {priceTrend.direction === "down" && <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />}
              {priceTrend.direction === "stable" && (
                <Minus className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
              )}
              <span className="text-xs sm:text-sm font-medium">
                {priceTrend.direction === "up" &&
                  (lang === "en" ? "Increase" : lang === "ru" ? "Рост" : "ზრდა")}
                {priceTrend.direction === "down" &&
                  (lang === "en" ? "Decrease" : lang === "ru" ? "Снижение" : "კლება")}
                {priceTrend.direction === "stable" &&
                  (lang === "en" ? "Unchanged" : lang === "ru" ? "Без изменений" : "სტაბილური")}
              </span>
            </div>
            <div className="text-xs sm:text-sm">
              <span
                className={
                  priceTrend.direction === "up"
                    ? "text-red-500"
                    : priceTrend.direction === "down"
                      ? "text-green-500"
                      : "text-muted-foreground"
                }
              >
                {priceTrend.amount > 0 ? "+" : ""}
                {priceTrend.amount.toFixed(2)} GEL ({priceTrend.percentage.toFixed(1)}%)
              </span>
              <span className="text-muted-foreground ml-1 sm:ml-2">
                {lang === "en"
                  ? "over selected period"
                  : lang === "ru"
                    ? "за выбранный период"
                    : "შერჩეულ პერიოდში"}
              </span>
            </div>
          </div>
        )}

        <div className="h-[300px] sm:h-[350px] md:h-[400px] w-full">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <AlertCircle className="w-8 h-8 sm:w-12 sm:h-12 text-destructive mb-2 sm:mb-4" />
              <p className="text-xs sm:text-sm text-muted-foreground">
                {lang === "en"
                  ? "Failed to load historical price data"
                  : lang === "ru"
                    ? "Не удалось загрузить историю цен"
                    : "ისტორიული მონაცემების ჩატვირთვისას მოხდა შეცდომა"}
              </p>
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <TrendingUp className="w-8 h-8 sm:w-12 sm:h-12 text-muted-foreground/40 mb-2 sm:mb-4" />
              <p className="text-xs sm:text-sm text-muted-foreground">
                {lang === "en"
                  ? "Historical price data is not available"
                  : lang === "ru"
                    ? "Исторические данные недоступны"
                    : "ისტორიული მონაცემები არ არის ხელმისაწვდომი"}
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                  interval="preserveStartEnd"
                  tickMargin={8}
                />
                <YAxis
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                  width={40}
                  label={{
                    value: lang === "en" ? "Price" : lang === "ru" ? "Цена" : "ფასი",
                    angle: -90,
                    position: "insideLeft",
                    style: { fill: "hsl(var(--muted-foreground))", fontSize: 11 },
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))", fontSize: "12px" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="price"
                  name={lang === "en" ? "Price (GEL)" : lang === "ru" ? "Цена (GEL)" : "ფასი (GEL)"}
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--primary))", r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {historyData && (
          <div className="text-xs text-muted-foreground text-center">
            {lang === "en"
              ? `Observations: ${historyData.data.totalRecords} records`
              : lang === "ru"
                ? `Данные: ${historyData.data.totalRecords} записей`
                : `მონაცემები: ${historyData.data.totalRecords} ჩანაწერი`}{" "}
            • {selectedImporter?.name} • {displaySelectedFuel}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FuelPriceHistory;
