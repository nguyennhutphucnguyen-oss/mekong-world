import { countryFromProfile } from "./countries";
export const INTERFACE_LANGUAGE_CODES = ["vi", "en"] as const;
export type InterfaceLanguage = typeof INTERFACE_LANGUAGE_CODES[number];
export const INTERFACE_LANGUAGES = [{code: "vi" as const, name: "Tiếng Việt"}, {code: "en" as const, name: "English"}];
export function resolveInterfaceLanguage(value: string | null | undefined, country?: string | null): InterfaceLanguage {
  const code = value?.replaceAll("_", "-").toLowerCase().split("-")[0];
  return code === "vi" || code === "en" ? code : country && countryFromProfile(country) === "VN" ? "vi" : "en";
}
export function interfaceLocale(language: string) { return language === "vi" ? "vi-VN" : "en-US"; }