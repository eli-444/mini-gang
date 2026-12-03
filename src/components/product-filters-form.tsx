"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ageRangeOptions } from "@/lib/age-options";
import { productCategoryOptions } from "@/lib/product-categories";
import { productSeasonOptions } from "@/lib/product-options";

interface ProductFiltersFormProps {
  values: Record<string, string | string[] | undefined>;
}

function selectedValues(value: string | string[] | undefined) {
  return new Set(Array.isArray(value) ? value : value ? [value] : []);
}

export function ProductFiltersForm({ values }: ProductFiltersFormProps) {
  const router = useRouter();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const [key, value] of formData.entries()) {
      const stringValue = String(value).trim();
      if (stringValue) params.append(key, stringValue);
    }

    const query = params.toString();
    router.push(query ? `/boutique?${query}` : "/boutique");
  };

  return (
    <form onSubmit={submit} className="grid gap-4 text-[var(--mg-on-dark)] md:gap-5">
      {typeof values.shop_section === "string" ? <input type="hidden" name="shop_section" value={values.shop_section} /> : null}

      <label className="relative block">
        <span className="sr-only">Rechercher</span>
        <input
          name="q"
          defaultValue={typeof values.q === "string" ? values.q : ""}
          placeholder="Rechercher des articles"
          className="h-11 w-full rounded-full border-0 bg-[var(--mg-pop-sun)] px-5 pr-12 text-base font-black text-white placeholder:text-white/85 outline-none md:h-14 md:px-7 md:pr-14 md:text-lg"
        />
        <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-white" aria-label="Rechercher">
          <svg viewBox="0 0 24 24" className="h-6 w-6 md:h-8 md:w-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m16 16 4.2 4.2" />
          </svg>
        </button>
      </label>

      <div className="border-y border-white/45 py-3 md:py-4">
        <div className="mb-3 flex items-center justify-between text-base font-black md:text-xl">
          <span>Catégorie</span>
        </div>
        <div className="grid max-h-[17.5rem] gap-1.5 overflow-auto pr-1">
          {productCategoryOptions.map((category) => (
            <label key={category.value} className="flex items-center gap-2 text-[0.95rem] font-black leading-none md:text-lg">
              <input
                type="checkbox"
                name="categorie"
                value={category.value}
                defaultChecked={selectedValues(values.categorie).has(category.value)}
                className="h-4 w-4 rounded border-2 border-white bg-transparent accent-[var(--mg-pop-rose)]"
              />
              {category.label}
            </label>
          ))}
        </div>
      </div>

      <FilterCheckboxGroup
        name="age_range"
        label="Âge"
        value={values.age_range}
        options={ageRangeOptions.map((age) => ({ value: age, label: age }))}
      />
      <FilterCheckboxGroup
        name="genre"
        label="Genre"
        value={values.genre}
        options={[
          { value: "femme", label: "Fille" },
          { value: "homme", label: "Garçon" },
          { value: "mixte", label: "Mixte" },
        ]}
      />
      <FilterCheckboxGroup
        name="saison"
        label="Saison"
        value={values.saison}
        options={productSeasonOptions.map((season) => ({ value: season.value, label: season.label }))}
      />

      <div className="flex flex-wrap items-center gap-6 pt-1">
        <button type="submit" className="rounded-full bg-[var(--mg-pop-rose)] px-5 py-2 text-sm font-black text-white md:text-base">
          Filtrer
        </button>
        <Link href="/boutique" className="text-sm font-black underline md:text-base">
          Supprimer les filtres
        </Link>
      </div>
    </form>
  );
}

function FilterCheckboxGroup({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value?: string | string[];
  options: Array<{ value: string; label: string }>;
}) {
  const selected = selectedValues(value);

  return (
    <fieldset className="border-b border-white/45 pb-3">
      <legend className="text-base font-black md:text-xl">{label}</legend>
      <div className="mt-2 grid max-h-48 gap-1.5 overflow-auto pr-1">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2 text-sm font-black md:text-base">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={selected.has(option.value)}
              className="h-4 w-4 rounded border-2 border-white bg-transparent accent-[var(--mg-pop-rose)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
