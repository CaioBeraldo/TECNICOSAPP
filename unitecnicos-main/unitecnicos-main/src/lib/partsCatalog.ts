import type { PrinterComponent, PrinterProfile } from "@/data/printerParts";

export interface SupplierLink {
  name: string;
  url: string;
}

export interface BuiltinEditablePart {
  id: string;
  manufacturer: string;
  model: string;
  partName: string;
  partCode: string;
  observation: string;
  photos: string[];
  supplierLinks: SupplierLink[];
}

export interface BuiltinPartTarget {
  printerId: string;
  componentId: string;
}

export interface BuiltinPartOverride {
  partName: string;
  partCode: string;
  observation: string;
}

export type BuiltinPartOverrides = Record<string, BuiltinPartOverride>;

const BUILTIN_OVERRIDES_KEY = "builtin-parts-overrides-v1";
const BUILTIN_DELETIONS_KEY = "builtin-parts-deleted-v1";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? (JSON.parse(rawValue) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function buildBuiltinPartStorageKey(target: BuiltinPartTarget) {
  return `${target.printerId}::${target.componentId}`;
}

export function makeBuiltinPartId(target: BuiltinPartTarget) {
  return `builtin:${target.printerId}:${target.componentId}`;
}

export function parseBuiltinPartId(partId: string) {
  if (!partId.startsWith("builtin:")) return null;

  const [, printerId, componentId] = partId.split(":");
  if (!printerId || !componentId) return null;

  return { printerId, componentId };
}

export function loadBuiltinOverrides() {
  return readStorage<BuiltinPartOverrides>(BUILTIN_OVERRIDES_KEY, {});
}

export function saveBuiltinOverrides(overrides: BuiltinPartOverrides) {
  writeStorage(BUILTIN_OVERRIDES_KEY, overrides);
}

export function loadBuiltinDeletions() {
  return readStorage<string[]>(BUILTIN_DELETIONS_KEY, []);
}

export function saveBuiltinDeletions(deletedKeys: string[]) {
  writeStorage(BUILTIN_DELETIONS_KEY, deletedKeys);
}

export function mergeBuiltinCatalog(
  printers: PrinterProfile[],
  overrides: BuiltinPartOverrides,
  deletedKeys: string[],
) {
  const deletedSet = new Set(deletedKeys);

  return printers.map((printer) => ({
    ...printer,
    components: printer.components
      .filter((component) => {
        if (!component.code) return false;

        return !deletedSet.has(
          buildBuiltinPartStorageKey({ printerId: printer.id, componentId: component.id }),
        );
      })
      .map((component) => {
        const override = overrides[
          buildBuiltinPartStorageKey({ printerId: printer.id, componentId: component.id })
        ];

        return {
          ...component,
          label: override?.partName ?? component.label,
          code: override?.partCode ?? component.code,
          description: override?.observation ?? component.description,
        } satisfies PrinterComponent;
      }),
  }));
}

export function mapBuiltinPartToEditablePart(
  printer: Pick<PrinterProfile, "id" | "manufacturer" | "model">,
  component: Pick<PrinterComponent, "id" | "label" | "code" | "description">,
): BuiltinEditablePart {
  return {
    id: makeBuiltinPartId({ printerId: printer.id, componentId: component.id }),
    manufacturer: printer.manufacturer,
    model: printer.model,
    partName: component.label,
    partCode: component.code ?? "",
    observation: component.description,
    photos: [],
    supplierLinks: [],
  };
}