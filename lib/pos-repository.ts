import type { Model } from "mongoose";
import {
  initialData,
  type InventoryMovement as InventoryMovementData,
  type MenuItem as MenuItemData,
  type Order,
  type PaymentTransaction as PaymentTransactionData,
  type PosData,
  type Table,
} from "@/lib/pos-data";
import PosSnapshot from "@/models/pos-snapshot";
import InventoryMovement from "@/models/inventory-movement";
import MenuItemModel from "@/models/menu-item";
import PaymentTransaction from "@/models/payment-transaction";
import PosOrder from "@/models/pos-order";
import PosSettings from "@/models/pos-settings";
import PosTable from "@/models/pos-table";

let indexesReady: Promise<void> | null = null;
const ownedModels: Model<any>[] = [
  PosTable,
  MenuItemModel,
  PosOrder,
  PaymentTransaction,
  InventoryMovement,
];

async function ensurePosIndexes() {
  if (!indexesReady) {
    indexesReady = (async () => {
      for (const model of ownedModels) {
        const duplicateGroups = (await model
          .aggregate([
            { $sort: { updatedAt: -1, _id: 1 } },
            {
              $group: {
                _id: { ownerId: "$ownerId", id: "$id" },
                records: { $push: "$_id" },
                count: { $sum: 1 },
              },
            },
            { $match: { count: { $gt: 1 } } },
          ])
          .exec()) as Array<{ records: unknown[] }>;
        const duplicateIds = duplicateGroups.flatMap((group) => group.records.slice(1));
        if (duplicateIds.length) await model.deleteMany({ _id: { $in: duplicateIds } });
      }

      const settingsDuplicates = (await PosSettings.aggregate([
        { $sort: { updatedAt: -1, _id: 1 } },
        {
          $group: {
            _id: "$ownerId",
            records: { $push: "$_id" },
            count: { $sum: 1 },
          },
        },
        { $match: { count: { $gt: 1 } } },
      ]).exec()) as Array<{ records: unknown[] }>;
      const staleSettingsIds = settingsDuplicates.flatMap((group) => group.records.slice(1));
      if (staleSettingsIds.length)
        await PosSettings.deleteMany({ _id: { $in: staleSettingsIds } });

      await Promise.all([...ownedModels, PosSettings].map((model) => model.createIndexes()));
    })().catch((error: unknown) => {
      indexesReady = null;
      throw error;
    });
  }
  await indexesReady;
}

async function replaceCollection(
  model: Model<any>,
  ownerId: string,
  documents: Record<string, unknown>[],
) {
  const ownedDocuments: Array<Record<string, unknown> & { ownerId: string; id?: unknown }> =
    documents.map((document) => ({ ...document, ownerId }));
  if (ownedDocuments.length) {
    await model.bulkWrite(
      ownedDocuments.map((document) => ({
        updateOne: {
          filter: { ownerId, id: document.id },
          update: { $set: document },
          upsert: true,
        },
      })),
    );
    await model.deleteMany({ ownerId, id: { $nin: ownedDocuments.map(({ id }) => id) } });
  } else {
    await model.deleteMany({ ownerId });
  }
}

function toClientRecords<T>(records: Array<Record<string, unknown>>) {
  const seenIds = new Set<string>();
  return records.flatMap((record) => {
    const clientRecord = { ...record };
    delete clientRecord._id;
    delete clientRecord.__v;
    delete clientRecord.ownerId;
    delete clientRecord.updatedAt;
    const id = clientRecord.id;
    if (typeof id !== "string") return [clientRecord];
    if (seenIds.has(id)) return [];
    seenIds.add(id);
    return [clientRecord];
  }) as T[];
}

function normalizeData(data: PosData): PosData {
  return {
    ...initialData,
    ...data,
    tables: data.tables ?? initialData.tables,
    orders: data.orders ?? [],
    menuItems: data.menuItems ?? initialData.menuItems,
    transactions: data.transactions ?? [],
    unavailableMenuIds: data.unavailableMenuIds ?? [],
    categories: data.categories ?? initialData.categories,
    inventoryMovements: data.inventoryMovements ?? [],
  };
}

export async function savePosData(ownerId: string, rawData: PosData) {
  await ensurePosIndexes();
  const data = normalizeData(rawData);
  await replaceCollection(PosTable, ownerId, data.tables as unknown as Record<string, unknown>[]);
  await replaceCollection(MenuItemModel, ownerId, data.menuItems as unknown as Record<string, unknown>[]);
  await replaceCollection(PosOrder, ownerId, data.orders as unknown as Record<string, unknown>[]);
  await replaceCollection(PaymentTransaction, ownerId, data.transactions as unknown as Record<string, unknown>[]);
  await replaceCollection(InventoryMovement, ownerId, data.inventoryMovements as unknown as Record<string, unknown>[]);
  await PosSettings.findOneAndUpdate(
    { ownerId },
    { $set: { categories: data.categories, unavailableMenuIds: data.unavailableMenuIds } },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
}

export async function loadPosData(ownerId: string): Promise<PosData> {
  await ensurePosIndexes();
  let settings = await PosSettings.findOne({ ownerId }).lean();
  if (!settings) {
    const oldSnapshot =
      (await PosSnapshot.findOne({ key: ownerId }).lean()) ??
      (await PosSnapshot.findOne({ key: "workspace" }).lean());
    const oldData = oldSnapshot?.data as PosData | undefined;
    const seedData = normalizeData(oldData ?? initialData);
    await savePosData(ownerId, seedData);
    if (oldSnapshot) await PosSnapshot.deleteOne({ _id: oldSnapshot._id });
    settings = await PosSettings.findOne({ ownerId }).lean();
  }

  const [tables, menuItems, orders, transactions, inventoryMovements] = await Promise.all([
    PosTable.find({ ownerId }).select("-_id -__v -ownerId -createdAt -updatedAt").lean(),
    MenuItemModel.find({ ownerId }).select("-_id -__v -ownerId -createdAt -updatedAt").lean(),
    PosOrder.find({ ownerId }).select("-_id -__v -ownerId -updatedAt").lean(),
    PaymentTransaction.find({ ownerId }).select("-_id -__v -ownerId -updatedAt").lean(),
    InventoryMovement.find({ ownerId }).select("-_id -__v -ownerId -updatedAt").lean(),
  ]);
  return {
    tables: toClientRecords<Table>(tables),
    menuItems: toClientRecords<MenuItemData>(menuItems),
    orders: toClientRecords<Order>(orders),
    transactions: toClientRecords<PaymentTransactionData>(transactions),
    inventoryMovements: toClientRecords<InventoryMovementData>(inventoryMovements),
    categories: settings?.categories ?? initialData.categories,
    unavailableMenuIds: settings?.unavailableMenuIds ?? [],
  };
}
