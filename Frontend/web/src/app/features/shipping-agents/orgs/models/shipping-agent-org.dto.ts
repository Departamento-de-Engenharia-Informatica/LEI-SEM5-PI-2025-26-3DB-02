// ===============================
// VALUE OBJECTS
// ===============================
export interface NameDto {
  firstName: string;
  lastName: string;
}

export interface TaxNumberDto {
  entityID: string; // exactly 9 digits (backend validates)
}

export interface AddressDto {
  street: string;
  city: string;
  postalCode: string;
  country: string;
}


// ===============================
// MAIN DTOs
// ===============================
export interface ShippingAgentOrgDto {
  taxNumber: TaxNumberDto;
  address: AddressDto;
  name: NameDto;
}

export interface CreatingShippingAgentOrgDto {
  taxNumber: TaxNumberDto;
  address: AddressDto;
  name: NameDto;
}



export function wrapName(fullName: string): NameDto {
  if (!fullName || !fullName.trim()) return { firstName: "", lastName: "" };

  const normalized = fullName.trim().replace(/\s+/g, " ");
  const parts = normalized.split(" ");

  const firstName = parts[0];
  const lastName = parts.slice(1).join(" ");

  return { firstName, lastName };
}

export function flattenName(n?: NameDto | null): string {
  if (!n) return "";
  const parts = [n.firstName, n.lastName].filter(x => x?.trim());
  return parts.join(" ").trim();
}


export function wrapTaxNumber(raw: string): TaxNumberDto {
  return { entityID: raw.trim() };
}

export function flattenTaxNumber(t?: TaxNumberDto | null): string {
  return t?.entityID ?? "";
}


// ------ ADDRESS ------
export function wrapAddress(
  street: string,
  city: string,
  postalCode: string,
  country: string
): AddressDto {
  return {
    street: street.trim(),
    city: city.trim(),
    postalCode: postalCode.trim(),
    country: country.trim()
  };
}

export function flattenAddress(a?: AddressDto | null): string {
  if (!a) return "";
  return `${a.street}, ${a.city}, ${a.postalCode}, ${a.country}`;
}
