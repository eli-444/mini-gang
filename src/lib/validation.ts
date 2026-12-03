import { z } from "zod";
import { ageRangeOptions } from "@/lib/age-options";
import { productCategoryValues } from "@/lib/product-categories";

const ageRangeSchema = z.enum(ageRangeOptions);
const productCategorySchema = z.enum(productCategoryValues);
export const productConditionSchema = z.enum(["beaucoup_aime", "bon", "tres_bon", "comme_neuf", "neuf_etiquettes", "neuf", "correct"]);
export const productStatusSchema = z.enum(["brouillon", "disponible", "hors_ligne", "reserve", "vendu", "archive"]);
export const productSeasonSchema = z.enum(["printemps_ete", "automne_hiver", "noel", "toutes_saisons"]);
const emptyStringToUndefined = (value: unknown) => (value === "" ? undefined : value);
const firstQueryValueOrUndefined = (value: unknown) =>
  emptyStringToUndefined(Array.isArray(value) ? value[0] : value);
const queryValuesOrUndefined = (value: unknown) => {
  if (value == null) return undefined;
  const values = (Array.isArray(value) ? value : [value])
    .flatMap((entry) => (typeof entry === "string" ? entry.split(",") : []))
    .map((entry) => entry.trim())
    .filter(Boolean);
  return values.length > 0 ? [...new Set(values)] : undefined;
};
const urlOrAbsolutePathSchema = z
  .string()
  .trim()
  .refine((value) => value.startsWith("/") || /^https?:\/\//.test(value), "URL invalide");

export const productFiltersSchema = z.object({
  q: z.preprocess(firstQueryValueOrUndefined, z.string().trim().max(120).optional()),
  shop_section: z.preprocess(firstQueryValueOrUndefined, z.enum(["vetements", "merch", "merche"]).optional()),
  categorie: z.preprocess(
    queryValuesOrUndefined,
    z.array(productCategorySchema).max(productCategoryValues.length).optional(),
  ),
  age_range: z.preprocess(queryValuesOrUndefined, z.array(ageRangeSchema).max(ageRangeOptions.length).optional()),
  genre: z.preprocess(
    queryValuesOrUndefined,
    z.array(z.enum(["femme", "homme", "mixte"])).max(3).optional(),
  ),
  brand: z.preprocess(firstQueryValueOrUndefined, z.string().trim().max(80).optional()),
  condition: z.preprocess(firstQueryValueOrUndefined, productConditionSchema.optional()),
  saison: z.preprocess(queryValuesOrUndefined, z.array(productSeasonSchema).max(4).optional()),
  size_label: z.preprocess(firstQueryValueOrUndefined, z.string().trim().max(30).optional()),
  min_price: z.preprocess(firstQueryValueOrUndefined, z.coerce.number().int().min(0).optional()),
  max_price: z.preprocess(firstQueryValueOrUndefined, z.coerce.number().int().min(0).optional()),
  sort: z.preprocess(firstQueryValueOrUndefined, z.enum(["newest", "price_asc", "price_desc"]).default("newest")),
  cursor: z.preprocess(firstQueryValueOrUndefined, z.string().optional()),
  limit: z.preprocess(firstQueryValueOrUndefined, z.coerce.number().int().min(1).max(48).default(24)),
});

export const checkoutItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

export const checkoutEmailSchema = z.string().trim().email("Adresse email invalide");

export const checkoutCreateSchema = z
  .object({
    provider: z.enum(["stripe", "twint"]),
    email: checkoutEmailSchema,
    items: z.array(checkoutItemSchema).min(1).max(20),
    promoCode: z.string().trim().max(40).optional().or(z.literal("")),
    fulfillmentMethod: z.enum(["shipping", "click_collect"]).default("shipping"),
    shipping: z.object({
      name: z.string().trim().min(2, "Nom complet requis").max(120),
      phone: z.string().trim().min(6, "Numéro de téléphone invalide").max(40),
      line1: z.string().trim().max(200).optional().or(z.literal("")),
      line2: z.string().trim().max(200).optional().or(z.literal("")),
      postalCode: z.string().trim().max(20).optional().or(z.literal("")),
      city: z.string().trim().max(100).optional().or(z.literal("")),
      country: z.string().trim().length(2).default("CH"),
    }),
    acceptTerms: z.literal(true),
  })
  .superRefine((data, context) => {
    if (data.fulfillmentMethod !== "shipping") return;
    if (!data.shipping.line1 || data.shipping.line1.length < 2) {
      context.addIssue({ code: "custom", path: ["shipping", "line1"], message: "Adresse requise" });
    }
    if (!data.shipping.postalCode || data.shipping.postalCode.length < 2) {
      context.addIssue({ code: "custom", path: ["shipping", "postalCode"], message: "NPA requis" });
    }
    if (!data.shipping.city || data.shipping.city.length < 2) {
      context.addIssue({ code: "custom", path: ["shipping", "city"], message: "Ville requise" });
    }
  });

export const checkoutCancelSchema = z.object({
  orderId: z.string().uuid(),
  cancellationToken: z.string().regex(/^[a-f0-9]{64}$/i),
  providerSessionId: z.string().trim().min(4).max(300).optional(),
});

export const promoCodeValidateSchema = z.object({
  code: z.string().trim().min(2).max(40),
  email: checkoutEmailSchema.optional(),
  items: z.array(checkoutItemSchema).min(1).max(20),
});

export const adminPromoCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_-]+$/i, "Code invalide"),
  percentage: z.coerce.number().int().min(1).max(90),
  active: z.boolean().default(true),
  uniqueUsage: z.boolean().default(true),
  expiresAt: z.string().trim().optional().or(z.literal("")),
});

export const adminPromoCodeUpdateSchema = z.object({
  active: z.boolean().optional(),
  percentage: z.coerce.number().int().min(1).max(90).optional(),
  uniqueUsage: z.boolean().optional(),
  expiresAt: z.string().trim().optional().or(z.literal("")),
});

export const adminPaymentSettingsSchema = z.object({
  merchant_bank_holder: z.string().trim().max(160).optional().or(z.literal("")),
  merchant_bank_name: z.string().trim().max(160).optional().or(z.literal("")),
  merchant_iban: z
    .string()
    .trim()
    .max(80)
    .regex(/^[A-Z0-9 ]*$/i, "IBAN invalide")
    .optional()
    .or(z.literal("")),
  card_payments_enabled: z.boolean().default(true),
  twint_payments_enabled: z.boolean().default(false),
  twint_merchant_id: z.string().trim().max(160).optional().or(z.literal("")),
  twint_api_base_url: z.string().trim().url().optional().or(z.literal("")),
  twint_api_key_reference: z.string().trim().max(160).optional().or(z.literal("")),
  shipping_fee_cents: z.coerce.number().int().min(0).max(5000).default(790),
  free_shipping_promo_enabled: z.boolean().default(false),
});

export const siteContentSettingsSchema = z.object({
  home_event_enabled: z.boolean().default(false),
  home_event_title: z.string().trim().max(160).optional().or(z.literal("")),
  home_event_text: z.string().trim().max(2000).optional().or(z.literal("")),
  home_event_image_path: z.string().trim().max(400).optional().or(z.literal("")),
  home_event_cta_label: z.string().trim().max(80).optional().or(z.literal("")),
  home_event_cta_url: urlOrAbsolutePathSchema.optional().or(z.literal("")),
  shop_enabled: z.boolean().default(true),
  shop_closed_message: z.string().trim().max(1000).optional().or(z.literal("")),
  shop_reopen_date: z.string().trim().max(40).optional().or(z.literal("")),
  sell_service_enabled: z.boolean().default(false),
  sell_closed_message: z.string().trim().max(1000).optional().or(z.literal("")),
  sell_conditions_text: z.string().trim().max(5000).optional().or(z.literal("")),
  sell_refused_brands_text: z.string().trim().max(5000).optional().or(z.literal("")),
  sell_explanation_text: z.string().trim().max(5000).optional().or(z.literal("")),
  orders_enabled: z.boolean().default(true),
  orders_closed_message: z.string().trim().max(1000).optional().or(z.literal("")),
  orders_reopen_date: z.string().trim().max(40).optional().or(z.literal("")),
});

export const adminProductSchema = z.object({
  title: z.string().trim().min(3).max(140),
  reference_code: z.string().trim().max(80).optional().or(z.literal("")),
  description: z.string().trim().max(3000).optional().or(z.literal("")),
  price_cents: z.coerce.number().int().min(50).max(50000),
  compare_at_price_cents: z.coerce.number().int().min(0).max(100000).optional().or(z.literal("")),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  condition: productConditionSchema,
  categorie: productCategorySchema,
  saison: productSeasonSchema.optional().or(z.literal("")),
  age_range: ageRangeSchema,
  size_label: z.string().trim().max(30).optional().or(z.literal("")),
  sex: z.enum(["femme", "homme", "enfant", "mixte"]),
  couleur: z.string().trim().max(60).optional().or(z.literal("")),
  matiere: z.string().trim().max(80).optional().or(z.literal("")),
  stock_location: z.string().trim().max(160).optional().or(z.literal("")),
  stock_quantity: z.coerce.number().int().min(0).max(10000).default(1),
  mis_en_avant: z.boolean().default(false),
  status: productStatusSchema.default("disponible"),
});

export const adminOrderStatusSchema = z.object({
  status: z.enum(["en_attente", "payee", "preparee", "envoyee", "livree", "annulee", "remboursee"]),
  internal_notes: z.string().trim().max(3000).optional(),
});

export const adminShipmentSchema = z.object({
  carrier: z.string().trim().min(2).max(120),
  tracking_number: z.string().trim().max(160).optional().or(z.literal("")),
  tracking_url: z.string().trim().url().optional().or(z.literal("")),
  status: z.enum(["preparation", "expediee", "livree", "incident"]).default("preparation"),
  shipped_at: z.string().datetime().optional().or(z.literal("")),
});

export const returnRequestSchema = z.object({
  order_id: z.string().uuid(),
  reason: z.string().trim().min(5).max(120),
  message: z.string().trim().min(10).max(3000),
});

export const adminReturnStatusSchema = z.object({
  status: z.enum(["demande", "accepte", "refuse", "rembourse", "clos"]),
  admin_notes: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const sellOrderItemSchema = z.object({
  category: z.string().trim().min(2).max(80),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  size_label: z.string().trim().max(30).optional().or(z.literal("")),
  age_range: z.string().trim().max(30).optional().or(z.literal("")),
  condition: z.enum(["new", "like_new", "very_good", "good", "fair"]),
  material: z.string().trim().max(80).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  image_paths: z.array(z.string().trim().min(3).max(400)).max(5).optional(),
});

export const sellOrderCreateSchema = z.object({
  shipping_provider: z.enum(["mondial_relay", "laposte", "internal"]),
  sender: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().email(),
    line1: z.string().trim().min(2).max(200),
    line2: z.string().trim().max(200).optional().or(z.literal("")),
    postalCode: z.string().trim().min(2).max(20),
    city: z.string().trim().min(2).max(100),
    country: z.string().trim().min(2).max(2).default("CH"),
  }),
  items: z.array(sellOrderItemSchema).min(10, "Minimum 10 vêtements par colis").max(50, "Maximum 50 vêtements par colis"),
});

export const sellOrderTrackingSchema = z.object({
  tracking_number: z.string().trim().min(3).max(120),
});

export const payoutRequestSchema = z.object({
  amount_cents: z.coerce.number().int().min(100),
});

export const adminSellOrderDecideSchema = z.object({
  items: z
    .array(
      z.object({
        item_id: z.string().uuid(),
        decision: z.enum(["accepted", "rejected"]),
        final_buyback_cents: z.coerce.number().int().min(0).max(50000),
      }),
    )
    .min(1),
});

export const sellerProfileUpdateSchema = z.object({
  full_name: z.string().trim().max(120).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  line1: z.string().trim().max(200).optional().or(z.literal("")),
  line2: z.string().trim().max(200).optional().or(z.literal("")),
  postal_code: z.string().trim().max(20).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  country: z.string().trim().max(2).optional().or(z.literal("")),
  iban_last4: z.string().trim().max(4).optional().or(z.literal("")),
  iban_encrypted: z.string().trim().max(600).optional().or(z.literal("")),
  notifications_email: z.boolean().optional(),
});
