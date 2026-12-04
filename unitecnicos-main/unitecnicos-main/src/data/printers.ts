import { supabase } from "@/integrations/supabase/client";

export interface PrinterModel {
  id: string;
  name: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  models: PrinterModel[];
}

export type EquipmentType = "impressora" | "fragmentadora" | "scanner" | "isd" | "zebra" | "notebook" | "desktop" | "tablet" | "coletor" | "software";

export interface ServiceRecord {
  id: string;
  date: string;
  manufacturer: string;
  model: string;
  problem: string;
  solution: string;
  notes: string;
  photos?: string[];
  user_id?: string;
  active?: boolean;
  equipment_type?: EquipmentType;
}

// --- Manufacturers & Models ---

export async function loadManufacturers(): Promise<Manufacturer[]> {
  const { data: mfrs, error: mErr } = await supabase
    .from("manufacturers")
    .select("id, name")
    .order("name");

  if (mErr || !mfrs) return [];

  const { data: models, error: mdErr } = await supabase
    .from("printer_models")
    .select("id, name, manufacturer_id")
    .order("name");

  if (mdErr || !models) {
    return mfrs.map(m => ({ ...m, models: [] }));
  }

  return mfrs.map(m => ({
    ...m,
    models: models
      .filter(md => md.manufacturer_id === m.id)
      .map(md => ({ id: md.id, name: md.name })),
  }));
}

export async function addManufacturer(name: string): Promise<void> {
  await supabase.from("manufacturers").insert({ name });
}

export async function addModel(manufacturerId: string, modelName: string): Promise<void> {
  await supabase.from("printer_models").insert({
    manufacturer_id: manufacturerId,
    name: modelName,
  });
}

// --- Service Records ---

export async function loadServices(equipmentType?: EquipmentType): Promise<ServiceRecord[]> {
  let query = supabase
    .from("service_records")
    .select("*")
    .order("date", { ascending: false });

  if (equipmentType) {
    query = query.eq("equipment_type", equipmentType);
  }

  const { data, error } = await query;

  if (error || !data) return [];

  return data.map(r => ({
    id: r.id,
    date: r.date,
    manufacturer: r.manufacturer_name,
    model: r.model_name,
    problem: r.problem,
    solution: r.solution,
    notes: r.notes,
    photos: r.photos && r.photos.length > 0 ? r.photos : undefined,
    user_id: r.user_id ?? undefined,
    active: r.active ?? true,
    equipment_type: (r as any).equipment_type ?? "impressora",
  }));
}

export async function saveService(record: Omit<ServiceRecord, "id">, userId: string): Promise<void> {
  const insertData = {
    date: record.date,
    manufacturer_name: record.manufacturer,
    model_name: record.model,
    problem: record.problem,
    solution: record.solution,
    notes: record.notes,
    photos: record.photos ?? [],
    user_id: userId,
    equipment_type: record.equipment_type ?? "impressora",
  };

  const { error } = await supabase.from("service_records").insert(insertData);
  if (error) throw new Error("Falha ao salvar: " + error.message);

  // Audit log
  await supabase.from("audit_logs").insert({
    user_id: userId,
    action: "CREATE",
    table_name: "service_records",
    new_data: insertData,
  });
}

export async function updateService(record: ServiceRecord, userId: string): Promise<void> {
  const updateData = {
    manufacturer_name: record.manufacturer,
    model_name: record.model,
    problem: record.problem,
    solution: record.solution,
    notes: record.notes,
    photos: record.photos ?? [],
  };

  const { error: updateError } = await supabase
    .from("service_records")
    .update(updateData)
    .eq("id", record.id);

  if (updateError) {
    throw new Error("Falha ao salvar alterações: " + updateError.message);
  }

  await supabase.from("audit_logs").insert({
    user_id: userId,
    action: "UPDATE",
    table_name: "service_records",
    record_id: record.id,
    new_data: updateData,
  });
}

export async function deactivateService(id: string, userId: string): Promise<void> {
  await supabase.from("service_records").update({ active: false }).eq("id", id);

  await supabase.from("audit_logs").insert({
    user_id: userId,
    action: "DEACTIVATE",
    table_name: "service_records",
    record_id: id,
  });
}

export async function deleteService(id: string, userId: string): Promise<void> {
  const { data: old } = await supabase.from("service_records").select("*").eq("id", id).single();

  await supabase.from("service_records").delete().eq("id", id);

  await supabase.from("audit_logs").insert({
    user_id: userId,
    action: "DELETE",
    table_name: "service_records",
    record_id: id,
    old_data: old,
  });
}
