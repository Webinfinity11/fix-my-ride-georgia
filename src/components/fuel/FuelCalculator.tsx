import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, Fuel } from "lucide-react";
import { useFuelImporters } from "@/hooks/useFuelImporters";
import { useLanguage } from "@/i18n/useLanguage";
import { formatFuelProductLabel } from "@/i18n/solutionTranslations";

const FuelCalculator = () => {
  const { lang } = useLanguage();
  const { data: importers = [] } = useFuelImporters({ english: true });
  const [amount, setAmount] = useState<string>("");
  const [selectedImporter, setSelectedImporter] = useState<string>("");
  const [selectedFuelType, setSelectedFuelType] = useState<string>("");

  const importer = importers.find((imp) => String(imp.id) === selectedImporter);
  const availableFuelTypes = importer?.fuelPrices || [];
  const selectedFuel = availableFuelTypes.find((f) => f.fuelType === selectedFuelType);
  const liters = amount && selectedFuel ? (parseFloat(amount) / selectedFuel.price).toFixed(2) : "0";

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-6">
        <Calculator className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold">
          {lang === "en" ? "Fuel Cost Calculator" : lang === "ru" ? "Калькулятор топлива" : "საწვავის კალკულატორი"}
        </h3>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="importer">
            {lang === "en" ? "Select Fuel Network" : lang === "ru" ? "Выберите сеть АЗС" : "აირჩიეთ კომპანია"}
          </Label>
          <Select value={selectedImporter} onValueChange={setSelectedImporter}>
            <SelectTrigger id="importer">
              <SelectValue
                placeholder={
                  lang === "en"
                    ? "Choose company..."
                    : lang === "ru"
                      ? "Выберите компанию..."
                      : "აირჩიეთ კომპანია..."
                }
              />
            </SelectTrigger>
            <SelectContent>
              {importers.map((imp) => (
                <SelectItem key={imp.id} value={String(imp.id)}>
                  {imp.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedImporter && availableFuelTypes.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="fuel-type">
              {lang === "en" ? "Fuel Grade" : lang === "ru" ? "Вид топлива" : "საწვავის ტიპი"}
            </Label>
            <Select value={selectedFuelType} onValueChange={setSelectedFuelType}>
              <SelectTrigger id="fuel-type">
                <SelectValue
                  placeholder={
                    lang === "en"
                      ? "Choose fuel grade..."
                      : lang === "ru"
                        ? "Выберите вид топлива..."
                        : "აირჩიეთ საწვავის ტიპი..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {availableFuelTypes.map((fuel) => (
                  <SelectItem key={fuel.fuelType} value={fuel.fuelType}>
                    {formatFuelProductLabel(fuel.fuelType, fuel.fuelTypeEnglish, lang)} - {fuel.price.toFixed(2)} ₾
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {selectedFuelType && (
          <div className="space-y-2">
            <Label htmlFor="amount">
              {lang === "en" ? "Amount (GEL)" : lang === "ru" ? "Сумма (₾)" : "თანხა (₾)"}
            </Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder={lang === "en" ? "e.g. 50" : lang === "ru" ? "напр.: 50" : "მაგ: 50"}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        )}

        {amount && selectedFuel && (
          <div className="mt-6 p-4 bg-primary/10 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Fuel className="w-5 h-5 text-primary" />
                <span className="text-sm text-muted-foreground">
                  {lang === "en" ? "You get:" : lang === "ru" ? "Вы получите:" : "მიიღებთ:"}
                </span>
              </div>
              <div className="text-2xl font-bold text-primary">
                {liters} {lang === "en" ? "L" : "ლ"}
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground text-right">
              {lang === "en" ? "Rate" : lang === "ru" ? "Цена" : "ფასი"}: {selectedFuel.price.toFixed(2)}{" "}
              {lang === "en" ? "GEL/L" : "₾/ლ"}
            </div>
          </div>
        )}

        {!selectedImporter && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            {lang === "en"
              ? "Select a fuel network to start calculating"
              : lang === "ru"
                ? "Выберите сеть АЗС для расчёта литров"
                : "აირჩიეთ კომპანია კალკულაციის დასაწყებად"}
          </div>
        )}
      </div>
    </Card>
  );
};

export default FuelCalculator;
