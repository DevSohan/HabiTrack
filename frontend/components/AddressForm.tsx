"use client";

import { useEffect, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { Address } from "@/types";

export default function AddressForm({
  value,
  onChange,
}: {
  value: Address;
  onChange: (a: Address) => void;
}) {
  const [localAddress, setLocalAddress] = useState<Address>(value);
  const debouncedStreet = useDebounce(localAddress.street.trim(), 500);
  const debouncedZip = useDebounce(localAddress.zip_code.trim(), 500);

  useEffect(() => {
    setLocalAddress(value);
  }, [value]);

  useEffect(() => {
    const nextAddress = {
      ...value,
      street: debouncedStreet,
      house_number: localAddress.house_number,
      zip_code: debouncedZip,
      city: "Hamburg",
    };

    if (
      nextAddress.street === value.street &&
      nextAddress.house_number === value.house_number &&
      nextAddress.zip_code === value.zip_code &&
      value.city === "Hamburg"
    ) {
      return;
    }

    onChange(nextAddress);
  }, [debouncedStreet, debouncedZip, localAddress.house_number, onChange, value]);

  const handleInputChange =
    (field: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setLocalAddress((prev) => ({ ...prev, [field]: e.target.value, city: "Hamburg" }));
    };

  return (
    <div className="flex flex-col gap-2 p-4 bg-white w-64 rounded-md absolute top-3 right-3 z-[999]">
      <input
        className="w-full rounded-md border-2 border-gray-300 p-2"
        placeholder="Street"
        value={localAddress.street}
        onChange={handleInputChange("street")}
      />
      <input
        className="w-full rounded-md border-2 border-gray-300 p-2"
        placeholder="House No"
        value={localAddress.house_number}
        onChange={handleInputChange("house_number")}
      />
      <input
        className="w-full rounded-md border-2 border-gray-300 p-2"
        placeholder="ZIP"
        value={localAddress.zip_code}
        onChange={handleInputChange("zip_code")}
      />
      <input
        className="w-full rounded-md border-2 border-gray-300 p-2 disabled:bg-gray-100 disabled:cursor-not-allowed"
        placeholder="City"
        value="Hamburg"
        disabled
      />
      <p className="text-xs text-slate-500">Street and ZIP update automatically after a short pause.</p>
    </div>
  );
}
