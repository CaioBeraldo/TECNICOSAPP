import { describe, expect, it } from "vitest";
import { printerDatabase } from "@/data/printerParts";
import { buildBuiltinPartStorageKey, mergeBuiltinCatalog } from "@/lib/partsCatalog";

describe("mergeBuiltinCatalog", () => {
  it("aplica alterações salvas nas peças pré-cadastradas", () => {
    const printer = printerDatabase[0];
    const component = printer.components.find((item) => item.code);

    expect(component).toBeDefined();

    const partKey = buildBuiltinPartStorageKey({
      printerId: printer.id,
      componentId: component!.id,
    });

    const merged = mergeBuiltinCatalog(
      printerDatabase,
      {
        [partKey]: {
          partName: "Toner Atualizado",
          partCode: "COD-123",
          observation: "Descrição revisada",
        },
      },
      [],
    );

    const updatedComponent = merged
      .find((item) => item.id === printer.id)
      ?.components.find((item) => item.id === component!.id);

    expect(updatedComponent).toMatchObject({
      label: "Toner Atualizado",
      code: "COD-123",
      description: "Descrição revisada",
    });
  });

  it("remove peças pré-cadastradas marcadas como excluídas", () => {
    const printer = printerDatabase[0];
    const component = printer.components.find((item) => item.code);

    expect(component).toBeDefined();

    const partKey = buildBuiltinPartStorageKey({
      printerId: printer.id,
      componentId: component!.id,
    });

    const merged = mergeBuiltinCatalog(printerDatabase, {}, [partKey]);

    const removedComponent = merged
      .find((item) => item.id === printer.id)
      ?.components.find((item) => item.id === component!.id);

    expect(removedComponent).toBeUndefined();
  });
});