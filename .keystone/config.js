"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// features/keystone/access.ts
function isSignedIn({ session }) {
  return Boolean(session);
}
function hasFlag(session, flag2) {
  return session?.data?.role?.[flag2] === true;
}
function isStaff(session) {
  return hasFlag(session, "canAccessDashboard");
}
function seesAllYards(session) {
  return hasFlag(session, "canManageSettings");
}
function sessionYardIds(session) {
  return (session?.data?.yards || []).map((yard) => yard.id);
}
function canActOnYard(session, yardId) {
  if (!isStaff(session)) return false;
  if (seesAllYards(session)) return true;
  return Boolean(yardId) && sessionYardIds(session).includes(String(yardId));
}
function flag(name) {
  return ({ session }) => isStaff(session) && hasFlag(session, name);
}
function anyOf(...names) {
  return ({ session }) => isStaff(session) && names.some((name) => hasFlag(session, name));
}
function yardFilter(path2 = "yard") {
  const paths = Array.isArray(path2) ? path2 : [path2];
  return ({ session }) => {
    if (!isStaff(session)) return false;
    if (seesAllYards(session)) return true;
    const ids = sessionYardIds(session);
    const one3 = (p) => p.split(".").reduceRight((inner, key) => ({ [key]: inner }), { id: { in: ids } });
    return paths.length === 1 ? one3(paths[0]) : { OR: paths.map(one3) };
  };
}
function staffList({ read, create, update, delete: del, yard }) {
  const canRead = read || permissions.canAccessDashboard;
  const filter = yard ? yardFilter(yard) : void 0;
  return {
    operation: {
      query: canRead,
      create: create || denyAll,
      update: update || denyAll,
      delete: del || denyAll
    },
    ...filter ? { filter: { query: filter, update: filter, delete: filter } } : {}
  };
}
function appendOnlyList({ read, create, yard }) {
  return staffList({ read, create: create || denyAll, update: denyAll, delete: denyAll, yard });
}
var ROLE_FLAGS, permissions, denyAll, allowAll, commandOnlyField, serverOnlyField, rules;
var init_access = __esm({
  "features/keystone/access.ts"() {
    "use strict";
    ROLE_FLAGS = [
      "canAccessDashboard",
      "canManageTickets",
      "canGradeTickets",
      "canOverridePrices",
      "canVoidTickets",
      "canPaySellers",
      "canManageCashDrawers",
      "canApproveVariances",
      "canManagePricing",
      "canManageMaterials",
      "canManageSellers",
      "canManageAccounts",
      "canManageInventory",
      "canManageSales",
      "canManageDispatch",
      "canDriveJobs",
      "canManageCompliance",
      "canManageFinance",
      "canViewReports",
      "canManageSettings",
      "canManageStaff",
      "canManageOnboarding",
      "canSeeOtherPeople",
      "canEditOtherPeople",
      "canManagePeople",
      "canManageRoles"
    ];
    permissions = Object.fromEntries(
      ROLE_FLAGS.map((name) => [name, name === "canAccessDashboard" ? ({ session }) => isStaff(session) : flag(name)])
    );
    denyAll = () => false;
    allowAll = () => true;
    commandOnlyField = {
      access: { create: denyAll, update: denyAll },
      ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "read" } }
    };
    serverOnlyField = {
      access: { read: denyAll, create: denyAll, update: denyAll },
      ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "hidden" }, listView: { fieldMode: "hidden" } }
    };
    rules = {
      canReadPeople: ({ session }) => {
        if (!session) return false;
        if (hasFlag(session, "canSeeOtherPeople") || hasFlag(session, "canManageStaff")) return true;
        return { id: { equals: session.itemId } };
      },
      canUpdatePeople: ({ session }) => {
        if (!session) return false;
        if (hasFlag(session, "canEditOtherPeople") || hasFlag(session, "canManageStaff")) return true;
        return { id: { equals: session.itemId } };
      }
    };
  }
});

// features/keystone/models/trackingFields.ts
var import_fields, trackingFields;
var init_trackingFields = __esm({
  "features/keystone/models/trackingFields.ts"() {
    "use strict";
    import_fields = require("@keystone-6/core/fields");
    trackingFields = {
      createdAt: (0, import_fields.timestamp)({
        access: { read: () => true, create: () => false, update: () => false },
        validation: { isRequired: true },
        defaultValue: { kind: "now" },
        ui: {
          createView: { fieldMode: "hidden" },
          itemView: { fieldMode: "read" }
        }
      }),
      updatedAt: (0, import_fields.timestamp)({
        access: { read: () => true, create: () => false, update: () => false },
        db: { updatedAt: true },
        validation: { isRequired: true },
        defaultValue: { kind: "now" },
        ui: {
          createView: { fieldMode: "hidden" },
          itemView: { fieldMode: "read" }
        }
      })
    };
  }
});

// features/keystone/models/shared.ts
function status(values, defaultValue) {
  return (0, import_fields3.select)({
    type: "string",
    options: opts(...values),
    defaultValue,
    validation: { isRequired: true },
    isIndexed: true,
    ...commandOnlyField
  });
}
function choice(values, defaultValue, extra = {}) {
  return (0, import_fields3.select)({
    type: "string",
    options: opts(...values),
    ...defaultValue ? { defaultValue } : {},
    ...defaultValue ? { validation: { isRequired: true } } : {},
    ...extra
  });
}
var import_fields3, commandOnlyFieldText, staffRead, opts, weight, unitPrice, commandCents, commandJson, commandWeight, addressFields;
var init_shared = __esm({
  "features/keystone/models/shared.ts"() {
    "use strict";
    import_fields3 = require("@keystone-6/core/fields");
    init_access();
    commandOnlyFieldText = commandOnlyField;
    staffRead = { access: { read: ({ session }) => isStaff(session) } };
    opts = (...values) => values.map((value) => ({ value, label: value.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) }));
    weight = (extra = {}) => (0, import_fields3.decimal)({ precision: 14, scale: 2, ...extra });
    unitPrice = (extra = {}) => (0, import_fields3.decimal)({ precision: 14, scale: 5, ...extra });
    commandCents = () => (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true }, ...commandOnlyField });
    commandJson = (extra = {}) => (0, import_fields3.json)({ ...commandOnlyField, ...extra });
    commandWeight = () => (0, import_fields3.decimal)({ precision: 14, scale: 2, defaultValue: "0", validation: { isRequired: true }, ...commandOnlyField });
    addressFields = () => ({
      addressLine1: (0, import_fields3.text)(),
      addressLine2: (0, import_fields3.text)(),
      city: (0, import_fields3.text)(),
      region: (0, import_fields3.text)(),
      postalCode: (0, import_fields3.text)(),
      country: (0, import_fields3.text)({ defaultValue: "US" })
    });
  }
});

// features/keystone/models/catalog.ts
var import_core3, UNITS, publicOrStaff, MaterialCategory, Material, PriceList, PriceEntry;
var init_catalog = __esm({
  "features/keystone/models/catalog.ts"() {
    "use strict";
    import_core3 = require("@keystone-6/core");
    init_access();
    init_trackingFields();
    init_shared();
    UNITS = ["lb", "cwt", "net_ton", "gross_ton", "kg", "metric_tonne", "each"];
    publicOrStaff = (field) => ({ session }) => isStaff(session) ? true : { [field]: { equals: true } };
    MaterialCategory = (0, import_core3.list)({
      access: {
        operation: { query: allowAll, create: permissions.canManageMaterials, update: permissions.canManageMaterials, delete: permissions.canManageMaterials }
      },
      fields: {
        name: (0, import_fields3.text)({ validation: { isRequired: true } }),
        slug: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
        kind: choice(["ferrous", "non_ferrous", "electronics", "paper", "plastic", "glass", "other"], "non_ferrous"),
        sortOrder: (0, import_fields3.integer)({ defaultValue: 0 }),
        image: (0, import_fields3.image)({ storage: "my_images" }),
        materials: (0, import_fields3.relationship)({ ref: "Material.category", many: true }),
        ...trackingFields
      }
    });
    Material = (0, import_core3.list)({
      access: {
        operation: { query: allowAll, create: permissions.canManageMaterials, update: permissions.canManageMaterials, delete: permissions.canManageMaterials },
        filter: { query: publicOrStaff("isPublic") }
      },
      ui: { listView: { initialColumns: ["name", "code", "category", "defaultUnit", "direction", "isPublic"] } },
      fields: {
        name: (0, import_fields3.text)({ validation: { isRequired: true } }),
        slug: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
        code: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
        category: (0, import_fields3.relationship)({ ref: "MaterialCategory.materials" }),
        specName: (0, import_fields3.text)(),
        description: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
        preparationTips: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
        image: (0, import_fields3.image)({ storage: "my_images" }),
        images: (0, import_fields3.json)(),
        defaultUnit: choice([...UNITS], "lb"),
        direction: choice(["pay_seller", "charge_customer"], "pay_seller"),
        isPublic: (0, import_fields3.checkbox)({ defaultValue: true }),
        isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
        acceptsFromPublic: (0, import_fields3.checkbox)({ defaultValue: true }),
        sortOrder: (0, import_fields3.integer)({ defaultValue: 0 }),
        minimumWeight: weight(),
        standardContainerTare: weight(),
        ...trackingFields
      }
    });
    PriceList = (0, import_core3.list)({
      access: {
        operation: { query: permissions.canAccessDashboard, create: permissions.canManagePricing, update: permissions.canManagePricing, delete: denyAll }
      },
      fields: {
        name: (0, import_fields3.text)({ validation: { isRequired: true } }),
        kind: choice(["board", "tier", "contract", "sell"], "board"),
        yard: (0, import_fields3.relationship)({ ref: "Yard" }),
        isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
        accounts: (0, import_fields3.relationship)({ ref: "Account.priceList", many: true }),
        entries: (0, import_fields3.relationship)({ ref: "PriceEntry.priceList", many: true, ui: { itemView: { fieldMode: "read" } } }),
        ...trackingFields
      }
    });
    PriceEntry = (0, import_core3.list)({
      access: appendOnlyList({ read: permissions.canAccessDashboard }),
      fields: {
        priceList: (0, import_fields3.relationship)({ ref: "PriceList.entries", ...commandOnlyFieldText }),
        material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
        unit: choice([...UNITS], "lb", commandOnlyFieldText),
        unitPrice: unitPrice({ validation: { isRequired: true }, defaultValue: "0", ...commandOnlyFieldText }),
        unitPriceHigh: unitPrice(commandOnlyFieldText),
        isPublic: (0, import_fields3.checkbox)({ defaultValue: true, ...commandOnlyFieldText }),
        effectiveFrom: (0, import_fields3.timestamp)({ validation: { isRequired: true }, defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
        effectiveTo: (0, import_fields3.timestamp)(commandOnlyFieldText),
        publishedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        ...trackingFields
      }
    });
  }
});

// features/keystone/models/tickets.ts
function formatTicketNumber(yardCode, direction, number) {
  return `${yardCode}-${direction === "outbound" ? "O" : "I"}-${String(number ?? 0).padStart(6, "0")}`;
}
var import_core5, import_fields4, ticketStaff, Visit, ScaleTicket, TicketLine, WeighEvent, TicketAttachment;
var init_tickets = __esm({
  "features/keystone/models/tickets.ts"() {
    "use strict";
    import_core5 = require("@keystone-6/core");
    import_fields4 = require("@keystone-6/core/fields");
    init_access();
    init_trackingFields();
    init_catalog();
    init_shared();
    ticketStaff = anyOf("canManageTickets", "canGradeTickets");
    Visit = (0, import_core5.list)({
      access: staffList({ read: anyOf("canManageTickets", "canManageSellers"), create: denyAll, update: denyAll, delete: denyAll, yard: "yard" }),
      ui: { labelField: "code" },
      fields: {
        seller: (0, import_fields3.relationship)({ ref: "Seller", ...commandOnlyFieldText }),
        yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
        plannedDate: (0, import_fields3.timestamp)({ validation: { isRequired: true }, ...commandOnlyFieldText }),
        vehicle: (0, import_fields3.relationship)({ ref: "Vehicle", ...commandOnlyFieldText }),
        expectedItems: (0, import_fields3.json)({ ...commandOnlyFieldText }),
        donatePercent: (0, import_fields3.integer)({ defaultValue: 0, ...commandOnlyFieldText }),
        nonprofit: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
        campaign: (0, import_fields3.relationship)({ ref: "DonationCampaign", ...commandOnlyFieldText }),
        code: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
        status: status(["booked", "arrived", "cancelled", "expired"], "booked"),
        ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.visit", ...commandOnlyFieldText }),
        ...trackingFields
      }
    });
    ScaleTicket = (0, import_core5.list)({
      access: staffList({
        read: permissions.canAccessDashboard,
        create: denyAll,
        update: ticketStaff,
        // notes only; every other field is command-owned
        delete: denyAll,
        yard: "yard"
      }),
      ui: {
        labelField: "lookupCode",
        listView: { initialColumns: ["displayNumber", "yard", "direction", "status", "seller", "account", "totalCents", "completedAt"] }
      },
      fields: {
        yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
        direction: choice(["inbound", "outbound"], "inbound", commandOnlyFieldText),
        number: (0, import_fields3.integer)({ validation: { isRequired: true }, ...commandOnlyFieldText }),
        displayNumber: (0, import_fields4.virtual)({
          field: import_core5.graphql.field({
            type: import_core5.graphql.String,
            async resolve(item, _args, context) {
              const yard = item.yardId ? await context.sudo().db.Yard.findOne({ where: { id: item.yardId } }) : null;
              return formatTicketNumber(String(yard?.code || "YARD"), item.direction, item.number);
            }
          })
        }),
        status: status(["open", "completed", "settled", "voided"], "open"),
        seller: (0, import_fields3.relationship)({ ref: "Seller.tickets", ...commandOnlyFieldText }),
        account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
        site: (0, import_fields3.relationship)({ ref: "ServiceSite", ...commandOnlyFieldText }),
        vehicle: (0, import_fields3.relationship)({ ref: "Vehicle", ...commandOnlyFieldText }),
        vehiclePlate: (0, import_fields3.text)({ ...commandOnlyFieldText, isIndexed: true }),
        vehiclePlateRegion: (0, import_fields3.text)({ ...commandOnlyFieldText }),
        vehicleDescription: (0, import_fields3.text)({ ...commandOnlyFieldText }),
        visit: (0, import_fields3.relationship)({ ref: "Visit.ticket", ...commandOnlyFieldText }),
        job: (0, import_fields3.relationship)({ ref: "DispatchJob", ...commandOnlyFieldText }),
        container: (0, import_fields3.relationship)({ ref: "Container", ...commandOnlyFieldText }),
        shipment: (0, import_fields3.relationship)({ ref: "Shipment.ticket", ...commandOnlyFieldText }),
        adjusts: (0, import_fields3.relationship)({ ref: "ScaleTicket.adjustments", ...commandOnlyFieldText }),
        adjustments: (0, import_fields3.relationship)({ ref: "ScaleTicket.adjusts", many: true, ...commandOnlyFieldText }),
        isAdjustment: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
        paymentMode: choice(["pay_now", "on_account", "donation_only", "customer_pays"], "pay_now", commandOnlyFieldText),
        lines: (0, import_fields3.relationship)({ ref: "TicketLine.ticket", many: true, ...commandOnlyFieldText }),
        weighEvents: (0, import_fields3.relationship)({ ref: "WeighEvent.ticket", many: true, ...commandOnlyFieldText }),
        attachments: (0, import_fields3.relationship)({ ref: "TicketAttachment.ticket", many: true, ...commandOnlyFieldText }),
        fees: (0, import_fields3.json)({ defaultValue: [], ...commandOnlyFieldText }),
        materialTotalCents: commandCents(),
        feeTotalCents: commandCents(),
        taxCents: commandCents(),
        totalCents: commandCents(),
        collectedCents: commandCents(),
        donatePercent: (0, import_fields3.integer)({ defaultValue: 0, ...commandOnlyFieldText }),
        nonprofit: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
        campaign: (0, import_fields3.relationship)({ ref: "DonationCampaign", ...commandOnlyFieldText }),
        complianceSnapshot: commandJson(),
        overrideReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
        overrideBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        lookupCode: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
        certificateRequested: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
        openedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        completedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        completedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
        settledAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
        voidedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        voidedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
        voidReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
        payouts: (0, import_fields3.relationship)({ ref: "Payout.ticket", many: true, ...commandOnlyFieldText }),
        holdTags: (0, import_fields3.relationship)({ ref: "HoldTag.ticket", many: true, ...commandOnlyFieldText }),
        settlement: (0, import_fields3.relationship)({ ref: "Settlement.tickets", ...commandOnlyFieldText }),
        notes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
        ...trackingFields
      }
    });
    TicketLine = (0, import_core5.list)({
      access: staffList({ create: denyAll, update: denyAll, delete: denyAll, yard: "ticket.yard" }),
      ui: { labelField: "materialName" },
      fields: {
        ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.lines", ...commandOnlyFieldText }),
        sortOrder: (0, import_fields3.integer)({ defaultValue: 0, ...commandOnlyFieldText }),
        material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
        materialName: (0, import_fields3.text)({ ...commandOnlyFieldText }),
        direction: choice(["pay_seller", "charge_customer"], "pay_seller", commandOnlyFieldText),
        grossWeight: commandWeight(),
        tareWeight: commandWeight(),
        netWeight: commandWeight(),
        deductionWeight: weight({ ...commandOnlyFieldText }),
        deductionPercent: weight({ ...commandOnlyFieldText }),
        deductionReason: choice(["dirt", "moisture", "plastic", "attachments", "oil", "other"], void 0, commandOnlyFieldText),
        payWeight: commandWeight(),
        quantity: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
        unit: choice([...UNITS], "lb", commandOnlyFieldText),
        unitPrice: unitPrice({ ...commandOnlyFieldText }),
        priceSource: choice(["contract", "price_list", "board", "override"], void 0, commandOnlyFieldText),
        priceEntry: (0, import_fields3.relationship)({ ref: "PriceEntry", ...commandOnlyFieldText }),
        overrideBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        overrideReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
        amountCents: commandCents(),
        restriction: (0, import_fields3.relationship)({ ref: "MaterialRestriction", ...commandOnlyFieldText }),
        documents: (0, import_fields3.json)({ defaultValue: [], ...commandOnlyFieldText }),
        payout: (0, import_fields3.relationship)({ ref: "Payout.lines", ...commandOnlyFieldText }),
        inventoryUnit: (0, import_fields3.relationship)({ ref: "InventoryUnit", ...commandOnlyFieldText }),
        ...trackingFields
      }
    });
    WeighEvent = (0, import_core5.list)({
      access: appendOnlyList({ yard: "ticket.yard" }),
      fields: {
        ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.weighEvents", ...commandOnlyFieldText }),
        line: (0, import_fields3.relationship)({ ref: "TicketLine", ...commandOnlyFieldText }),
        scale: (0, import_fields3.relationship)({ ref: "Scale", ...commandOnlyFieldText }),
        kind: choice(["gross", "tare", "sequential"], "gross", commandOnlyFieldText),
        weight: commandWeight(),
        captureMethod: choice(["scale", "manual"], "manual", commandOnlyFieldText),
        capturedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        capturedAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
        photo: (0, import_fields3.image)({ storage: "private_images", ...commandOnlyFieldText }),
        ...trackingFields
      }
    });
    TicketAttachment = (0, import_core5.list)({
      access: {
        ...staffList({ create: ticketStaff, update: denyAll, delete: denyAll, yard: "ticket.yard" }),
        item: {
          create: async ({ inputData, context }) => {
            const ticketId = inputData?.ticket?.connect?.id;
            if (!ticketId) return false;
            const ticket = await context.sudo().db.ScaleTicket.findOne({ where: { id: ticketId } });
            return ticket?.status === "open";
          }
        }
      },
      fields: {
        ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.attachments" }),
        line: (0, import_fields3.relationship)({ ref: "TicketLine" }),
        kind: choice(["seller_photo", "material_photo", "vehicle_photo", "signature", "thumbprint", "ownership_document", "bol", "other"], "material_photo"),
        image: (0, import_fields3.image)({ storage: "private_images" }),
        file: (0, import_fields3.file)({ storage: "private_files" }),
        signedName: (0, import_fields3.text)(),
        capturedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
        capturedAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
        ...trackingFields
      },
      hooks: {
        resolveInput: ({ resolvedData, context, operation }) => {
          if (operation === "create" && context.session?.itemId) resolvedData.capturedBy = { connect: { id: context.session.itemId } };
          return resolvedData;
        }
      }
    });
  }
});

// features/keystone/lib/command.ts
function refuse(message, extra = {}) {
  throw new CommandError(message, "COMMAND_REFUSED", extra);
}
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(
      Object.entries(value).filter(([, child]) => child !== void 0).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => [key, canonicalize(child)])
    );
  }
  return value;
}
function canonicalJson(value) {
  return JSON.stringify(canonicalize(value));
}
function hashInput(value) {
  return (0, import_node_crypto2.createHash)("sha256").update(canonicalJson(value)).digest("hex");
}
function jsonSafe(value) {
  return JSON.parse(JSON.stringify(value, (_k, v) => typeof v === "bigint" ? Number(v) : v));
}
async function nextSequence(tx, scopeKey, kind, yardId) {
  const rows = await tx.$queryRawUnsafe(
    `INSERT INTO "Sequence" ("id", "yard", "scopeKey", "kind", "next", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, 2, NOW(), NOW())
     ON CONFLICT ("scopeKey", "kind") DO UPDATE SET "next" = "Sequence"."next" + 1, "updatedAt" = NOW()
     RETURNING "next" - 1 AS value`,
    (0, import_node_crypto2.randomUUID)(),
    yardId || null,
    scopeKey,
    kind
  );
  return Number(rows[0].value);
}
function requirePermission(session, permission) {
  if (!permission) return;
  const list12 = Array.isArray(permission) ? permission : [permission];
  if (!isStaff(session) || !list12.some((flag2) => hasFlag(session, flag2))) {
    throw new CommandError("You do not have permission to do this.", "FORBIDDEN");
  }
}
function requireYard(session, yardId) {
  if (!canActOnYard(session, yardId)) throw new CommandError("You do not work at this yard.", "FORBIDDEN");
}
function isRetryable(error) {
  const code = error?.code;
  return code === "P2034" || code === "40001" || code === "40P01" || /could not serialize|deadlock detected/i.test(String(error?.message || ""));
}
async function runCommand(context, options, body) {
  const session = context.session || null;
  requirePermission(session, options.permission);
  if (options.requireSignIn && !session?.itemId) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
  const actorId = session?.itemId || null;
  const key = options.idempotencyKey ? `${options.name}:${actorId || "public"}:${options.idempotencyKey}` : null;
  const payloadHash = hashInput({ name: options.name, input: options.input });
  const prisma = context.sudo().prisma;
  for (let attempt = 1; ; attempt += 1) {
    const after = [];
    try {
      const result = await prisma.$transaction(async (tx) => {
        if (key) {
          await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))", "recycling-command", key);
          const existing = await tx.commandReceipt.findUnique({ where: { eventKey: key } });
          if (existing) {
            if (existing.payloadHash !== payloadHash || existing.eventType !== options.name) {
              throw new CommandError("This idempotency key was already used with different input.", "IDEMPOTENCY_CONFLICT");
            }
            return { replay: true, value: existing.result };
          }
        }
        const now = /* @__PURE__ */ new Date();
        let auditIndex = 0;
        const ctx = {
          tx,
          session,
          actorId,
          now,
          afterCommit: (fn) => after.push(fn),
          sequence: (scopeKey, kind, yardId) => nextSequence(tx, scopeKey, kind, yardId),
          audit: async (event) => {
            auditIndex += 1;
            await tx.auditEvent.create({
              data: {
                eventKey: event.key || `${options.name}:${event.aggregateId}:${key || (0, import_node_crypto2.randomUUID)()}:${auditIndex}`,
                eventType: event.eventType,
                aggregateType: event.aggregateType,
                aggregateId: event.aggregateId,
                yardId: event.yardId || null,
                actorId,
                before: event.before === void 0 ? void 0 : jsonSafe(event.before),
                after: event.after === void 0 ? void 0 : jsonSafe(event.after),
                reason: event.reason || "",
                occurredAt: now
              }
            });
          }
        };
        const value = await body(ctx);
        if (key) {
          await tx.commandReceipt.create({
            data: {
              eventKey: key,
              eventType: options.name,
              aggregateType: options.aggregateType || "",
              aggregateId: String(value?.id || ""),
              payloadHash,
              result: jsonSafe(value) ?? null,
              actorId: actorId || "",
              occurredAt: now
            }
          });
        }
        return { replay: false, value };
      }, { maxWait: 1e4, timeout: TRANSACTION_TIMEOUT_MS });
      if (!result.replay) {
        for (const fn of after) {
          try {
            await fn();
          } catch (error) {
            console.error(`[${options.name}] after-commit step failed`, error);
          }
        }
      }
      return result.value;
    } catch (error) {
      if (attempt < 5 && isRetryable(error)) {
        await new Promise((resolve) => setTimeout(resolve, 10 * attempt + Math.floor(Math.random() * 20)));
        continue;
      }
      throw error;
    }
  }
}
async function compareAndSet(tx, model, id, expected, data, message) {
  const statuses = Array.isArray(expected) ? expected : [expected];
  const result = await tx[model].updateMany({ where: { id, status: { in: statuses } }, data });
  if (result.count !== 1) refuse(message || `This ${model} is no longer ${statuses.join(" or ")}.`);
}
async function lockRow(tx, table, id) {
  const rows = await tx.$queryRawUnsafe(`SELECT * FROM "${table}" WHERE "id" = $1 FOR UPDATE`, id);
  return rows[0] || null;
}
function cleanKey(value) {
  const text7 = String(value ?? "").trim();
  if (!text7) return null;
  if (text7.length > 200) refuse("The idempotency key is too long.");
  return text7;
}
var import_node_crypto2, import_graphql, TRANSACTION_TIMEOUT_MS, CommandError;
var init_command = __esm({
  "features/keystone/lib/command.ts"() {
    "use strict";
    import_node_crypto2 = require("node:crypto");
    import_graphql = require("graphql");
    init_access();
    TRANSACTION_TIMEOUT_MS = Number(process.env.DB_TRANSACTION_TIMEOUT_MS) || 6e4;
    CommandError = class extends import_graphql.GraphQLError {
      constructor(message, code = "COMMAND_REFUSED", extra = {}) {
        super(message, { extensions: { code, ...extra } });
      }
    };
  }
});

// features/keystone/lib/inventory.ts
async function lockBalance(tx, yardId, materialId) {
  await tx.$executeRawUnsafe(
    `INSERT INTO "InventoryBalance" ("id", "yard", "material", "onHandWeight", "reservedWeight", "heldWeight", "totalCostCents", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 0, 0, 0, 0, NOW(), NOW()) ON CONFLICT ("yard", "material") DO NOTHING`,
    (0, import_node_crypto3.randomUUID)(),
    yardId,
    materialId
  );
  const rows = await tx.$queryRawUnsafe(
    `SELECT "id", "onHandWeight"::text AS "onHand", "reservedWeight"::text AS "reserved", "heldWeight"::text AS "held", "totalCostCents" AS "cost"
     FROM "InventoryBalance" WHERE "yard" = $1 AND "material" = $2 FOR UPDATE`,
    yardId,
    materialId
  );
  const row = rows[0];
  return { id: row.id, onHand: new import_decimal2.Decimal(row.onHand), reserved: new import_decimal2.Decimal(row.reserved), held: new import_decimal2.Decimal(row.held), cost: Number(row.cost) };
}
function averageCostCents(onHand, costCents, weight2) {
  if (onHand.lte(0)) return 0;
  return new import_decimal2.Decimal(costCents).times(weight2).div(onHand).toDecimalPlaces(0, import_decimal2.Decimal.ROUND_HALF_UP).toNumber();
}
async function postMovement(tx, input) {
  const existing = await tx.inventoryMovement.findUnique({ where: { referenceKey: input.referenceKey } });
  if (existing) return { id: existing.id, created: false, costDeltaCents: existing.costDeltaCents };
  const balance = await lockBalance(tx, input.yardId, input.materialId);
  const delta = new import_decimal2.Decimal(String(input.weightDelta));
  const bucket = input.bucket || "onHand";
  let adjusted = false;
  if (bucket === "held" || bucket === "reserved") {
    const field = bucket === "held" ? "heldWeight" : "reservedWeight";
    const current = bucket === "held" ? balance.held : balance.reserved;
    const next = import_decimal2.Decimal.max(0, current.plus(delta));
    await tx.inventoryBalance.update({ where: { id: balance.id }, data: { [field]: next.toFixed(2) } });
    const movement2 = await tx.inventoryMovement.create({
      data: {
        yardId: input.yardId,
        materialId: input.materialId,
        kind: input.kind,
        weightDelta: delta.toFixed(2),
        costDeltaCents: 0,
        weightAfter: balance.onHand.toFixed(2),
        ticketId: input.ticketId || null,
        ticketLineId: input.ticketLineId || null,
        unitId: input.unitId || null,
        reason: input.reason || "",
        referenceKey: input.referenceKey,
        createdById: input.actorId || null
      }
    });
    return { id: movement2.id, created: true, costDeltaCents: 0 };
  }
  let cost = input.costDeltaCents;
  if (cost === void 0) cost = delta.isNegative() ? -averageCostCents(balance.onHand, balance.cost, delta.abs()) : 0;
  let onHand = balance.onHand.plus(delta);
  let totalCost = balance.cost + cost;
  const movement = await tx.inventoryMovement.create({
    data: {
      yardId: input.yardId,
      materialId: input.materialId,
      kind: input.kind,
      weightDelta: delta.toFixed(2),
      costDeltaCents: cost,
      weightAfter: onHand.toFixed(2),
      ticketId: input.ticketId || null,
      ticketLineId: input.ticketLineId || null,
      processingRunId: input.processingRunId || null,
      transferId: input.transferId || null,
      unitId: input.unitId || null,
      reason: input.reason || "",
      referenceKey: input.referenceKey,
      createdById: input.actorId || null
    }
  });
  if (onHand.isNegative() && !input.allowNegative) {
    const fix = onHand.abs();
    await tx.inventoryMovement.create({
      data: {
        yardId: input.yardId,
        materialId: input.materialId,
        kind: "adjust",
        weightDelta: fix.toFixed(2),
        costDeltaCents: 0,
        weightAfter: "0",
        reason: `Brought to zero after ${input.kind} (${input.referenceKey})`,
        needsReview: true,
        referenceKey: `${input.referenceKey}:zero`,
        ticketId: input.ticketId || null,
        processingRunId: input.processingRunId || null,
        transferId: input.transferId || null,
        createdById: input.actorId || null
      }
    });
    onHand = new import_decimal2.Decimal(0);
    totalCost = 0;
    adjusted = true;
  }
  if (onHand.isZero()) totalCost = 0;
  if (totalCost < 0) totalCost = 0;
  await tx.inventoryBalance.update({ where: { id: balance.id }, data: { onHandWeight: onHand.toFixed(2), totalCostCents: totalCost } });
  return { id: movement.id, created: true, costDeltaCents: cost, adjusted };
}
var import_node_crypto3, import_decimal2;
var init_inventory = __esm({
  "features/keystone/lib/inventory.ts"() {
    "use strict";
    import_node_crypto3 = require("node:crypto");
    import_decimal2 = require("decimal.js");
  }
});

// features/keystone/lib/domain.ts
function randomCode(length = 8) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = (0, import_node_crypto4.randomBytes)(length);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
function normalizeId(value) {
  return String(value || "").replace(/[^a-z0-9]/gi, "").toUpperCase();
}
function normalizeName(first, last) {
  return `${first || ""} ${last || ""}`.trim().toLowerCase().replace(/\s+/g, " ");
}
async function businessSettings(tx) {
  return await tx.businessSettings.findFirst() || { weightUnit: "lb", currencyCode: "USD", timezone: "America/New_York", isNonprofit: false, name: "", legalName: "", ein: "" };
}
async function yardRules(tx, yardId) {
  const yard = await tx.yard.findUnique({ where: { id: yardId }, include: { rulesProfile: { include: { restrictions: true } } } });
  if (!yard) refuse("Yard not found.");
  const profile = yard.rulesProfile;
  if (!profile) return { profile: GENERAL_PROFILE, restrictions: [] };
  return {
    profile,
    restrictions: profile.restrictions.map((r) => ({
      ...r,
      requiredDocuments: Array.isArray(r.requiredDocuments) ? r.requiredDocuments : [],
      allowedMethods: Array.isArray(r.allowedMethods) && r.allowedMethods.length ? r.allowedMethods : null
    }))
  };
}
async function doNotBuyMatch(tx, input, now = /* @__PURE__ */ new Date()) {
  const or = [];
  if (input.sellerId) or.push({ sellerId: input.sellerId });
  const name = normalizeName(input.firstName, input.lastName);
  if (name && input.dateOfBirth) {
    const day2 = new Date(input.dateOfBirth);
    const start = new Date(Date.UTC(day2.getUTCFullYear(), day2.getUTCMonth(), day2.getUTCDate()));
    or.push({ nameNormalized: name, dateOfBirth: { gte: start, lt: new Date(start.getTime() + 864e5) } });
  }
  for (const id of (input.idNumbers || []).map(normalizeId).filter(Boolean)) or.push({ idNumberNormalized: id });
  const plate = normalizeId(input.plate);
  if (plate) or.push({ plateNormalized: plate });
  if (!or.length) return null;
  return tx.doNotBuyEntry.findFirst({ where: { isActive: true, OR: or, AND: [{ OR: [{ expiresOn: null }, { expiresOn: { gt: now } }] }] } });
}
async function currentIdentity(tx, sellerId) {
  return tx.identityDocument.findFirst({ where: { sellerId, isCurrent: true }, orderBy: [{ expiresOn: "desc" }, { createdAt: "desc" }] });
}
async function refreshDuePayouts(tx, now = /* @__PURE__ */ new Date(), where = {}) {
  const params = [now];
  let filter = "";
  if (where.ticketId) {
    params.push(where.ticketId);
    filter += ` AND p."ticket" = $${params.length}`;
  }
  if (where.payoutId) {
    params.push(where.payoutId);
    filter += ` AND p."id" = $${params.length}`;
  }
  await tx.$executeRawUnsafe(
    `UPDATE "Payout" p SET "status" = 'ready', "updatedAt" = NOW()
     WHERE p."status" = 'held' AND p."releaseAt" IS NOT NULL AND p."releaseAt" <= $1 ${filter}
       AND NOT EXISTS (SELECT 1 FROM "HoldTag" h WHERE h."ticket" = p."ticket" AND h."status" = 'police_hold')`,
    ...params
  );
}
async function hasPoliceHold(tx, ticketId) {
  if (!ticketId) return false;
  return Boolean(await tx.holdTag.findFirst({ where: { ticketId, status: "police_hold" } }));
}
async function releaseDueHoldTags(tx, now = /* @__PURE__ */ new Date(), where = {}) {
  const due = await tx.holdTag.findMany({ where: { status: "held", releaseAt: { lte: now }, ...where.yardId ? { yardId: where.yardId } : {}, ...where.ticketId ? { ticketId: where.ticketId } : {} } });
  for (const tag of due) {
    const won = await tx.holdTag.updateMany({ where: { id: tag.id, status: "held" }, data: { status: "released", releasedAt: now, releaseReason: "Hold period ended" } });
    if (won.count !== 1) continue;
    if (tag.yardId && tag.materialId) {
      await postMovement(tx, { yardId: tag.yardId, materialId: tag.materialId, kind: "release", weightDelta: new import_decimal3.Decimal(String(tag.weight)).negated(), bucket: "held", referenceKey: `hold:${tag.id}:release`, ticketId: tag.ticketId, reason: "Hold period ended" });
    }
  }
  return due.length;
}
async function maybeSettleTicket(tx, ticketId, now = /* @__PURE__ */ new Date()) {
  const ticket = await tx.scaleTicket.findUnique({ where: { id: ticketId }, include: { payouts: true, settlement: true } });
  if (!ticket || ticket.status !== "completed") return false;
  let settled = false;
  if (ticket.paymentMode === "on_account") settled = ticket.settlement?.status === "paid";
  else if (ticket.totalCents < 0) {
    const invoice = await tx.invoice.findFirst({ where: { ticketId, kind: "fee_ticket", status: { not: "void" } } });
    settled = invoice?.status === "paid" || ticket.collectedCents >= -ticket.totalCents;
  } else {
    const live = ticket.payouts.filter((p) => p.status !== "cancelled" && p.status !== "returned");
    settled = live.every((p) => p.status === "paid");
  }
  if (!settled) return false;
  const won = await tx.scaleTicket.updateMany({ where: { id: ticketId, status: "completed" }, data: { status: "settled", settledAt: now } });
  return won.count === 1;
}
var import_node_crypto4, import_decimal3, GENERAL_PROFILE;
var init_domain = __esm({
  "features/keystone/lib/domain.ts"() {
    "use strict";
    import_node_crypto4 = require("node:crypto");
    import_decimal3 = require("decimal.js");
    init_command();
    init_inventory();
    GENERAL_PROFILE = {
      requireGovernmentId: true,
      requireIdPhoto: true,
      requireSellerPhoto: false,
      requireMaterialPhoto: true,
      requireVehiclePlate: true,
      requireSignature: true,
      requireThumbprint: false,
      minimumSellerAge: 18,
      cashLimitPerTicketCents: null,
      cashLimitPerDayCents: null,
      cashRounding: "none",
      defaultPaymentHoldDays: 0,
      defaultMaterialHoldDays: 0
    };
  }
});

// features/keystone/lib/pricing.ts
async function currentEntry(tx, priceListId, materialId, at) {
  if (!priceListId) return null;
  return tx.priceEntry.findFirst({
    where: {
      priceListId,
      materialId,
      effectiveFrom: { lte: at },
      OR: [{ effectiveTo: null }, { effectiveTo: { gt: at } }]
    },
    orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }]
  });
}
async function resolvePrice(tx, input) {
  const at = input.at || /* @__PURE__ */ new Date();
  const candidates = [];
  if (input.accountId) {
    const account = await tx.account.findUnique({ where: { id: input.accountId }, include: { priceList: true } });
    if (account?.priceList?.isActive) candidates.push({ listId: account.priceList.id, source: account.priceList.kind === "contract" ? "contract" : "price_list" });
  }
  if (input.sellerId) {
    const seller = await tx.seller.findUnique({ where: { id: input.sellerId }, include: { priceList: true } });
    if (seller?.priceList?.isActive) candidates.push({ listId: seller.priceList.id, source: seller.priceList.kind === "contract" ? "contract" : "price_list" });
  }
  const yard = await tx.yard.findUnique({ where: { id: input.yardId } });
  candidates.push({ listId: yard?.boardPriceListId || null, source: "board" });
  candidates.sort((a, b) => (a.source === "contract" ? 0 : a.source === "price_list" ? 1 : 2) - (b.source === "contract" ? 0 : b.source === "price_list" ? 1 : 2));
  for (const candidate of candidates) {
    const entry = await currentEntry(tx, candidate.listId, input.materialId, at);
    if (entry) return { unitPrice: String(entry.unitPrice), unit: entry.unit, source: candidate.source, priceEntryId: entry.id };
  }
  return null;
}
var init_pricing = __esm({
  "features/keystone/lib/pricing.ts"() {
    "use strict";
  }
});

// features/recycling/ticketMath.ts
function unitFactor(unit, base = "lb") {
  const factor = (base === "kg" ? KG_FACTORS : LB_FACTORS)[unit];
  if (!factor) throw new TicketMathError(`The unit "${unit}" cannot be used when weights are kept in ${base}.`);
  return factor;
}
function dec(value) {
  if (value === null || value === void 0 || value === "") return new import_decimal4.Decimal(0);
  if (import_decimal4.Decimal.isDecimal(value)) return value;
  return new import_decimal4.Decimal(String(value));
}
function roundCents(value) {
  const sign = value.isNegative() ? -1 : 1;
  return sign * value.abs().toDecimalPlaces(0, import_decimal4.Decimal.ROUND_HALF_UP).toNumber();
}
function computeLine(line, base = "lb") {
  const factor = unitFactor(line.unit, base);
  const price2 = dec(line.unitPrice);
  if (price2.isNegative()) throw new TicketMathError("A unit price cannot be negative; use a charge material instead.");
  if (line.unit === "each") {
    const quantity = Number(line.quantity ?? 0);
    if (!Number.isInteger(quantity) || quantity <= 0) throw new TicketMathError("An item priced each needs a whole quantity above zero.");
    const gross2 = dec(line.grossWeight);
    const tare2 = dec(line.tareWeight);
    const net2 = gross2.gt(0) ? gross2.minus(tare2) : new import_decimal4.Decimal(0);
    const amount2 = roundCents(price2.times(quantity).times(100));
    const signed2 = line.direction === "charge_customer" ? -amount2 : amount2;
    return { netWeight: net2.toDecimalPlaces(2), deduction: new import_decimal4.Decimal(0), payWeight: new import_decimal4.Decimal(quantity), amountCents: amount2, signedAmountCents: signed2 };
  }
  const gross = dec(line.grossWeight);
  const tare = dec(line.tareWeight);
  const net = gross.minus(tare);
  if (!net.gt(0)) throw new TicketMathError("Gross weight must be more than tare weight.");
  let deduction;
  if (line.deductionWeight !== null && line.deductionWeight !== void 0 && line.deductionWeight !== "") {
    deduction = dec(line.deductionWeight);
  } else if (line.deductionPercent !== null && line.deductionPercent !== void 0 && line.deductionPercent !== "") {
    const pct = dec(line.deductionPercent);
    if (pct.isNegative() || pct.gt(100)) throw new TicketMathError("A deduction percent must be between 0 and 100.");
    deduction = net.times(pct).div(100).toDecimalPlaces(2, import_decimal4.Decimal.ROUND_HALF_UP);
  } else {
    deduction = new import_decimal4.Decimal(0);
  }
  if (deduction.isNegative()) throw new TicketMathError("A deduction cannot be negative.");
  const payWeight = net.minus(deduction);
  if (payWeight.isNegative()) throw new TicketMathError("The deduction is larger than the net weight.");
  const amount = roundCents(payWeight.times(price2).div(factor).times(100));
  const signed = line.direction === "charge_customer" ? -amount : amount;
  return { netWeight: net.toDecimalPlaces(2), deduction: deduction.toDecimalPlaces(2), payWeight: payWeight.toDecimalPlaces(2), amountCents: amount, signedAmountCents: signed };
}
function computeTicketTotals(lines, fees = [], feeTaxRatePercent = 0) {
  const materialTotalCents = lines.reduce((sum, line) => sum + line.signedAmountCents, 0);
  const feeTotalCents = fees.reduce((sum, fee) => sum + Math.trunc(Number(fee.amountCents) || 0), 0);
  const chargeBase = lines.filter((l) => l.signedAmountCents < 0).reduce((s, l) => s - l.signedAmountCents, 0) + fees.filter((f2) => f2.amountCents < 0).reduce((s, f2) => s - f2.amountCents, 0);
  const taxCents = roundCents(new import_decimal4.Decimal(chargeBase).times(dec(feeTaxRatePercent)).div(100));
  return { materialTotalCents, feeTotalCents, taxCents, totalCents: materialTotalCents + feeTotalCents - taxCents };
}
function roundCashUpToNickel(cents) {
  return Math.ceil(cents / 5) * 5;
}
function sequentialLineWeights(weights) {
  if (weights.length < 2) throw new TicketMathError("Truck-scale weighing needs a full weight and at least one weight after unloading.");
  const values = weights.map(dec);
  const out = [];
  for (let i = 1; i < values.length; i += 1) {
    if (!values[i - 1].gt(values[i])) throw new TicketMathError(`Weight ${i + 1} must be lower than the weight before it.`);
    out.push({ gross: values[i - 1], tare: values[i] });
  }
  return out;
}
function estimateValueCents(weight2, unitPrice2, unit, base = "lb") {
  return roundCents(dec(weight2).times(dec(unitPrice2)).div(unitFactor(unit, base)).times(100));
}
var import_decimal4, LB_FACTORS, KG_FACTORS, TicketMathError;
var init_ticketMath = __esm({
  "features/recycling/ticketMath.ts"() {
    "use strict";
    import_decimal4 = require("decimal.js");
    LB_FACTORS = { lb: 1, cwt: 100, net_ton: 2e3, gross_ton: 2240, each: 1 };
    KG_FACTORS = { kg: 1, metric_tonne: 1e3, each: 1 };
    TicketMathError = class extends Error {
    };
  }
});

// features/recycling/compliance.ts
function ageOn(dob, now) {
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || m === 0 && now.getUTCDate() < dob.getUTCDate()) age -= 1;
  return age;
}
function restrictionsForLine(line, restrictions) {
  return restrictions.filter((r) => r.materialId && r.materialId === line.materialId || !r.materialId && r.categoryId && r.categoryId === line.categoryId);
}
function screenSeller(input) {
  const now = input.now || /* @__PURE__ */ new Date();
  const out = [];
  const { seller, identity, profile } = input;
  if (input.isCommercial) return out;
  if (!seller) {
    out.push({ code: "seller_required", message: "A seller is needed for a retail ticket.", overridable: false });
    return out;
  }
  if (seller.status === "do_not_buy") out.push({ code: "do_not_buy", message: "This seller is on the do-not-buy list. The yard cannot buy from them.", overridable: false });
  if (seller.doNotBuyMatch) out.push({ code: "do_not_buy_list", message: "This seller matches an entry on the do-not-buy list.", overridable: false });
  if (profile.minimumSellerAge > 0) {
    if (!seller.dateOfBirth) out.push({ code: "date_of_birth", message: "Date of birth is needed to check the minimum age.", overridable: true });
    else if (ageOn(new Date(seller.dateOfBirth), now) < profile.minimumSellerAge) out.push({ code: "minimum_age", message: `The seller must be at least ${profile.minimumSellerAge}.`, overridable: false });
  }
  if (profile.requireGovernmentId) {
    if (!identity) out.push({ code: "government_id", message: "A government ID must be on file.", overridable: true });
    else if (identity.expiresOn && new Date(identity.expiresOn).getTime() < now.getTime()) out.push({ code: "id_expired", message: "The ID on file has expired.", overridable: true });
  }
  return out;
}
function validateTicketCompliance(ticket, profile, restrictions) {
  const out = [];
  const now = ticket.now || /* @__PURE__ */ new Date();
  if (!ticket.lines.length) out.push({ code: "no_lines", message: "Add at least one line.", overridable: false });
  for (const line of ticket.lines) {
    if (!line.materialId) out.push({ code: "line_material", message: "Every line needs a material.", lineId: line.id, overridable: false });
    if (!line.hasPrice) out.push({ code: "line_price", message: `${line.materialName || "A line"} has no price.`, lineId: line.id, overridable: false });
  }
  if (ticket.direction !== "inbound" || ticket.isAdjustment) return out;
  if (!ticket.isCommercial) {
    out.push(...screenSeller({ seller: ticket.seller, identity: ticket.identity, profile, isCommercial: false, now }));
    if (profile.requireIdPhoto && ticket.identity && !ticket.identity.hasFrontImage) out.push({ code: "id_photo", message: "A photo of the ID is needed.", overridable: true });
    const kinds = new Set(ticket.attachments.map((a) => a.kind));
    if (profile.requireSellerPhoto && !kinds.has("seller_photo")) out.push({ code: "seller_photo", message: "Take a photo of the seller.", overridable: true });
    if (profile.requireMaterialPhoto && !kinds.has("material_photo")) out.push({ code: "material_photo", message: "Take a photo of the material.", overridable: true });
    if (profile.requireVehiclePlate && !String(ticket.vehiclePlate || "").trim()) out.push({ code: "vehicle_plate", message: "Record the vehicle plate.", overridable: true });
    if (profile.requireSignature && !kinds.has("signature")) out.push({ code: "signature", message: "The seller must sign the ownership statement.", overridable: true });
    if (profile.requireThumbprint && !kinds.has("thumbprint") && !ticket.identity?.hasThumbprint) out.push({ code: "thumbprint", message: "A thumbprint image is needed.", overridable: true });
  }
  for (const line of ticket.lines) {
    for (const r of restrictionsForLine(line, restrictions)) {
      if (r.kind === "prohibited") out.push({ code: "prohibited", message: `${r.label}: the yard does not buy this material.`, lineId: line.id, overridable: false });
      if (r.kind === "commercial_only" && !ticket.isCommercial) out.push({ code: "commercial_only", message: `${r.label}: only bought from commercial accounts.`, lineId: line.id, overridable: false });
      const needed = (r.requiredDocuments || []).filter(Boolean);
      if (r.kind === "proof_of_ownership" && !needed.length) needed.push("proof_of_ownership");
      const have = /* @__PURE__ */ new Set([...line.documents || [], ...ticket.attachments.filter((a) => a.kind === "ownership_document" && (!a.lineId || a.lineId === line.id)).map(() => "proof_of_ownership")]);
      for (const doc of needed) {
        if (!have.has(doc) && !(doc !== "proof_of_ownership" && (line.documents || []).includes(doc))) {
          out.push({ code: `document_${doc}`, message: `${r.label}: ${doc.replace(/_/g, " ")} is needed.`, lineId: line.id, overridable: false });
        }
      }
    }
  }
  return out;
}
function blockingItems(items, override) {
  if (override?.reason && override.reason.trim().length >= 3) return items.filter((i) => !i.overridable);
  return items;
}
function splitPayouts(input) {
  const base = input.yardMethods.length ? input.yardMethods : ["cash", "check", "transfer"];
  const groups = /* @__PURE__ */ new Map();
  const defaultHold = Number(input.profile.defaultPaymentHoldDays || 0);
  let adjust = Number(input.extraCents || 0);
  for (const line of input.lines) {
    if (line.signedAmountCents <= 0) {
      adjust += line.signedAmountCents;
      continue;
    }
    let methods = [...base];
    let holdDays = defaultHold;
    let mailCheckOnly = false;
    for (const r of restrictionsForLine(line, input.restrictions)) {
      if (r.forbidCash) methods = methods.filter((m) => m !== "cash");
      if (r.allowedMethods?.length) methods = methods.filter((m) => r.allowedMethods.includes(m));
      if (r.mailCheckOnly) {
        mailCheckOnly = true;
        methods = methods.filter((m) => m === "check" || m === "transfer");
      }
      holdDays = Math.max(holdDays, Number(r.paymentHoldDays || 0));
    }
    methods.sort();
    const releaseAt = holdDays > 0 ? new Date(input.completedAt.getTime() + holdDays * 864e5) : null;
    const key = `${methods.join(",")}|${releaseAt ? releaseAt.toISOString() : "now"}|${mailCheckOnly}`;
    const group = groups.get(key) || { lineIds: [], amountCents: 0, allowedMethods: methods, releaseAt, mailCheckOnly };
    group.lineIds.push(line.id);
    group.amountCents += line.signedAmountCents;
    groups.set(key, group);
  }
  const list12 = [...groups.values()].sort((a, b) => (a.releaseAt?.getTime() || 0) - (b.releaseAt?.getTime() || 0) || b.allowedMethods.length - a.allowedMethods.length);
  for (const group of list12) {
    if (adjust >= 0) break;
    const take = Math.min(group.amountCents, -adjust);
    group.amountCents -= take;
    adjust += take;
  }
  if (adjust > 0 && list12.length) list12[0].amountCents += adjust;
  return list12.filter((g) => g.amountCents > 0);
}
var init_compliance = __esm({
  "features/recycling/compliance.ts"() {
    "use strict";
  }
});

// features/keystone/lib/sales.ts
async function startShipmentLoading(ctx, shipmentId) {
  const shipment = await lockRow(ctx.tx, "Shipment", shipmentId);
  if (!shipment) refuse("Shipment not found.");
  if (shipment.status !== "scheduled") refuse(`This shipment is ${shipment.status}; only a scheduled shipment can start loading.`);
  await compareAndSet(ctx.tx, "shipment", shipmentId, "scheduled", { status: "loading" });
  const order = await ctx.tx.salesOrder.findUnique({ where: { id: shipment.order } });
  if (!order || !["confirmed", "in_fulfilment"].includes(order.status)) refuse("The sales order is not confirmed.");
  return { shipment, order };
}
async function orderLinePrice(tx, shipmentId, materialId) {
  const shipment = await tx.shipment.findUnique({ where: { id: shipmentId }, include: { order: { include: { lines: true } } } });
  const line = shipment?.order?.lines.find((l) => l.materialId === materialId);
  if (!line || line.unitPrice === null) return null;
  return { unitPrice: new import_decimal5.Decimal(String(line.unitPrice)).toFixed(5), unit: line.unit, orderLineId: line.id };
}
function withinTolerance(shipped, ordered, tolerancePercent) {
  return shipped.gte(ordered.times(new import_decimal5.Decimal(100).minus(tolerancePercent)).div(100));
}
async function loadShipmentFromTicket(ctx, ticket, totals) {
  const { tx, now } = ctx;
  if (!ticket.shipmentId) refuse("An outbound ticket must be for a shipment.");
  const shipment = await lockRow(tx, "Shipment", ticket.shipmentId);
  if (!shipment || shipment.status !== "loading") refuse("The shipment is not loading.");
  const order = await tx.salesOrder.findUnique({ where: { id: shipment.order }, include: { lines: true, account: true } });
  if (!order) refuse("Sales order not found.");
  const settings = await tx.businessSettings.findFirst() || { weightUnit: "lb" };
  const base = settings.weightUnit === "kg" ? "kg" : "lb";
  const units = await tx.inventoryUnit.findMany({ where: { shipmentId: shipment.id } });
  const byMaterial = /* @__PURE__ */ new Map();
  for (const line of ticket.lines) byMaterial.set(line.materialId, (byMaterial.get(line.materialId) || new import_decimal5.Decimal(0)).plus(String(line.payWeight)));
  for (const unit of units) if (!byMaterial.has(unit.materialId)) byMaterial.set(unit.materialId, new import_decimal5.Decimal(0));
  for (const unit of units) {
    if (!ticket.lines.some((l) => l.materialId === unit.materialId)) byMaterial.set(unit.materialId, byMaterial.get(unit.materialId).plus(String(unit.weight)));
  }
  if (!byMaterial.size) refuse("Nothing was loaded.");
  const invoiceLines = [];
  let shippedTotal = new import_decimal5.Decimal(0);
  for (const [materialId, weight2] of byMaterial) {
    const orderLine = order.lines.find((l) => l.materialId === materialId);
    if (!orderLine) refuse("A loaded material is not on the sales order.");
    shippedTotal = shippedTotal.plus(weight2);
    await postMovement(tx, { yardId: ticket.yardId, materialId, kind: "ship", weightDelta: weight2.negated(), referenceKey: `shipment:${shipment.id}:material:${materialId}:ship`, ticketId: ticket.id, actorId: ctx.actorId, reason: `Shipment ${shipment.number}` });
    const release2 = import_decimal5.Decimal.min(new import_decimal5.Decimal(String(orderLine.reservedWeight)), weight2);
    if (release2.gt(0)) await postMovement(tx, { yardId: ticket.yardId, materialId, kind: "release", weightDelta: release2.negated(), bucket: "reserved", referenceKey: `shipment:${shipment.id}:material:${materialId}:unreserve`, ticketId: ticket.id, actorId: ctx.actorId });
    await tx.salesOrderLine.update({ where: { id: orderLine.id }, data: { shippedWeight: new import_decimal5.Decimal(String(orderLine.shippedWeight)).plus(weight2).toFixed(2), reservedWeight: new import_decimal5.Decimal(String(orderLine.reservedWeight)).minus(release2).toFixed(2) } });
    const amountCents = roundCents(weight2.times(String(orderLine.unitPrice ?? 0)).div(unitFactor(orderLine.unit, base)).times(100));
    invoiceLines.push({ description: orderLine.materialName, materialId, weight: weight2.toFixed(2), unit: orderLine.unit, unitPrice: String(orderLine.unitPrice ?? 0), amountCents, kind: "material" });
  }
  for (const unit of units) {
    const won = await tx.inventoryUnit.updateMany({ where: { id: unit.id, status: "allocated", shipmentId: shipment.id }, data: { status: "shipped" } });
    if (won.count !== 1) refuse(`Unit ${unit.tagNumber} is no longer allocated to this shipment.`);
  }
  if (shipment.freightCents) invoiceLines.push({ description: "Freight", amountCents: shipment.freightCents, kind: "freight" });
  const subtotal = invoiceLines.reduce((s, l) => s + l.amountCents, 0);
  const number = await ctx.sequence("business", "invoice");
  const invoice = await tx.invoice.create({
    data: {
      number,
      accountId: order.accountId,
      kind: "sale",
      status: subtotal > 0 ? "open" : "paid",
      subtotalCents: subtotal,
      taxCents: 0,
      totalCents: subtotal,
      dueOn: order.paymentTerms === "prepay" ? now : new Date(now.getTime() + Number(order.netDays || 0) * 864e5),
      shipmentId: shipment.id,
      lines: { create: invoiceLines }
    }
  });
  const release = order.paymentTerms !== "prepay" || subtotal <= 0;
  await compareAndSet(tx, "shipment", shipment.id, "loading", {
    status: release ? "released" : "loaded",
    shippedWeight: shippedTotal.toFixed(2),
    invoiceId: invoice.id,
    releasedAt: release ? now : null,
    lines: [...byMaterial].map(([materialId, weight2]) => ({ materialId, weight: weight2.toFixed(2) }))
  });
  if (order.status === "confirmed") await compareAndSet(tx, "salesOrder", order.id, "confirmed", { status: "in_fulfilment" });
  await maybeFulfilOrder(tx, order.id);
  await ctx.audit({ eventType: "shipment.loaded", aggregateType: "Shipment", aggregateId: shipment.id, after: { shippedWeight: shippedTotal.toFixed(2), invoiceId: invoice.id, released: release, totalCents: totals.totalCents } });
  return { invoiceId: invoice.id };
}
async function maybeFulfilOrder(tx, orderId) {
  const order = await tx.salesOrder.findUnique({ where: { id: orderId }, include: { lines: true } });
  if (!order || order.status !== "in_fulfilment") return false;
  const done = order.lines.every((l) => withinTolerance(new import_decimal5.Decimal(String(l.shippedWeight)), new import_decimal5.Decimal(String(l.weight)), new import_decimal5.Decimal(String(l.tolerancePercent ?? 5))));
  if (!done) return false;
  const won = await tx.salesOrder.updateMany({ where: { id: orderId, status: "in_fulfilment" }, data: { status: "fulfilled" } });
  return won.count === 1;
}
async function maybeCloseOrder(tx, orderId) {
  const order = await tx.salesOrder.findUnique({ where: { id: orderId }, include: { shipments: { include: { invoice: true } } } });
  if (!order || order.status !== "fulfilled") return false;
  const live = order.shipments.filter((s) => s.status !== "cancelled");
  if (!live.length || live.some((s) => !s.invoice || s.invoice.status !== "paid")) return false;
  const openClaim = await tx.claim.findFirst({ where: { shipmentId: { in: live.map((s) => s.id) }, status: "open" } });
  if (openClaim) return false;
  const won = await tx.salesOrder.updateMany({ where: { id: orderId, status: "fulfilled" }, data: { status: "closed" } });
  return won.count === 1;
}
async function afterSaleInvoicePaid(tx, invoice, now = /* @__PURE__ */ new Date()) {
  if (!invoice.shipmentId) return;
  await tx.shipment.updateMany({ where: { id: invoice.shipmentId, status: "loaded" }, data: { status: "released", releasedAt: now } });
  const shipment = await tx.shipment.findUnique({ where: { id: invoice.shipmentId } });
  if (shipment?.orderId) await maybeCloseOrder(tx, shipment.orderId);
}
var import_decimal5;
var init_sales = __esm({
  "features/keystone/lib/sales.ts"() {
    "use strict";
    import_decimal5 = require("decimal.js");
    init_command();
    init_inventory();
    init_ticketMath();
  }
});

// features/keystone/commands/tickets.ts
async function lockOpenTicket(tx, ctx, ticketId) {
  const row = await lockRow(tx, "ScaleTicket", ticketId);
  if (!row) refuse("Ticket not found.");
  requireYard(ctx.session, row.yard);
  if (row.status !== "open") refuse("This ticket is not open. Lines, weights and prices change only while a ticket is open.");
  return row;
}
function mathGuard(fn) {
  try {
    return fn();
  } catch (error) {
    if (error instanceof TicketMathError) refuse(error.message);
    throw error;
  }
}
function visitExpiresAt(plannedDate) {
  const day2 = new Date(Date.UTC(plannedDate.getUTCFullYear(), plannedDate.getUTCMonth(), plannedDate.getUTCDate()));
  return new Date(day2.getTime() + 2 * 864e5);
}
async function openTicketTx(ctx, input) {
  const { tx } = ctx;
  requireYard(ctx.session, input.yardId);
  const yard = await tx.yard.findUnique({ where: { id: input.yardId } });
  if (!yard || yard.status !== "active") refuse("This yard is not active.");
  const direction = input.direction === "outbound" ? "outbound" : "inbound";
  let sellerId = input.sellerId || null;
  let vehicleId = input.vehicleId || null;
  let donatePercent = Math.max(0, Math.min(100, Math.trunc(Number(input.donatePercent || 0))));
  let nonprofitId = input.nonprofitId || null;
  let campaignId = input.campaignId || null;
  let visitId = null;
  if (input.visitCode) {
    const visit = await tx.visit.findUnique({ where: { code: String(input.visitCode).trim().toUpperCase() } });
    if (!visit) refuse("No visit has that code.");
    if (visit.yardId !== input.yardId) refuse("That visit is booked at another yard.");
    if (visit.status !== "booked") refuse(`That visit is ${visit.status}.`);
    if (visitExpiresAt(visit.plannedDate).getTime() <= ctx.now.getTime()) {
      await tx.visit.updateMany({ where: { id: visit.id, status: "booked" }, data: { status: "expired" } });
      refuse("That visit has expired.");
    }
    await compareAndSet(tx, "visit", visit.id, "booked", { status: "arrived" }, "That visit was already used.");
    visitId = visit.id;
    sellerId = sellerId || visit.sellerId;
    vehicleId = vehicleId || visit.vehicleId;
    if (!input.donatePercent && visit.donatePercent) donatePercent = visit.donatePercent;
    nonprofitId = nonprofitId || visit.nonprofitId;
    campaignId = campaignId || visit.campaignId;
  }
  let paymentMode = input.paymentMode || "pay_now";
  let account = null;
  if (input.accountId) {
    account = await tx.account.findUnique({ where: { id: input.accountId } });
    if (!account) refuse("Account not found.");
    if (account.status !== "active") refuse("This account is suspended and cannot open tickets.");
    if (!input.paymentMode) paymentMode = account.paymentTerms === "on_account" ? "on_account" : "pay_now";
  }
  if (!["pay_now", "on_account", "donation_only", "customer_pays"].includes(paymentMode)) refuse("Payment mode is not valid.");
  if (paymentMode === "on_account" && !account) refuse("Only a commercial account can be put on account.");
  let vehicle = null;
  if (vehicleId) {
    vehicle = await tx.vehicle.findUnique({ where: { id: vehicleId } });
    if (!vehicle || vehicle.isRemoved) refuse("Vehicle not found.");
  }
  const plate = String(input.vehiclePlate ?? vehicle?.plate ?? "").replace(/\s+/g, "").toUpperCase();
  let screening = [];
  if (direction === "inbound" && !account) {
    if (!sellerId) refuse("Find or add the seller first.");
    const seller = await tx.seller.findUnique({ where: { id: sellerId } });
    if (!seller) refuse("Seller not found.");
    const identity = await currentIdentity(tx, seller.id);
    const listMatch = await doNotBuyMatch(tx, { sellerId: seller.id, firstName: seller.firstName, lastName: seller.lastName, dateOfBirth: seller.dateOfBirth, idNumbers: identity ? [identity.number] : [], plate }, ctx.now);
    const { profile } = await yardRules(tx, input.yardId);
    screening = screenSeller({
      seller: { status: seller.status, dateOfBirth: seller.dateOfBirth, doNotBuyMatch: Boolean(listMatch) },
      identity: identity ? { expiresOn: identity.expiresOn, hasFrontImage: Boolean(identity.frontImage_id) } : null,
      profile,
      isCommercial: false,
      now: ctx.now
    });
    const blocking = screening.filter((item) => !item.overridable);
    if (blocking.length) throw new CommandError(blocking.map((b) => b.message).join(" "), "SCREENING_BLOCKED", { items: blocking });
    if (screening.length) {
      if (!input.overrideReason || input.overrideReason.trim().length < 3 || !hasFlag(ctx.session, MANAGER)) {
        throw new CommandError(`${screening.map((s) => s.message).join(" ")} A manager may override with a written reason.`, "SCREENING_NEEDS_OVERRIDE", { items: screening });
      }
    }
  }
  if (nonprofitId) {
    const np = await tx.account.findUnique({ where: { id: nonprofitId } });
    if (!np?.isNonprofit || np.status !== "active") refuse("Donations go only to an active partner nonprofit.");
  }
  if (campaignId) {
    const campaign = await tx.donationCampaign.findUnique({ where: { id: campaignId } });
    if (!campaign || campaign.status !== "active") refuse("That campaign is not active.");
    nonprofitId = nonprofitId || campaign.accountId;
  }
  if (donatePercent > 0 && !nonprofitId) {
    const settings = await businessSettings(tx);
    if (!settings.isNonprofit) refuse("Choose the nonprofit or campaign that receives the donation.");
  }
  if (direction === "outbound") {
    if (!input.shipmentId) refuse("An outbound ticket is opened for a shipment.");
    const { order } = await startShipmentLoading(ctx, input.shipmentId);
    if (order.yardId !== input.yardId) refuse("That shipment ships from another yard.");
    account = await tx.account.findUnique({ where: { id: order.accountId } });
    paymentMode = "customer_pays";
  }
  const number = await ctx.sequence(`yard:${input.yardId}`, `${direction}_ticket`, input.yardId);
  const ticket = await tx.scaleTicket.create({
    data: {
      yardId: input.yardId,
      direction,
      number,
      status: "open",
      sellerId,
      accountId: account?.id || null,
      siteId: input.siteId || null,
      vehicleId,
      vehiclePlate: plate,
      vehiclePlateRegion: String(input.vehiclePlateRegion ?? vehicle?.plateRegion ?? ""),
      vehicleDescription: String(input.vehicleDescription ?? (vehicle ? [vehicle.color, vehicle.make, vehicle.model].filter(Boolean).join(" ") : "")),
      visitId,
      jobId: input.jobId || null,
      containerId: input.containerId || null,
      shipmentId: input.shipmentId || null,
      paymentMode,
      donatePercent,
      nonprofitId,
      campaignId,
      lookupCode: randomCode(8),
      overrideReason: screening.length ? String(input.overrideReason) : "",
      overrideById: screening.length ? ctx.actorId : null,
      openedById: ctx.actorId,
      notes: input.notes || "",
      fees: []
    }
  });
  await ctx.audit({ eventType: "ticket.opened", aggregateType: "ScaleTicket", aggregateId: ticket.id, yardId: input.yardId, after: { number, direction, sellerId, accountId: account?.id || null }, reason: screening.length ? `Screening override: ${input.overrideReason}` : void 0 });
  if (screening.length) await ctx.audit({ eventType: "ticket.screening_override", aggregateType: "ScaleTicket", aggregateId: ticket.id, yardId: input.yardId, after: { items: screening }, reason: String(input.overrideReason) });
  return ticket;
}
async function readStableScale(tx, scaleId, yardId, now) {
  const scale = await tx.scale.findUnique({ where: { id: scaleId } });
  if (!scale || scale.yardId !== yardId || !scale.isActive) refuse("That scale is not at this yard.");
  if (!scale.lastReadingAt || !scale.lastReadingStable || now.getTime() - new Date(scale.lastReadingAt).getTime() > 1e4 || scale.lastReadingWeight === null) {
    refuse("The scale has no stable reading from the last 10 seconds. Type the weight instead.");
  }
  return { scale, weight: new import_decimal6.Decimal(String(scale.lastReadingWeight)) };
}
async function priceLine(ctx, ticket, material, input) {
  if (input.unitPrice !== void 0 && input.unitPrice !== null && input.unitPrice !== "") {
    if (!hasFlag(ctx.session, "canOverridePrices")) refuse("Changing a price needs the price override permission.");
    if (!input.overrideReason || input.overrideReason.trim().length < 3) refuse("Give a reason for the price override.");
    const price2 = dec(input.unitPrice);
    if (price2.isNegative()) refuse("A unit price cannot be negative.");
    return { unitPrice: price2.toFixed(5), unit: material.defaultUnit, source: "override", priceEntryId: null, overrideById: ctx.actorId, overrideReason: input.overrideReason.trim() };
  }
  if (ticket.direction === "outbound") {
    if (!ticket.shipment) refuse("An outbound ticket must be for a shipment.");
    const sale = await orderLinePrice(ctx.tx, ticket.shipment, material.id);
    if (!sale) refuse("This material is not on the sales order for the shipment.");
    return { unitPrice: sale.unitPrice, unit: sale.unit, source: "price_list", priceEntryId: null, overrideById: null, overrideReason: "" };
  }
  const snap = await resolvePrice(ctx.tx, { yardId: ticket.yard, materialId: material.id, accountId: ticket.account, sellerId: ticket.seller, at: ctx.now });
  if (!snap) return { unitPrice: null, unit: material.defaultUnit, source: null, priceEntryId: null, overrideById: null, overrideReason: "" };
  return { unitPrice: new import_decimal6.Decimal(snap.unitPrice).toFixed(5), unit: snap.unit, source: snap.source, priceEntryId: snap.priceEntryId, overrideById: null, overrideReason: "" };
}
function lineDirection(ticket, material, requested) {
  if (ticket.isAdjustment && (requested === "pay_seller" || requested === "charge_customer")) return requested;
  return material.direction === "charge_customer" ? "charge_customer" : "pay_seller";
}
async function addTicketLineTx(ctx, input) {
  const { tx } = ctx;
  const ticket = await lockOpenTicket(tx, ctx, input.ticketId);
  const material = await tx.material.findUnique({ where: { id: input.materialId } });
  if (!material || !material.isActive) refuse("Material not found.");
  const settings = await businessSettings(tx);
  const base = settings.weightUnit === "kg" ? "kg" : "lb";
  let gross = input.grossWeight;
  let tare = input.tareWeight;
  const events = [];
  if (input.grossFromScale || input.tareFromScale) {
    if (!input.scaleId) refuse("Pick the scale to read.");
    const reading = await readStableScale(tx, input.scaleId, ticket.yard, ctx.now);
    if (input.grossFromScale) gross = reading.weight.toFixed(2);
    else tare = reading.weight.toFixed(2);
  }
  if (input.tareWeight === void 0 && !input.tareFromScale && material.standardContainerTare !== null && material.standardContainerTare !== void 0) tare = String(material.standardContainerTare);
  if (gross !== null && gross !== void 0 && gross !== "") events.push({ kind: "gross", weight: dec(gross).toFixed(2), method: input.grossFromScale ? "scale" : "manual", scaleId: input.scaleId || null });
  if (tare !== null && tare !== void 0 && tare !== "") events.push({ kind: "tare", weight: dec(tare).toFixed(2), method: input.tareFromScale ? "scale" : "manual", scaleId: input.scaleId || null });
  const price2 = await priceLine(ctx, ticket, material, input);
  const direction = lineDirection(ticket, material, input.direction);
  const unit = price2.unit || material.defaultUnit;
  const math = mathGuard(() => computeLine({ grossWeight: gross, tareWeight: tare, deductionWeight: input.deductionWeight, deductionPercent: input.deductionPercent, quantity: input.quantity, unit, unitPrice: price2.unitPrice ?? 0, direction }, base));
  const count = await tx.ticketLine.count({ where: { ticketId: ticket.id } });
  const line = await tx.ticketLine.create({
    data: {
      ticketId: ticket.id,
      sortOrder: count + 1,
      materialId: material.id,
      materialName: material.name,
      direction,
      grossWeight: dec(gross).toFixed(2),
      tareWeight: dec(tare).toFixed(2),
      netWeight: math.netWeight.toFixed(2),
      deductionWeight: input.deductionWeight === void 0 || input.deductionWeight === null || input.deductionWeight === "" ? null : dec(input.deductionWeight).toFixed(2),
      deductionPercent: input.deductionPercent === void 0 || input.deductionPercent === null || input.deductionPercent === "" ? null : dec(input.deductionPercent).toFixed(2),
      deductionReason: input.deductionReason || null,
      payWeight: math.payWeight.toFixed(2),
      quantity: input.quantity ?? null,
      unit,
      unitPrice: price2.unitPrice,
      priceSource: price2.source,
      priceEntryId: price2.priceEntryId,
      overrideById: price2.overrideById,
      overrideReason: price2.overrideReason,
      amountCents: price2.unitPrice === null ? 0 : math.signedAmountCents,
      documents: input.documents || []
    }
  });
  for (const event of events) {
    await tx.weighEvent.create({ data: { ticketId: ticket.id, lineId: line.id, scaleId: event.scaleId, kind: event.kind, weight: event.weight, captureMethod: event.method, capturedById: ctx.actorId, capturedAt: ctx.now } });
  }
  if (price2.source === "override") await ctx.audit({ eventType: "ticket.price_override", aggregateType: "TicketLine", aggregateId: line.id, yardId: ticket.yard, after: { unitPrice: price2.unitPrice }, reason: price2.overrideReason });
  await recomputeOpenTotals(tx, ticket.id, base);
  return line;
}
async function recordTruckWeightTx(ctx, input) {
  const { tx } = ctx;
  const ticket = await lockOpenTicket(tx, ctx, input.ticketId);
  let weight2;
  let method = "manual";
  if (input.fromScale) {
    if (!input.scaleId) refuse("Pick the scale to read.");
    weight2 = (await readStableScale(tx, input.scaleId, ticket.yard, ctx.now)).weight;
    method = "scale";
  } else {
    if (input.weight === void 0 || input.weight === null || input.weight === "") refuse("Enter the weight.");
    weight2 = dec(input.weight);
  }
  if (!weight2.gt(0)) refuse("A truck weight must be above zero.");
  const previous = await tx.weighEvent.findFirst({ where: { ticketId: ticket.id, kind: "sequential" }, orderBy: [{ capturedAt: "desc" }, { createdAt: "desc" }] });
  if (input.materialId && !previous) refuse("Weigh the full truck first, then unload.");
  if (input.materialId && previous) mathGuard(() => sequentialLineWeights([String(previous.weight), weight2.toFixed(2)]));
  const event = await tx.weighEvent.create({ data: { ticketId: ticket.id, scaleId: input.scaleId || null, kind: "sequential", weight: weight2.toFixed(2), captureMethod: method, capturedById: ctx.actorId, capturedAt: ctx.now } });
  if (!input.materialId) return { weighEventId: event.id, lineId: null };
  const line = await addTicketLineTx(ctx, {
    ticketId: ticket.id,
    materialId: input.materialId,
    grossWeight: String(previous.weight),
    tareWeight: weight2.toFixed(2),
    deductionWeight: input.deductionWeight,
    deductionPercent: input.deductionPercent,
    deductionReason: input.deductionReason,
    documents: input.documents
  });
  return { weighEventId: event.id, lineId: line.id };
}
async function gradeTicketLineTx(ctx, input) {
  const { tx } = ctx;
  const line = await tx.ticketLine.findUnique({ where: { id: input.lineId } });
  if (!line) refuse("Line not found.");
  const ticket = await lockOpenTicket(tx, ctx, line.ticketId);
  const settings = await businessSettings(tx);
  const base = settings.weightUnit === "kg" ? "kg" : "lb";
  const materialChanged = Boolean(input.materialId && input.materialId !== line.materialId);
  const material = await tx.material.findUnique({ where: { id: input.materialId || line.materialId } });
  if (!material || !material.isActive) refuse("Material not found.");
  let price2 = { unitPrice: line.unitPrice === null ? null : String(line.unitPrice), unit: line.unit, source: line.priceSource, priceEntryId: line.priceEntryId, overrideById: line.overrideById, overrideReason: line.overrideReason };
  if (materialChanged || input.reprice || input.unitPrice !== void 0 && input.unitPrice !== null && input.unitPrice !== "") {
    if (input.reprice && !materialChanged && !input.unitPrice && !hasFlag(ctx.session, "canOverridePrices")) refuse("Repricing an open ticket needs the price override permission.");
    price2 = await priceLine(ctx, ticket, material, input);
  }
  const has = (v) => v !== void 0;
  const deductionWeight = has(input.deductionWeight) ? input.deductionWeight : line.deductionWeight === null ? null : String(line.deductionWeight);
  const deductionPercent = has(input.deductionPercent) ? input.deductionPercent : line.deductionPercent === null ? null : String(line.deductionPercent);
  const quantity = has(input.quantity) ? input.quantity : line.quantity;
  const direction = lineDirection(ticket, material, line.direction);
  const math = mathGuard(() => computeLine({ grossWeight: String(line.grossWeight), tareWeight: String(line.tareWeight), deductionWeight: has(input.deductionWeight) && input.deductionWeight !== null ? deductionWeight : has(input.deductionPercent) ? null : deductionWeight, deductionPercent, quantity, unit: price2.unit, unitPrice: price2.unitPrice ?? 0, direction }, base));
  const before = { materialId: line.materialId, unitPrice: line.unitPrice === null ? null : String(line.unitPrice), deductionWeight: line.deductionWeight === null ? null : String(line.deductionWeight), deductionPercent: line.deductionPercent === null ? null : String(line.deductionPercent) };
  const updated = await tx.ticketLine.update({
    where: { id: line.id },
    data: {
      materialId: material.id,
      materialName: material.name,
      direction,
      deductionWeight: has(input.deductionWeight) && input.deductionWeight !== null && input.deductionWeight !== "" ? dec(input.deductionWeight).toFixed(2) : has(input.deductionPercent) ? null : line.deductionWeight,
      deductionPercent: deductionPercent === null || deductionPercent === void 0 || deductionPercent === "" ? null : dec(deductionPercent).toFixed(2),
      deductionReason: has(input.deductionReason) ? input.deductionReason || null : line.deductionReason,
      netWeight: math.netWeight.toFixed(2),
      payWeight: math.payWeight.toFixed(2),
      quantity: quantity ?? null,
      unit: price2.unit,
      unitPrice: price2.unitPrice,
      priceSource: price2.source,
      priceEntryId: price2.priceEntryId,
      overrideById: price2.overrideById,
      overrideReason: price2.overrideReason || "",
      amountCents: price2.unitPrice === null ? 0 : math.signedAmountCents,
      documents: input.documents ?? line.documents ?? []
    }
  });
  await ctx.audit({ eventType: price2.source === "override" && price2.overrideReason !== line.overrideReason ? "ticket.price_override" : "ticket.line_graded", aggregateType: "TicketLine", aggregateId: line.id, yardId: ticket.yard, before, after: { materialId: material.id, unitPrice: price2.unitPrice, deductionWeight: updated.deductionWeight === null ? null : String(updated.deductionWeight), deductionPercent: updated.deductionPercent === null ? null : String(updated.deductionPercent) }, reason: price2.overrideReason || void 0 });
  await recomputeOpenTotals(tx, ticket.id, base);
  return updated;
}
async function splitTicketLineTx(ctx, input) {
  const { tx } = ctx;
  const line = await tx.ticketLine.findUnique({ where: { id: input.lineId } });
  if (!line) refuse("Line not found.");
  const ticket = await lockOpenTicket(tx, ctx, line.ticketId);
  const take = dec(input.weight);
  const net = new import_decimal6.Decimal(String(line.netWeight));
  if (!take.gt(0) || !take.lt(net)) refuse("The split weight must be above zero and less than the net weight of the line.");
  const settings = await businessSettings(tx);
  const base = settings.weightUnit === "kg" ? "kg" : "lb";
  const newTare = new import_decimal6.Decimal(String(line.tareWeight)).plus(take);
  const math = mathGuard(() => computeLine({ grossWeight: String(line.grossWeight), tareWeight: newTare, deductionWeight: line.deductionWeight === null ? null : import_decimal6.Decimal.min(String(line.deductionWeight), net.minus(take)), deductionPercent: line.deductionPercent === null ? null : String(line.deductionPercent), unit: line.unit, unitPrice: line.unitPrice === null ? 0 : String(line.unitPrice), direction: line.direction }, base));
  await tx.ticketLine.update({ where: { id: line.id }, data: { tareWeight: newTare.toFixed(2), netWeight: math.netWeight.toFixed(2), payWeight: math.payWeight.toFixed(2), amountCents: line.unitPrice === null ? 0 : math.signedAmountCents, ...line.deductionWeight !== null ? { deductionWeight: import_decimal6.Decimal.min(String(line.deductionWeight), net.minus(take)).toFixed(2) } : {} } });
  const created = await addTicketLineTx(ctx, { ticketId: ticket.id, materialId: input.materialId, grossWeight: take.toFixed(2), tareWeight: "0" });
  await ctx.audit({ eventType: "ticket.line_split", aggregateType: "TicketLine", aggregateId: line.id, yardId: ticket.yard, after: { newLineId: created.id, weight: take.toFixed(2) } });
  return created;
}
async function removeTicketLineTx(ctx, input) {
  const { tx } = ctx;
  const line = await tx.ticketLine.findUnique({ where: { id: input.lineId } });
  if (!line) refuse("Line not found.");
  const ticket = await lockOpenTicket(tx, ctx, line.ticketId);
  await tx.ticketLine.delete({ where: { id: line.id } });
  await ctx.audit({ eventType: "ticket.line_removed", aggregateType: "TicketLine", aggregateId: line.id, yardId: ticket.yard, before: { materialId: line.materialId, payWeight: String(line.payWeight), amountCents: line.amountCents }, reason: input.reason || void 0 });
  const settings = await businessSettings(tx);
  await recomputeOpenTotals(tx, ticket.id, settings.weightUnit === "kg" ? "kg" : "lb");
  return { id: ticket.id };
}
async function updateTicketDetailsTx(ctx, input) {
  const { tx } = ctx;
  const ticket = await lockOpenTicket(tx, ctx, input.ticketId);
  const data = {};
  if (input.vehiclePlate !== void 0) data.vehiclePlate = String(input.vehiclePlate || "").replace(/\s+/g, "").toUpperCase();
  if (input.vehiclePlateRegion !== void 0) data.vehiclePlateRegion = input.vehiclePlateRegion || "";
  if (input.vehicleDescription !== void 0) data.vehicleDescription = input.vehicleDescription || "";
  if (input.vehicleId !== void 0) data.vehicleId = input.vehicleId || null;
  if (input.siteId !== void 0) data.siteId = input.siteId || null;
  if (input.containerId !== void 0) data.containerId = input.containerId || null;
  if (input.jobId !== void 0) data.jobId = input.jobId || null;
  if (input.notes !== void 0) data.notes = input.notes || "";
  if (input.donatePercent !== void 0) {
    const pct = Math.trunc(Number(input.donatePercent || 0));
    if (pct < 0 || pct > 100) refuse("Donation percent must be between 0 and 100.");
    data.donatePercent = pct;
  }
  if (input.campaignId !== void 0) {
    data.campaignId = input.campaignId || null;
    if (input.campaignId) {
      const campaign = await tx.donationCampaign.findUnique({ where: { id: input.campaignId } });
      if (!campaign || campaign.status !== "active") refuse("That campaign is not active.");
      data.nonprofitId = campaign.accountId;
    }
  }
  if (input.nonprofitId !== void 0 && input.campaignId === void 0) {
    if (input.nonprofitId) {
      const np = await tx.account.findUnique({ where: { id: input.nonprofitId } });
      if (!np?.isNonprofit || np.status !== "active") refuse("Donations go only to an active partner nonprofit.");
    }
    data.nonprofitId = input.nonprofitId || null;
  }
  if (input.paymentMode !== void 0 && input.paymentMode) {
    if (!["pay_now", "on_account", "donation_only", "customer_pays"].includes(input.paymentMode)) refuse("Payment mode is not valid.");
    if (input.paymentMode === "on_account" && !ticket.account) refuse("Only a commercial account can be put on account.");
    data.paymentMode = input.paymentMode;
  }
  if (input.fees !== void 0) {
    const fees = (input.fees || []).map((fee) => ({ label: String(fee.label || "").slice(0, 120), amountCents: Math.trunc(Number(fee.amountCents)) }));
    if (fees.some((fee) => !fee.label || !Number.isSafeInteger(fee.amountCents))) refuse("Each fee needs a label and an amount in cents.");
    data.fees = fees;
  }
  const updated = await tx.scaleTicket.update({ where: { id: ticket.id }, data });
  const settings = await businessSettings(tx);
  await recomputeOpenTotals(tx, ticket.id, settings.weightUnit === "kg" ? "kg" : "lb");
  return updated;
}
async function recomputeOpenTotals(tx, ticketId, _base) {
  const ticket = await tx.scaleTicket.findUnique({ where: { id: ticketId }, include: { lines: true, yard: true } });
  const totals = computeTicketTotals(ticket.lines.map((l) => ({ signedAmountCents: l.amountCents })), Array.isArray(ticket.fees) ? ticket.fees : [], String(ticket.yard?.feeTaxRatePercent ?? 0));
  await tx.scaleTicket.update({ where: { id: ticketId }, data: totals });
  return totals;
}
async function ticketComplianceChecklist(tx, ticketId, now = /* @__PURE__ */ new Date()) {
  const ticket = await tx.scaleTicket.findUnique({ where: { id: ticketId }, include: { lines: { include: { material: true } }, attachments: true, seller: true } });
  if (!ticket) refuse("Ticket not found.");
  const { profile, restrictions } = await yardRules(tx, ticket.yardId);
  const identity = ticket.sellerId ? await currentIdentity(tx, ticket.sellerId) : null;
  const listMatch = ticket.seller ? await doNotBuyMatch(tx, { sellerId: ticket.sellerId, firstName: ticket.seller.firstName, lastName: ticket.seller.lastName, dateOfBirth: ticket.seller.dateOfBirth, idNumbers: identity ? [identity.number] : [], plate: ticket.vehiclePlate }, now) : null;
  const items = validateTicketCompliance({
    direction: ticket.direction,
    isCommercial: Boolean(ticket.accountId),
    isAdjustment: ticket.isAdjustment,
    now,
    seller: ticket.seller ? { status: ticket.seller.status, dateOfBirth: ticket.seller.dateOfBirth, doNotBuyMatch: Boolean(listMatch) } : null,
    identity: identity ? { expiresOn: identity.expiresOn, hasFrontImage: Boolean(identity.frontImage_id), hasThumbprint: Boolean(identity.thumbprintImage_id) } : null,
    vehiclePlate: ticket.vehiclePlate,
    attachments: ticket.attachments.map((a) => ({ kind: a.kind, lineId: a.lineId })),
    lines: ticket.lines.map((l) => ({ id: l.id, materialId: l.materialId, categoryId: l.material?.categoryId, materialName: l.materialName, hasPrice: l.unitPrice !== null, documents: Array.isArray(l.documents) ? l.documents : [] }))
  }, profile, restrictions);
  return { ticket, profile, restrictions, items, identity };
}
async function completeTicketTx(ctx, input) {
  const { tx, now } = ctx;
  const row = await lockOpenTicket(tx, ctx, input.ticketId);
  const settings = await businessSettings(tx);
  const base = settings.weightUnit === "kg" ? "kg" : "lb";
  const { ticket, profile, restrictions, items } = await ticketComplianceChecklist(tx, row.id, now);
  for (const line of ticket.lines) {
    if (line.unitPrice === null) continue;
    const math = mathGuard(() => computeLine({ grossWeight: String(line.grossWeight), tareWeight: String(line.tareWeight), deductionWeight: line.deductionWeight === null ? null : String(line.deductionWeight), deductionPercent: line.deductionPercent === null ? null : String(line.deductionPercent), quantity: line.quantity, unit: line.unit, unitPrice: String(line.unitPrice), direction: line.direction }, base));
    if (math.signedAmountCents !== line.amountCents) await tx.ticketLine.update({ where: { id: line.id }, data: { amountCents: math.signedAmountCents, payWeight: math.payWeight.toFixed(2), netWeight: math.netWeight.toFixed(2) } });
    line.amountCents = math.signedAmountCents;
    line.payWeight = math.payWeight.toFixed(2);
  }
  const override = input.overrideReason ? { reason: input.overrideReason } : null;
  if (override && !hasFlag(ctx.session, MANAGER)) refuse("Only a manager may override a compliance item.");
  const blocking = blockingItems(items, override);
  if (blocking.length) throw new CommandError(`The ticket cannot be completed yet: ${blocking.map((i) => i.message).join(" ")}`, "COMPLIANCE_INCOMPLETE", { items: blocking });
  const overridden = override ? items.filter((i) => i.overridable) : [];
  const totals = computeTicketTotals(ticket.lines.map((l) => ({ signedAmountCents: l.amountCents })), Array.isArray(ticket.fees) ? ticket.fees : [], String((await tx.yard.findUnique({ where: { id: ticket.yardId } }))?.feeTaxRatePercent ?? 0));
  if (ticket.direction === "outbound") {
    await loadShipmentFromTicket(ctx, ticket, totals);
  } else {
    await postInboundEffects(ctx, ticket, totals, profile, restrictions, settings);
  }
  await compareAndSet(tx, "scaleTicket", ticket.id, "open", {
    status: "completed",
    ...totals,
    completedById: ctx.actorId,
    completedAt: now,
    complianceSnapshot: { checkedAt: now.toISOString(), items, overridden: overridden.map((i) => i.code), profile },
    ...overridden.length ? { overrideReason: String(input.overrideReason), overrideById: ctx.actorId } : {}
  }, "This ticket was already completed.");
  if (ticket.containerId) await tx.container.updateMany({ where: { id: ticket.containerId, status: "in_transit" }, data: { status: "in_yard", siteId: null, accountId: null, placedOn: null } });
  await ctx.audit({ eventType: "ticket.completed", aggregateType: "ScaleTicket", aggregateId: ticket.id, yardId: ticket.yardId, after: { ...totals, lines: ticket.lines.length }, reason: overridden.length ? `Compliance override: ${input.overrideReason}` : void 0 });
  await maybeSettleTicket(tx, ticket.id, now);
  return tx.scaleTicket.findUnique({ where: { id: ticket.id } });
}
async function postInboundEffects(ctx, ticket, totals, profile, restrictions, settings) {
  const { tx, now } = ctx;
  for (const line of ticket.lines) {
    const weight2 = new import_decimal6.Decimal(String(line.payWeight));
    if (weight2.isZero()) continue;
    const sign = ticket.isAdjustment && line.direction === "charge_customer" ? -1 : 1;
    const costDeltaCents = ticket.isAdjustment ? sign * Math.abs(line.amountCents) : Math.max(0, line.amountCents);
    await postMovement(tx, {
      yardId: ticket.yardId,
      materialId: line.materialId,
      kind: "receive",
      weightDelta: weight2.times(sign),
      costDeltaCents,
      referenceKey: `ticket:${ticket.id}:line:${line.id}:receive`,
      ticketId: ticket.id,
      ticketLineId: line.id,
      actorId: ctx.actorId,
      allowNegative: false
    });
    const lineRestrictions = restrictionsForLine({ materialId: line.materialId, categoryId: line.material?.categoryId }, restrictions);
    const holdDays = Math.max(Number(profile.defaultMaterialHoldDays || 0), ...lineRestrictions.map((r) => Number(r.materialHoldDays || 0)));
    if (holdDays > 0 && sign > 0) {
      const tag = await tx.holdTag.create({ data: { ticketId: ticket.id, lineId: line.id, yardId: ticket.yardId, materialId: line.materialId, weight: weight2.toFixed(2), kind: "material", status: "held", releaseAt: new Date(now.getTime() + holdDays * 864e5) } });
      await postMovement(tx, { yardId: ticket.yardId, materialId: line.materialId, kind: "hold", weightDelta: weight2, bucket: "held", referenceKey: `hold:${tag.id}:place`, ticketId: ticket.id, ticketLineId: line.id, actorId: ctx.actorId });
    }
  }
  let donationCents = 0;
  if (ticket.donatePercent > 0 && totals.totalCents > 0) {
    donationCents = new import_decimal6.Decimal(totals.totalCents).times(ticket.donatePercent).div(100).toDecimalPlaces(0, import_decimal6.Decimal.ROUND_HALF_UP).toNumber();
  }
  const goodsDonation = settings.isNonprofit && (ticket.paymentMode === "donation_only" || ticket.donatePercent === 100 && !ticket.nonprofitId);
  if (donationCents > 0 || goodsDonation) {
    const receiptNo = await ctx.sequence("business", "donation_receipt");
    const receiptNumber = `D-${now.getUTCFullYear()}-${String(receiptNo).padStart(6, "0")}`;
    await tx.donation.create({
      data: {
        ticketId: ticket.id,
        sellerId: ticket.sellerId,
        accountId: goodsDonation ? null : ticket.nonprofitId,
        campaignId: ticket.campaignId,
        amountCents: goodsDonation ? 0 : donationCents,
        weight: ticket.lines.reduce((s, l) => s.plus(String(l.payWeight)), new import_decimal6.Decimal(0)).toFixed(2),
        itemsSummary: ticket.lines.map((l) => ({ material: l.materialName, weight: String(l.payWeight), unit: settings.weightUnit })),
        kind: goodsDonation ? "goods_donation" : "payout_donation",
        status: "credited",
        receiptNumber,
        receiptIssuedAt: now,
        goodsOrServicesProvided: false
      }
    });
    if (goodsDonation) donationCents = Math.max(0, totals.totalCents);
  }
  if (ticket.paymentMode === "on_account") return;
  if (totals.totalCents < 0) {
    const number = await ctx.sequence("business", "invoice");
    await tx.invoice.create({
      data: {
        number,
        sellerId: ticket.sellerId,
        accountId: ticket.accountId,
        ticketId: ticket.id,
        kind: "fee_ticket",
        status: "open",
        subtotalCents: -totals.totalCents - totals.taxCents,
        taxCents: totals.taxCents,
        totalCents: -totals.totalCents,
        dueOn: now,
        lines: { create: [
          ...ticket.lines.filter((l) => l.amountCents < 0).map((l) => ({ description: l.materialName, materialId: l.materialId, weight: String(l.payWeight), unit: l.unit, unitPrice: String(l.unitPrice), amountCents: -l.amountCents, kind: "fee" })),
          ...ticket.lines.filter((l) => l.amountCents > 0).map((l) => ({ description: `Less ${l.materialName}`, materialId: l.materialId, weight: String(l.payWeight), unit: l.unit, unitPrice: String(l.unitPrice), amountCents: -l.amountCents, kind: "credit" })),
          ...(Array.isArray(ticket.fees) ? ticket.fees : []).filter((f2) => f2.amountCents !== 0).map((f2) => ({ description: f2.label, amountCents: -f2.amountCents, kind: "fee" })),
          ...totals.taxCents ? [{ description: "Tax on fees", amountCents: totals.taxCents, kind: "fee" }] : []
        ] }
      }
    });
    return;
  }
  const payable = totals.totalCents - donationCents;
  if (payable <= 0 || ticket.paymentMode === "donation_only") return;
  const yard = await tx.yard.findUnique({ where: { id: ticket.yardId } });
  const groups = splitPayouts({
    lines: ticket.lines.map((l) => ({ id: l.id, signedAmountCents: l.amountCents, materialId: l.materialId, categoryId: l.material?.categoryId })),
    restrictions,
    yardMethods: Array.isArray(yard?.payoutMethods) ? yard.payoutMethods : ["cash", "check", "transfer"],
    profile,
    completedAt: now,
    extraCents: totals.feeTotalCents - totals.taxCents - donationCents
  });
  const seller = ticket.sellerId ? await tx.seller.findUnique({ where: { id: ticket.sellerId } }) : null;
  for (const group of groups) {
    const held = Boolean(group.releaseAt && group.releaseAt.getTime() > now.getTime());
    const payout = await tx.payout.create({
      data: {
        ticketId: ticket.id,
        sellerId: ticket.sellerId,
        accountId: ticket.accountId,
        amountCents: group.amountCents,
        status: held ? "held" : "ready",
        allowedMethods: group.allowedMethods,
        releaseAt: group.releaseAt,
        mailToAddress: group.mailCheckOnly && seller ? [seller.addressLine1, seller.addressLine2, seller.city, seller.region, seller.postalCode].filter(Boolean).join(", ") : "",
        lines: { connect: group.lineIds.map((id) => ({ id })) }
      }
    });
    await ctx.audit({ eventType: "payout.created", aggregateType: "Payout", aggregateId: payout.id, yardId: ticket.yardId, after: { amountCents: group.amountCents, status: payout.status, allowedMethods: group.allowedMethods, releaseAt: group.releaseAt } });
  }
}
async function voidTicketTx(ctx, input) {
  const { tx, now } = ctx;
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason for the void.");
  const row = await lockRow(tx, "ScaleTicket", input.ticketId);
  if (!row) refuse("Ticket not found.");
  requireYard(ctx.session, row.yard);
  if (row.status === "open") {
    if (!hasFlag(ctx.session, "canManageTickets") && !hasFlag(ctx.session, "canVoidTickets")) refuse("You cannot void tickets.");
    await compareAndSet(tx, "scaleTicket", row.id, "open", { status: "voided", voidReason: reason, voidedById: ctx.actorId, voidedAt: now });
    if (row.visit) await tx.visit.updateMany({ where: { id: row.visit, status: "arrived" }, data: { status: "booked" } });
    await ctx.audit({ eventType: "ticket.voided", aggregateType: "ScaleTicket", aggregateId: row.id, yardId: row.yard, before: { status: "open" }, after: { status: "voided" }, reason });
    return tx.scaleTicket.findUnique({ where: { id: row.id } });
  }
  if (row.status !== "completed") refuse(row.status === "settled" ? "A settled ticket never changes. Issue an adjustment ticket." : "This ticket is already void.");
  if (!hasFlag(ctx.session, "canVoidTickets")) refuse("Only a manager may void a completed ticket.");
  if (row.direction === "outbound") refuse("An outbound ticket with a loaded shipment cannot be voided; cancel or adjust the shipment instead.");
  const payouts = await tx.payout.findMany({ where: { ticketId: row.id } });
  if (payouts.some((p) => p.status === "paid" || p.status === "returned")) refuse("A payout on this ticket is paid. Issue an adjustment ticket instead.");
  if (row.settlement) {
    const settlement = await tx.settlement.findUnique({ where: { id: row.settlement } });
    if (settlement && settlement.status !== "draft" && settlement.status !== "void") refuse("This ticket is on an approved settlement.");
  }
  const invoice = await tx.invoice.findFirst({ where: { ticketId: row.id, kind: "fee_ticket", status: { not: "void" } } });
  if (invoice && invoice.paidCents > 0) refuse("A fee on this ticket has been paid. Issue an adjustment ticket instead.");
  if (row.collectedCents > 0) refuse("Cash was collected on this ticket. Issue an adjustment ticket instead.");
  const movements = await tx.inventoryMovement.findMany({ where: { ticketId: row.id, kind: { in: ["receive", "hold"] } } });
  for (const movement of movements.filter((m) => m.kind === "receive")) {
    await postMovement(tx, { yardId: movement.yardId, materialId: movement.materialId, kind: "reverse", weightDelta: new import_decimal6.Decimal(String(movement.weightDelta)).negated(), costDeltaCents: -movement.costDeltaCents, referenceKey: `${movement.referenceKey}:reverse`, ticketId: row.id, ticketLineId: movement.ticketLineId, actorId: ctx.actorId, reason });
  }
  const tags = await tx.holdTag.findMany({ where: { ticketId: row.id, status: { in: ["held", "police_hold"] } } });
  for (const tag of tags) {
    await compareAndSet(tx, "holdTag", tag.id, ["held", "police_hold"], { status: "cancelled", releasedAt: now, releasedById: ctx.actorId, releaseReason: `Ticket voided: ${reason}` });
    await postMovement(tx, { yardId: tag.yardId, materialId: tag.materialId, kind: "release", weightDelta: new import_decimal6.Decimal(String(tag.weight)).negated(), bucket: "held", referenceKey: `hold:${tag.id}:release`, ticketId: row.id, actorId: ctx.actorId, reason });
  }
  for (const payout of payouts.filter((p) => p.status === "ready" || p.status === "held" || p.status === "pending")) {
    await compareAndSet(tx, "payout", payout.id, ["ready", "held", "pending"], { status: "cancelled", cancelReason: `Ticket voided: ${reason}` }, "A payout on this ticket changed while voiding. Try again.");
  }
  await tx.donation.updateMany({ where: { ticketId: row.id, status: { in: ["pledged", "credited"] } }, data: { status: "cancelled" } });
  if (invoice) await compareAndSet(tx, "invoice", invoice.id, ["open"], { status: "void", voidReason: `Ticket voided: ${reason}` });
  if (row.settlement) await tx.scaleTicket.update({ where: { id: row.id }, data: { settlementId: null } });
  await compareAndSet(tx, "scaleTicket", row.id, "completed", { status: "voided", voidReason: reason, voidedById: ctx.actorId, voidedAt: now });
  await ctx.audit({ eventType: "ticket.voided", aggregateType: "ScaleTicket", aggregateId: row.id, yardId: row.yard, before: { status: "completed", totalCents: row.totalCents }, after: { status: "voided", reversedMovements: movements.length, cancelledPayouts: payouts.length }, reason });
  return tx.scaleTicket.findUnique({ where: { id: row.id } });
}
async function createAdjustmentTicketTx(ctx, input) {
  const { tx } = ctx;
  if (!hasFlag(ctx.session, MANAGER)) refuse("Only a manager may issue an adjustment ticket.");
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason for the adjustment.");
  const original = await tx.scaleTicket.findUnique({ where: { id: input.ticketId } });
  if (!original) refuse("Ticket not found.");
  requireYard(ctx.session, original.yardId);
  if (!["completed", "settled"].includes(original.status)) refuse("Only a completed or settled ticket can be adjusted.");
  if (original.isAdjustment) refuse("Adjust the original ticket, not an adjustment.");
  const number = await ctx.sequence(`yard:${original.yardId}`, `${original.direction}_ticket`, original.yardId);
  const ticket = await tx.scaleTicket.create({
    data: {
      yardId: original.yardId,
      direction: original.direction,
      number,
      status: "open",
      sellerId: original.sellerId,
      accountId: original.accountId,
      siteId: original.siteId,
      vehiclePlate: original.vehiclePlate,
      vehiclePlateRegion: original.vehiclePlateRegion,
      vehicleDescription: original.vehicleDescription,
      adjustsId: original.id,
      isAdjustment: true,
      paymentMode: original.paymentMode === "on_account" ? "on_account" : "pay_now",
      lookupCode: randomCode(8),
      openedById: ctx.actorId,
      notes: reason,
      fees: []
    }
  });
  await ctx.audit({ eventType: "ticket.adjustment_opened", aggregateType: "ScaleTicket", aggregateId: ticket.id, yardId: original.yardId, after: { adjusts: original.id, number }, reason });
  return ticket;
}
function hashScaleKey(key) {
  return (0, import_node_crypto5.createHash)("sha256").update(`recycling-scale:${key}`).digest("hex");
}
async function issueScaleKeyTx(ctx, input) {
  const scale = await ctx.tx.scale.findUnique({ where: { id: input.scaleId } });
  if (!scale) refuse("Scale not found.");
  requireYard(ctx.session, scale.yardId);
  const key = `sk_${randomCode(32)}`;
  await ctx.tx.scale.update({ where: { id: scale.id }, data: { apiKeyHash: hashScaleKey(key) } });
  await ctx.audit({ eventType: "scale.key_issued", aggregateType: "Scale", aggregateId: scale.id, yardId: scale.yardId });
  return { id: scale.id, key };
}
var import_decimal6, import_node_crypto5, TICKET_USERS, MANAGER, refetch, ticketTypeDefs, ticketMutationDefs, ticketQueryDefs, ticketResolvers;
var init_tickets2 = __esm({
  "features/keystone/commands/tickets.ts"() {
    "use strict";
    import_decimal6 = require("decimal.js");
    import_node_crypto5 = require("node:crypto");
    init_access();
    init_command();
    init_domain();
    init_inventory();
    init_pricing();
    init_ticketMath();
    init_compliance();
    init_sales();
    TICKET_USERS = ["canManageTickets", "canGradeTickets"];
    MANAGER = "canApproveVariances";
    refetch = (context, id) => context.db.ScaleTicket.findOne({ where: { id } });
    ticketTypeDefs = `
  input TicketFeeInput { label: String!, amountCents: Int! }
  input OpenTicketInput {
    yardId: ID!, direction: String, sellerId: ID, accountId: ID, siteId: ID, vehicleId: ID, vehiclePlate: String, vehiclePlateRegion: String,
    vehicleDescription: String, visitCode: String, jobId: ID, containerId: ID, shipmentId: ID, paymentMode: String, donatePercent: Int,
    nonprofitId: ID, campaignId: ID, overrideReason: String, notes: String
  }
  input TicketLineInput {
    ticketId: ID!, materialId: ID!, grossWeight: String, tareWeight: String, quantity: Int, deductionWeight: String, deductionPercent: String,
    deductionReason: String, unitPrice: String, overrideReason: String, documents: [String!], direction: String, scaleId: ID,
    grossFromScale: Boolean, tareFromScale: Boolean
  }
  input GradeTicketLineInput {
    lineId: ID!, materialId: ID, deductionWeight: String, deductionPercent: String, deductionReason: String, unitPrice: String,
    overrideReason: String, documents: [String!], reprice: Boolean, quantity: Int
  }
  input TruckWeightInput {
    ticketId: ID!, weight: String, scaleId: ID, fromScale: Boolean, materialId: ID, deductionWeight: String, deductionPercent: String,
    deductionReason: String, documents: [String!]
  }
  input TicketDetailsInput {
    ticketId: ID!, vehiclePlate: String, vehiclePlateRegion: String, vehicleDescription: String, vehicleId: ID, donatePercent: Int,
    nonprofitId: ID, campaignId: ID, paymentMode: String, fees: [TicketFeeInput!], notes: String, siteId: ID, containerId: ID, jobId: ID
  }
  type TruckWeightResult { weighEventId: ID!, line: TicketLine }
  type ScaleKeyResult { id: ID!, key: String! }
  type ComplianceItem { code: String!, message: String!, lineId: ID, overridable: Boolean! }
`;
    ticketMutationDefs = `
  openTicket(data: OpenTicketInput!, idempotencyKey: String): ScaleTicket
  addTicketLine(data: TicketLineInput!, idempotencyKey: String): TicketLine
  recordTruckWeight(data: TruckWeightInput!, idempotencyKey: String): TruckWeightResult
  gradeTicketLine(data: GradeTicketLineInput!, idempotencyKey: String): TicketLine
  splitTicketLine(lineId: ID!, weight: String!, materialId: ID!, idempotencyKey: String): TicketLine
  removeTicketLine(lineId: ID!, reason: String, idempotencyKey: String): ScaleTicket
  updateTicketDetails(data: TicketDetailsInput!, idempotencyKey: String): ScaleTicket
  completeTicket(ticketId: ID!, overrideReason: String, idempotencyKey: String): ScaleTicket
  voidTicket(ticketId: ID!, reason: String!, idempotencyKey: String): ScaleTicket
  createAdjustmentTicket(ticketId: ID!, reason: String!, idempotencyKey: String): ScaleTicket
  issueScaleKey(scaleId: ID!): ScaleKeyResult
`;
    ticketQueryDefs = `
  ticketComplianceChecklist(ticketId: ID!): [ComplianceItem!]
`;
    ticketResolvers = {
      Mutation: {
        openTicket: async (_, { data, idempotencyKey }, context) => {
          const r = await runCommand(context, { name: "openTicket", input: data, idempotencyKey: cleanKey(idempotencyKey), permission: "canManageTickets", aggregateType: "ScaleTicket" }, (ctx) => openTicketTx(ctx, data));
          return refetch(context, r.id);
        },
        addTicketLine: async (_, { data, idempotencyKey }, context) => {
          const r = await runCommand(context, { name: "addTicketLine", input: data, idempotencyKey: cleanKey(idempotencyKey), permission: [...TICKET_USERS], aggregateType: "TicketLine" }, (ctx) => addTicketLineTx(ctx, data));
          return context.db.TicketLine.findOne({ where: { id: r.id } });
        },
        recordTruckWeight: async (_, { data, idempotencyKey }, context) => {
          const r = await runCommand(context, { name: "recordTruckWeight", input: data, idempotencyKey: cleanKey(idempotencyKey), permission: [...TICKET_USERS] }, (ctx) => recordTruckWeightTx(ctx, data));
          return { weighEventId: r.weighEventId, line: r.lineId ? await context.db.TicketLine.findOne({ where: { id: r.lineId } }) : null };
        },
        gradeTicketLine: async (_, { data, idempotencyKey }, context) => {
          const r = await runCommand(context, { name: "gradeTicketLine", input: data, idempotencyKey: cleanKey(idempotencyKey), permission: [...TICKET_USERS], aggregateType: "TicketLine" }, (ctx) => gradeTicketLineTx(ctx, data));
          return context.db.TicketLine.findOne({ where: { id: r.id } });
        },
        splitTicketLine: async (_, args, context) => {
          const r = await runCommand(context, { name: "splitTicketLine", input: { lineId: args.lineId, weight: args.weight, materialId: args.materialId }, idempotencyKey: cleanKey(args.idempotencyKey), permission: [...TICKET_USERS] }, (ctx) => splitTicketLineTx(ctx, args));
          return context.db.TicketLine.findOne({ where: { id: r.id } });
        },
        removeTicketLine: async (_, args, context) => {
          const r = await runCommand(context, { name: "removeTicketLine", input: { lineId: args.lineId, reason: args.reason }, idempotencyKey: cleanKey(args.idempotencyKey), permission: [...TICKET_USERS] }, (ctx) => removeTicketLineTx(ctx, args));
          return refetch(context, r.id);
        },
        updateTicketDetails: async (_, { data, idempotencyKey }, context) => {
          const r = await runCommand(context, { name: "updateTicketDetails", input: data, idempotencyKey: cleanKey(idempotencyKey), permission: [...TICKET_USERS] }, (ctx) => updateTicketDetailsTx(ctx, data));
          return refetch(context, r.id);
        },
        completeTicket: async (_, args, context) => {
          const r = await runCommand(context, { name: "completeTicket", input: { ticketId: args.ticketId, overrideReason: args.overrideReason }, idempotencyKey: cleanKey(args.idempotencyKey), permission: [...TICKET_USERS], aggregateType: "ScaleTicket" }, (ctx) => completeTicketTx(ctx, args));
          return refetch(context, r.id);
        },
        voidTicket: async (_, args, context) => {
          const r = await runCommand(context, { name: "voidTicket", input: { ticketId: args.ticketId, reason: args.reason }, idempotencyKey: cleanKey(args.idempotencyKey), permission: ["canManageTickets", "canVoidTickets"], aggregateType: "ScaleTicket" }, (ctx) => voidTicketTx(ctx, args));
          return refetch(context, r.id);
        },
        createAdjustmentTicket: async (_, args, context) => {
          const r = await runCommand(context, { name: "createAdjustmentTicket", input: { ticketId: args.ticketId, reason: args.reason }, idempotencyKey: cleanKey(args.idempotencyKey), permission: MANAGER, aggregateType: "ScaleTicket" }, (ctx) => createAdjustmentTicketTx(ctx, args));
          return refetch(context, r.id);
        },
        issueScaleKey: async (_, args, context) => runCommand(context, { name: "issueScaleKey", input: args, permission: "canManageSettings" }, (ctx) => issueScaleKeyTx(ctx, args))
      },
      Query: {
        ticketComplianceChecklist: async (_, { ticketId }, context) => {
          if (!hasFlag(context.session, "canAccessDashboard")) throw new CommandError("Staff only.", "FORBIDDEN");
          const ticket = await context.sudo().prisma.scaleTicket.findUnique({ where: { id: ticketId } });
          if (!ticket) refuse("Ticket not found.");
          requireYard(context.session, ticket.yardId);
          const { items } = await ticketComplianceChecklist(context.sudo().prisma, ticketId);
          return items;
        }
      }
    };
  }
});

// features/keystone/commands/staff-boards.ts
function startOfLocalDay(now, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  const offset = asUtc - now.getTime();
  return new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) - offset);
}
async function scaleHouseBoard(prisma, yardId, now = /* @__PURE__ */ new Date()) {
  const yard = await prisma.yard.findUnique({ where: { id: yardId } });
  if (!yard) refuse("Yard not found.");
  const dayStart = startOfLocalDay(now, yard.timezone || "America/New_York");
  const dayEnd = new Date(dayStart.getTime() + DAY);
  const visits = await prisma.visit.findMany({
    where: { yardId, status: { in: ["booked", "arrived"] }, plannedDate: { gte: new Date(dayStart.getTime() - DAY), lt: dayEnd } },
    include: { seller: true, vehicle: true },
    orderBy: [{ status: "asc" }, { plannedDate: "asc" }]
  });
  const visitIdsWithTicket = new Set((await prisma.scaleTicket.findMany({ where: { visitId: { in: visits.map((v) => v.id) } }, select: { visitId: true } })).map((t) => t.visitId));
  const checkedIn = visits.filter((v) => !visitIdsWithTicket.has(v.id)).map((v) => ({
    visitId: v.id,
    code: v.code,
    status: v.status,
    sellerId: v.sellerId,
    sellerName: sellerName(v.seller),
    plannedDate: v.plannedDate,
    vehiclePlate: v.vehicle?.plate || null,
    expectedItems: Array.isArray(v.expectedItems) ? v.expectedItems.map((i) => i?.materialName || i?.name || String(i)).filter(Boolean) : []
  }));
  const open = await prisma.scaleTicket.findMany({
    where: { yardId, status: "open" },
    include: { seller: true, account: true, lines: { select: { id: true, amountCents: true, payWeight: true } }, weighEvents: { select: { id: true } } },
    orderBy: { createdAt: "asc" },
    take: 200
  });
  const card = (t) => ({
    ticketId: t.id,
    number: formatTicketNumber(yard.code, t.direction, t.number),
    direction: t.direction,
    sellerId: t.sellerId,
    sellerName: sellerName(t.seller),
    accountId: t.accountId,
    accountName: t.account?.name || null,
    vehiclePlate: t.vehiclePlate || null,
    lineCount: t.lines.length,
    totalCents: t.lines.reduce((s, l) => s + (l.amountCents || 0), 0),
    payWeight: t.lines.reduce((s, l) => s.plus(String(l.payWeight || 0)), new import_decimal7.Decimal(0)).toFixed(),
    openedAt: t.createdAt,
    minutesOpen: Math.floor((now.getTime() - new Date(t.createdAt).getTime()) / 6e4)
  });
  const weighing = open.filter((t) => t.lines.length === 0).map((t) => ({ ...card(t), missing: [] }));
  const ready = open.filter((t) => t.lines.length > 0);
  const readyToComplete = [];
  for (const t of ready) {
    const { items } = await ticketComplianceChecklist(prisma, t.id, now);
    readyToComplete.push({ ...card(t), missing: items });
  }
  const payouts = await prisma.payout.findMany({
    where: { status: { in: ["ready", "held"] }, ticket: { yardId } },
    include: { ticket: true, seller: true, account: true },
    orderBy: { createdAt: "asc" },
    take: 200
  });
  const readyToPay = payouts.map((p) => ({
    payoutId: p.id,
    ticketId: p.ticketId,
    number: p.ticket ? formatTicketNumber(yard.code, p.ticket.direction, p.ticket.number) : null,
    sellerName: sellerName(p.seller),
    accountName: p.account?.name || null,
    amountCents: p.amountCents,
    status: p.status,
    releaseAt: p.releaseAt,
    allowedMethods: Array.isArray(p.allowedMethods) ? p.allowedMethods : [],
    completedAt: p.ticket?.completedAt || null
  }));
  return { yardId, yardName: yard.name, generatedAt: now, checkedIn, weighing, readyToComplete, readyToPay };
}
async function drawerState(prisma, session, yardId) {
  const drawers = await prisma.cashDrawer.findMany({ where: { yardId, isActive: true }, orderBy: { name: "asc" } });
  const out = [];
  for (const d of drawers) {
    const s = await prisma.cashDrawerSession.findFirst({ where: { drawerId: d.id, status: { in: ["open", "counting"] } }, include: { cashier: { select: { id: true, name: true } } } });
    const last = s ? null : await prisma.cashDrawerSession.findFirst({ where: { drawerId: d.id, status: "closed" }, orderBy: { closedAt: "desc" }, include: { cashier: { select: { name: true } }, approvedBy: { select: { name: true } } } });
    const events = s ? await prisma.cashDrawerEvent.findMany({ where: { sessionId: s.id }, orderBy: { createdAt: "desc" }, take: 25 }) : [];
    const totals = s ? await prisma.cashDrawerEvent.groupBy({ by: ["kind"], where: { sessionId: s.id }, _sum: { amountCents: true }, _count: true }) : [];
    out.push({
      drawerId: d.id,
      name: d.name,
      session: s ? {
        id: s.id,
        status: s.status,
        cashierId: s.cashierId,
        cashierName: s.cashier?.name || null,
        isMine: s.cashierId === session?.itemId,
        openingFloatCents: s.openingFloatCents,
        expectedCents: s.expectedCents,
        countedCents: s.countedCents,
        varianceCents: s.varianceCents,
        openedAt: s.openedAt,
        totals: totals.map((t) => ({ kind: t.kind, count: t._count, amountCents: t._sum.amountCents || 0 })),
        events: events.map((e) => ({ id: e.id, kind: e.kind, amountCents: e.amountCents, note: e.note, payoutId: e.payoutId, ticketId: e.ticketId, createdAt: e.createdAt }))
      } : null,
      lastClosed: last ? { id: last.id, closedAt: last.closedAt, cashierName: last.cashier?.name || null, countedCents: last.countedCents, varianceCents: last.varianceCents, approvedByName: last.approvedBy?.name || null } : null
    });
  }
  const pendingApproval = await prisma.cashDrawerSession.count({ where: { status: "counting", drawer: { yardId } } });
  return { yardId, drawers: out, pendingApproval };
}
async function priceBoardGrid(prisma, priceListId, now = /* @__PURE__ */ new Date()) {
  const list12 = await prisma.priceList.findUnique({ where: { id: priceListId }, include: { yard: true } });
  if (!list12) refuse("Price list not found.");
  const materials = await prisma.material.findMany({ where: { isActive: true }, include: { category: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const entries = await prisma.priceEntry.findMany({ where: { priceListId, effectiveFrom: { lte: now } }, orderBy: { effectiveFrom: "desc" }, include: { publishedBy: { select: { name: true } } } });
  const scheduled = await prisma.priceEntry.findMany({ where: { priceListId, effectiveFrom: { gt: now } }, orderBy: { effectiveFrom: "asc" } });
  const byMat = /* @__PURE__ */ new Map();
  for (const e of entries) byMat.set(e.materialId, [...byMat.get(e.materialId) || [], e]);
  let lastPublishedAt = null;
  const rows = materials.map((m) => {
    const hist = byMat.get(m.id) || [];
    const cur = hist.find((e) => !e.effectiveTo || new Date(e.effectiveTo) > now) || null;
    const prev = cur ? hist.find((e) => e.id !== cur.id && new Date(e.effectiveFrom) < new Date(cur.effectiveFrom)) || null : null;
    const next = scheduled.find((e) => e.materialId === m.id) || null;
    if (cur && (!lastPublishedAt || new Date(cur.effectiveFrom) > lastPublishedAt)) lastPublishedAt = new Date(cur.effectiveFrom);
    const curP = cur ? new import_decimal7.Decimal(String(cur.unitPrice)) : null;
    const prevP = prev ? new import_decimal7.Decimal(String(prev.unitPrice)) : null;
    return {
      materialId: m.id,
      materialName: m.name,
      code: m.code,
      categoryName: m.category?.name || null,
      direction: m.direction,
      defaultUnit: m.defaultUnit,
      materialIsPublic: m.isPublic,
      unit: cur?.unit || m.defaultUnit,
      unitPrice: curP?.toFixed() ?? null,
      unitPriceHigh: cur?.unitPriceHigh != null ? new import_decimal7.Decimal(String(cur.unitPriceHigh)).toFixed() : null,
      isPublic: cur ? cur.isPublic : m.isPublic,
      effectiveFrom: cur?.effectiveFrom || null,
      publishedByName: cur?.publishedBy?.name || null,
      previousPrice: prevP?.toFixed() ?? null,
      change: curP && prevP ? curP.minus(prevP).toFixed() : null,
      scheduledPrice: next ? new import_decimal7.Decimal(String(next.unitPrice)).toFixed() : null,
      scheduledFrom: next?.effectiveFrom || null
    };
  });
  return { priceListId: list12.id, name: list12.name, kind: list12.kind, yardId: list12.yardId, yardName: list12.yard?.name || null, lastPublishedAt, rows };
}
async function searchSellers(prisma, q, limit = 25) {
  const raw = String(q || "").trim().slice(0, 80);
  if (raw.length < 2) return [];
  const take = Math.min(Math.max(1, Math.trunc(limit) || 25), 50);
  const name = raw.toLowerCase().replace(/\s+/g, " ");
  const norm = normalizeId(raw);
  const digits = raw.replace(/\D/g, "");
  const hits = /* @__PURE__ */ new Map();
  const add = (ids2, why) => ids2.forEach((id) => {
    if (id) hits.set(id, (hits.get(id) || /* @__PURE__ */ new Set()).add(why));
  });
  const tokens = name.split(" ").filter(Boolean);
  add((await prisma.seller.findMany({ where: { AND: tokens.map((t) => ({ searchName: { contains: t } })) }, select: { id: true }, take })).map((s) => s.id), "name");
  if (norm.length >= 3) {
    add((await prisma.identityDocument.findMany({ where: { numberNormalized: { contains: norm } }, select: { sellerId: true }, take })).map((d) => d.sellerId), "id_number");
    const plates = await prisma.$queryRaw`SELECT DISTINCT "seller" AS "sellerId" FROM "Vehicle" WHERE "seller" IS NOT NULL AND upper(regexp_replace("plate", '[^A-Za-z0-9]', '', 'g')) LIKE ${`%${norm}%`} LIMIT ${take}`;
    add(plates.map((p) => p.sellerId), "plate");
    const ticketPlates = await prisma.$queryRaw`SELECT DISTINCT "seller" AS "sellerId" FROM "ScaleTicket" WHERE "seller" IS NOT NULL AND upper(regexp_replace("vehiclePlate", '[^A-Za-z0-9]', '', 'g')) LIKE ${`%${norm}%`} LIMIT ${take}`;
    add(ticketPlates.map((p) => p.sellerId), "plate");
  }
  if (digits.length >= 4) {
    const phones = await prisma.$queryRaw`SELECT "id" FROM "Seller" WHERE regexp_replace("phone", '[^0-9]', '', 'g') LIKE ${`%${digits}%`} LIMIT ${take}`;
    add(phones.map((p) => p.id), "phone");
  }
  const ids = [...hits.keys()].slice(0, take);
  if (!ids.length) return [];
  const sellers = await prisma.seller.findMany({
    where: { id: { in: ids } },
    include: { identityDocuments: { where: { isCurrent: true }, take: 1 }, vehicles: { where: { isRemoved: false }, select: { plate: true, plateRegion: true } } }
  });
  const last = await prisma.scaleTicket.groupBy({ by: ["sellerId"], where: { sellerId: { in: ids }, status: { in: ["completed", "settled"] } }, _max: { completedAt: true }, _count: true });
  const lastBy = new Map(last.map((l) => [l.sellerId, l]));
  const rank = (why) => why.has("id_number") ? 0 : why.has("plate") ? 1 : why.has("phone") ? 2 : 3;
  return sellers.map((s) => {
    const doc = s.identityDocuments[0];
    const l = lastBy.get(s.id);
    return {
      id: s.id,
      name: sellerName(s),
      phone: s.phone || null,
      email: s.email || null,
      city: s.city || null,
      status: s.status,
      idVerification: s.idVerification,
      matchedOn: [...hits.get(s.id) || []],
      idKind: doc?.kind || null,
      idLast4: doc ? String(doc.number).slice(-4) : null,
      idExpiresOn: doc?.expiresOn || null,
      plates: s.vehicles.map((v) => [v.plate, v.plateRegion].filter(Boolean).join(" ")),
      lastTicketAt: l?._max?.completedAt || null,
      ticketCount: l?._count || 0
    };
  }).sort((a, b) => rank(new Set(a.matchedOn)) - rank(new Set(b.matchedOn)) || a.name.localeCompare(b.name));
}
async function collectQueue(prisma, yardId) {
  const yard = await prisma.yard.findUnique({ where: { id: yardId }, select: { code: true } });
  if (!yard) throw new CommandError("Yard not found.", "NOT_FOUND");
  const rows = await prisma.invoice.findMany({
    where: { kind: "fee_ticket", status: { in: ["open", "partially_paid"] }, ticket: { yardId } },
    include: { ticket: { select: { id: true, direction: true, number: true } }, seller: { select: { firstName: true, lastName: true } }, account: { select: { name: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: 200
  });
  return rows.map((i) => ({
    invoiceId: i.id,
    number: i.number,
    ticketId: i.ticketId,
    ticketNumber: i.ticket ? formatTicketNumber(yard.code, i.ticket.direction, i.ticket.number) : null,
    sellerName: sellerName(i.seller),
    accountName: i.account?.name || null,
    totalCents: i.totalCents,
    paidCents: i.paidCents,
    balanceCents: Math.max(0, i.totalCents - i.paidCents),
    dueOn: i.dueOn,
    createdAt: i.createdAt
  }));
}
var import_decimal7, db, DAY, staffOnly, sellerName, staffBoardTypeDefs, staffBoardQueryDefs, staffBoardResolvers;
var init_staff_boards = __esm({
  "features/keystone/commands/staff-boards.ts"() {
    "use strict";
    import_decimal7 = require("decimal.js");
    init_access();
    init_command();
    init_domain();
    init_tickets();
    init_tickets2();
    db = (c) => c.sudo().prisma;
    DAY = 864e5;
    staffOnly = (c, ...flags) => {
      if (!isStaff(c.session)) throw new CommandError("Staff only.", "FORBIDDEN");
      if (flags.length && !flags.some((f2) => hasFlag(c.session, f2))) throw new CommandError("Your role cannot see this.", "FORBIDDEN");
    };
    sellerName = (s) => s ? `${s.firstName} ${s.lastName}`.trim() : null;
    staffBoardTypeDefs = `
  type ScaleHouseVisitCard { visitId: ID!, code: String, status: String!, sellerId: ID, sellerName: String, plannedDate: DateTime, vehiclePlate: String, expectedItems: [String!]! }
  type ScaleHouseTicketCard { ticketId: ID!, number: String!, direction: String!, sellerId: ID, sellerName: String, accountId: ID, accountName: String, vehiclePlate: String, lineCount: Int!, totalCents: Int!, payWeight: String!, openedAt: DateTime!, minutesOpen: Int!, missing: [ComplianceItem!]! }
  type ScaleHousePayoutCard { payoutId: ID!, ticketId: ID, number: String, sellerName: String, accountName: String, amountCents: Int!, status: String!, releaseAt: DateTime, allowedMethods: [String!]!, completedAt: DateTime }
  type ScaleHouseBoard { yardId: ID!, yardName: String!, generatedAt: DateTime!, checkedIn: [ScaleHouseVisitCard!]!, weighing: [ScaleHouseTicketCard!]!, readyToComplete: [ScaleHouseTicketCard!]!, readyToPay: [ScaleHousePayoutCard!]! }

  type DrawerEventRow { id: ID!, kind: String!, amountCents: Int!, note: String, payoutId: ID, ticketId: ID, createdAt: DateTime! }
  type DrawerKindTotal { kind: String!, count: Int!, amountCents: Int! }
  type DrawerSessionState { id: ID!, status: String!, cashierId: ID, cashierName: String, isMine: Boolean!, openingFloatCents: Int!, expectedCents: Int!, countedCents: Int, varianceCents: Int, openedAt: DateTime, totals: [DrawerKindTotal!]!, events: [DrawerEventRow!]! }
  type DrawerLastClose { id: ID!, closedAt: DateTime, cashierName: String, countedCents: Int, varianceCents: Int, approvedByName: String }
  type DrawerStateRow { drawerId: ID!, name: String!, session: DrawerSessionState, lastClosed: DrawerLastClose }
  type DrawerState { yardId: ID!, drawers: [DrawerStateRow!]!, pendingApproval: Int! }

  type PriceGridRow { materialId: ID!, materialName: String!, code: String, categoryName: String, direction: String!, defaultUnit: String!, materialIsPublic: Boolean!, unit: String!, unitPrice: String, unitPriceHigh: String, isPublic: Boolean!, effectiveFrom: DateTime, publishedByName: String, previousPrice: String, change: String, scheduledPrice: String, scheduledFrom: DateTime }
  type PriceBoardGrid { priceListId: ID!, name: String!, kind: String!, yardId: ID, yardName: String, lastPublishedAt: DateTime, rows: [PriceGridRow!]! }

  type CollectCard { invoiceId: ID!, number: Int, ticketId: ID, ticketNumber: String, sellerName: String, accountName: String, totalCents: Int!, paidCents: Int!, balanceCents: Int!, dueOn: DateTime, createdAt: DateTime! }

  type SellerSearchResult { id: ID!, name: String!, phone: String, email: String, city: String, status: String!, idVerification: String!, matchedOn: [String!]!, idKind: String, idLast4: String, idExpiresOn: DateTime, plates: [String!]!, lastTicketAt: DateTime, ticketCount: Int! }
`;
    staffBoardQueryDefs = `
  scaleHouseBoard(yardId: ID!): ScaleHouseBoard
  drawerState(yardId: ID!): DrawerState
  priceBoardGrid(priceListId: ID!): PriceBoardGrid
  searchSellers(q: String!, limit: Int): [SellerSearchResult!]!
  collectQueue(yardId: ID!): [CollectCard!]!
`;
    staffBoardResolvers = {
      Query: {
        scaleHouseBoard: async (_, { yardId }, c) => {
          staffOnly(c, "canManageTickets", "canGradeTickets", "canPaySellers");
          requireYard(c.session, yardId);
          return scaleHouseBoard(db(c), yardId);
        },
        drawerState: async (_, { yardId }, c) => {
          staffOnly(c, "canPaySellers", "canManageCashDrawers", "canManageFinance");
          requireYard(c.session, yardId);
          return drawerState(db(c), c.session, yardId);
        },
        priceBoardGrid: async (_, { priceListId }, c) => {
          staffOnly(c, "canManagePricing", "canManageTickets", "canManageMaterials");
          const list12 = await db(c).priceList.findUnique({ where: { id: priceListId } });
          if (!list12) throw new CommandError("Price list not found.", "NOT_FOUND");
          if (list12.yardId) requireYard(c.session, list12.yardId);
          else if (!seesAllYards(c.session) && !hasFlag(c.session, "canManagePricing")) throw new CommandError("Your role cannot see this list.", "FORBIDDEN");
          return priceBoardGrid(db(c), priceListId);
        },
        collectQueue: async (_, { yardId }, c) => {
          staffOnly(c, "canPaySellers", "canManageCashDrawers", "canManageFinance");
          requireYard(c.session, yardId);
          return collectQueue(db(c), yardId);
        },
        searchSellers: async (_, { q, limit }, c) => {
          staffOnly(c, "canManageTickets", "canManageSellers", "canManageCompliance", "canPaySellers");
          return searchSellers(db(c), q, limit ?? 25);
        }
      }
    };
  }
});

// features/integrations/payment/manual.ts
var manual_exports = {};
__export(manual_exports, {
  capturePaymentFunction: () => capturePaymentFunction,
  createPaymentFunction: () => createPaymentFunction,
  generatePaymentLinkFunction: () => generatePaymentLinkFunction,
  getPaymentStatusFunction: () => getPaymentStatusFunction,
  handleWebhookFunction: () => handleWebhookFunction,
  refundPaymentFunction: () => refundPaymentFunction
});
function asNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}
function asString(value, fallback = "") {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}
async function handleWebhookFunction() {
  throw new Error("Pay-in-person payments do not accept webhooks.");
}
async function createPaymentFunction({ amount, currency }) {
  return {
    status: "pending",
    data: {
      status: "pending",
      amount: asNumber(amount),
      currency: asString(currency, "usd").toLowerCase(),
      provider: "manual",
      settlement: "offline"
    }
  };
}
async function capturePaymentFunction() {
  throw new Error("Pay-in-person payments are not captured by a processor. Record the payment at checkout.");
}
async function refundPaymentFunction() {
  throw new Error("Pay-in-person payments are not refunded by a processor. Record a cash refund from the checkout receipt.");
}
async function getPaymentStatusFunction() {
  throw new Error("Pay-in-person payments have no processor status to check.");
}
async function generatePaymentLinkFunction() {
  return null;
}
var init_manual = __esm({
  "features/integrations/payment/manual.ts"() {
    "use strict";
  }
});

// features/integrations/payment/stripe.ts
var stripe_exports = {};
__export(stripe_exports, {
  capturePaymentFunction: () => capturePaymentFunction2,
  createPaymentFunction: () => createPaymentFunction2,
  generatePaymentLinkFunction: () => generatePaymentLinkFunction2,
  getPaymentStatusFunction: () => getPaymentStatusFunction2,
  handleWebhookFunction: () => handleWebhookFunction2,
  refundPaymentFunction: () => refundPaymentFunction2,
  stripeConfigured: () => stripeConfigured,
  verifyStripeSignature: () => verifyStripeSignature
});
function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
function secretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Card payments are not set up yet. Add the Stripe secret key in Settings \u2192 Payments, or take payment in person.");
  return key;
}
function form(values) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== void 0 && value !== "") body.append(key, String(value));
  return body;
}
async function stripe(path2, init = {}) {
  const response = await fetch(`${API}${path2}`, {
    method: init.method || "GET",
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      ...init.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {},
      ...init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}
    },
    body: init.body,
    redirect: "error"
  });
  const json4 = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json4.error?.message || `Stripe request failed (${response.status}).`);
  return json4;
}
function sessionStatus(session) {
  if (session.payment_status === "paid" || session.payment_status === "no_payment_required") return "captured";
  if (session.status === "expired") return "expired";
  return "pending";
}
function asString2(value) {
  return typeof value === "string" ? value : "";
}
async function createPaymentFunction2({ amount, currency, successUrl, cancelUrl, description, idempotencyKey, metadata, customerEmail }) {
  const cents = Math.round(Number(amount));
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error("Payment amount must be greater than zero.");
  const meta = metadata && typeof metadata === "object" ? metadata : {};
  const session = await stripe("/checkout/sessions", {
    method: "POST",
    idempotencyKey: asString2(idempotencyKey) || void 0,
    body: form({
      mode: "payment",
      success_url: asString2(successUrl),
      cancel_url: asString2(cancelUrl),
      .../^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(asString2(customerEmail)) ? { customer_email: asString2(customerEmail) } : {},
      "line_items[0][quantity]": 1,
      "line_items[0][price_data][currency]": asString2(currency || "usd").toLowerCase(),
      "line_items[0][price_data][unit_amount]": cents,
      "line_items[0][price_data][product_data][name]": asString2(description) || "Payment",
      ...Object.fromEntries(Object.entries(meta).map(([key, value]) => [`metadata[${key}]`, asString2(value)])),
      ...Object.fromEntries(Object.entries(meta).map(([key, value]) => [`payment_intent_data[metadata][${key}]`, asString2(value)]))
    })
  });
  return { status: sessionStatus(session), id: session.id, url: session.url, data: { id: session.id, url: session.url, status: session.status, amount: session.amount_total, provider: "stripe" } };
}
async function getPaymentStatusFunction2({ paymentId }) {
  const session = await stripe(`/checkout/sessions/${encodeURIComponent(asString2(paymentId))}?expand[]=payment_intent.latest_charge`);
  const intent = session.payment_intent && typeof session.payment_intent === "object" ? session.payment_intent : null;
  const charge = intent && intent.latest_charge && typeof intent.latest_charge === "object" ? intent.latest_charge : null;
  const refundedAmount = charge ? charge.amount_refunded : 0;
  let status2 = sessionStatus(session);
  if (status2 === "captured" && refundedAmount > 0) status2 = refundedAmount >= (session.amount_total || 0) ? "refunded" : "partially_refunded";
  return {
    status: status2,
    amount: session.amount_total,
    currency: session.currency,
    refundedAmount,
    data: { id: session.id, status: session.status, paymentStatus: session.payment_status, paymentIntent: intent?.id || session.payment_intent, amount: session.amount_total }
  };
}
async function capturePaymentFunction2(args) {
  return getPaymentStatusFunction2(args);
}
async function refundPaymentFunction2({ paymentId, amount, idempotencyKey }) {
  const session = await stripe(`/checkout/sessions/${encodeURIComponent(asString2(paymentId))}`);
  const intentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
  if (!intentId) throw new Error("This payment has nothing to refund.");
  const refund = await stripe("/refunds", {
    method: "POST",
    idempotencyKey: asString2(idempotencyKey) || void 0,
    body: form({ payment_intent: intentId, amount: amount == null ? void 0 : Math.round(Number(amount)) })
  });
  return { status: refund.status === "succeeded" ? "refunded" : refund.status, id: refund.id, amount: refund.amount, failureMessage: refund.failure_reason || "", data: refund };
}
function verifyStripeSignature(rawBody, header, secret2, toleranceSeconds = 300, now = Date.now()) {
  if (!header || !secret2) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.trim().split("=")).filter((p) => p.length === 2).map(([k, v]) => [k, v]));
  const timestamp4 = Number(parts.t);
  if (!Number.isFinite(timestamp4) || Math.abs(now / 1e3 - timestamp4) > toleranceSeconds) return false;
  const expected = (0, import_node_crypto6.createHmac)("sha256", secret2).update(`${parts.t}.${rawBody}`, "utf8").digest();
  const signatures = header.split(",").map((p) => p.trim()).filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  return signatures.some((sig) => {
    if (!/^[a-f0-9]{64}$/i.test(sig)) return false;
    const received = Buffer.from(sig, "hex");
    return received.length === expected.length && (0, import_node_crypto6.timingSafeEqual)(received, expected);
  });
}
async function handleWebhookFunction2({ event, headers, rawBody }) {
  const secret2 = process.env.STRIPE_WEBHOOK_SECRET || "";
  const signature = asString2(headers?.["stripe-signature"]);
  if (!verifyStripeSignature(asString2(rawBody), signature, secret2)) return { isValid: false };
  const record = event || {};
  const object = record.data?.object || {};
  const checkoutSessionId = object.object === "checkout.session" ? object.id : "";
  return { isValid: true, eventId: record.id, type: record.type, checkoutSessionId, paymentIntentId: object.object === "payment_intent" ? object.id : object.payment_intent || "", metadata: object.metadata || {} };
}
var import_node_crypto6, API, generatePaymentLinkFunction2;
var init_stripe = __esm({
  "features/integrations/payment/stripe.ts"() {
    "use strict";
    import_node_crypto6 = require("node:crypto");
    API = "https://api.stripe.com/v1";
    generatePaymentLinkFunction2 = createPaymentFunction2;
  }
});

// features/integrations/payment/index.ts
function isPaymentProviderAdapterCode(value) {
  return Object.prototype.hasOwnProperty.call(paymentProviderAdapters, value);
}
function getPaymentProviderRegistration(code) {
  const bare = code.replace(/^pp_/, "");
  return isPaymentProviderAdapterCode(bare) ? paymentProviderAdapters[bare] : null;
}
async function paymentAdapter(code) {
  const registration = getPaymentProviderRegistration(code);
  if (!registration) throw new Error(`Payment adapter ${code} is not registered.`);
  return { registration, adapter: await registration.load() };
}
var paymentProviderAdapters;
var init_payment = __esm({
  "features/integrations/payment/index.ts"() {
    "use strict";
    paymentProviderAdapters = {
      manual: { load: () => Promise.resolve().then(() => (init_manual(), manual_exports)), settlement: "offline", webhook: null },
      stripe: { load: () => Promise.resolve().then(() => (init_stripe(), stripe_exports)), settlement: "processor", webhook: { secretEnv: "STRIPE_WEBHOOK_SECRET", signatureHeader: "stripe-signature" } }
    };
  }
});

// features/keystone/lib/paymentWebhookSecurity.ts
function paymentWebhookPayloadHash(rawBody) {
  return (0, import_node_crypto7.createHash)("sha256").update(rawBody).digest("hex");
}
var import_node_crypto7;
var init_paymentWebhookSecurity = __esm({
  "features/keystone/lib/paymentWebhookSecurity.ts"() {
    "use strict";
    import_node_crypto7 = require("node:crypto");
  }
});

// features/keystone/commands/money.ts
var money_exports = {};
__export(money_exports, {
  activeCardProvider: () => activeCardProvider,
  approveDrawerCloseTx: () => approveDrawerCloseTx,
  approveSettlementTx: () => approveSettlementTx,
  buildSettlementTx: () => buildSettlementTx,
  cancelPayoutTx: () => cancelPayoutTx,
  countDrawerTx: () => countDrawerTx,
  createCardSessionTx: () => createCardSessionTx,
  drawerExpectedCents: () => drawerExpectedCents,
  finishRefund: () => finishRefund,
  invoiceAccountChargesTx: () => invoiceAccountChargesTx,
  moneyMutationDefs: () => moneyMutationDefs,
  moneyQueryDefs: () => moneyQueryDefs,
  moneyResolvers: () => moneyResolvers,
  moneyTypeDefs: () => moneyTypeDefs,
  moveDrawerCashTx: () => moveDrawerCashTx,
  openDrawerSessionTx: () => openDrawerSessionTx,
  payPayoutTx: () => payPayoutTx,
  processPaymentWebhook: () => processPaymentWebhook,
  publicBaseUrl: () => publicBaseUrl,
  reconcileCardSession: () => reconcileCardSession,
  recordInvoicePaymentTx: () => recordInvoicePaymentTx,
  recountDrawerTx: () => recountDrawerTx,
  reserveRefundTx: () => reserveRefundTx,
  returnPayoutTx: () => returnPayoutTx,
  runProviderRefund: () => runProviderRefund,
  startProviderCheckout: () => startProviderCheckout,
  voidInvoiceTx: () => voidInvoiceTx,
  voidSettlementTx: () => voidSettlementTx
});
async function drawerExpectedCents(tx, sessionId) {
  const events = await tx.cashDrawerEvent.findMany({ where: { sessionId }, select: { kind: true, amountCents: true } });
  return events.reduce((sum, e) => sum + (e.kind === "payout" || e.kind === "drop" ? -e.amountCents : e.amountCents), 0);
}
async function lockOpenDrawerSession(ctx, sessionId, { mine = true } = {}) {
  const row = await lockRow(ctx.tx, "CashDrawerSession", sessionId);
  if (!row) refuse("Drawer session not found.");
  if (row.status !== "open") refuse("This drawer session is not open.");
  if (mine && row.cashier !== ctx.actorId && !hasFlag(ctx.session, "canManageCashDrawers")) refuse("This is another cashier\u2019s drawer.");
  const drawer = await ctx.tx.cashDrawer.findUnique({ where: { id: row.drawer } });
  requireYard(ctx.session, drawer?.yardId);
  return { row, drawer };
}
async function drawerEvent(ctx, sessionId, kind, amountCents, referenceKey, extra = {}) {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) refuse("The amount must be above zero.");
  await ctx.tx.cashDrawerEvent.create({ data: { sessionId, kind, amountCents, referenceKey, createdById: ctx.actorId, note: "", ...extra } });
  const expected = await drawerExpectedCents(ctx.tx, sessionId);
  await ctx.tx.cashDrawerSession.update({ where: { id: sessionId }, data: { expectedCents: expected } });
  return expected;
}
async function openDrawerSessionTx(ctx, input) {
  const drawer = await ctx.tx.cashDrawer.findUnique({ where: { id: input.drawerId } });
  if (!drawer || !drawer.isActive) refuse("Drawer not found.");
  requireYard(ctx.session, drawer.yardId);
  const float = Math.trunc(Number(input.openingFloatCents));
  if (!Number.isSafeInteger(float) || float < 0) refuse("Count the opening float.");
  if (await ctx.tx.cashDrawerSession.findFirst({ where: { drawerId: drawer.id, status: { in: ["open", "counting"] } } })) refuse("This drawer already has an open session.");
  if (await ctx.tx.cashDrawerSession.findFirst({ where: { cashierId: ctx.actorId, status: { in: ["open", "counting"] } } })) refuse("You already have a drawer open.");
  const session = await ctx.tx.cashDrawerSession.create({ data: { drawerId: drawer.id, cashierId: ctx.actorId, status: "open", openingFloatCents: float, expectedCents: float, openedAt: ctx.now } });
  if (float > 0) await ctx.tx.cashDrawerEvent.create({ data: { sessionId: session.id, kind: "open", amountCents: float, referenceKey: `drawer:${session.id}:open`, createdById: ctx.actorId, note: "Opening float" } });
  await ctx.audit({ eventType: "drawer.opened", aggregateType: "CashDrawerSession", aggregateId: session.id, yardId: drawer.yardId, after: { openingFloatCents: float } });
  return session;
}
async function moveDrawerCashTx(ctx, input, key) {
  if (input.kind !== "add" && input.kind !== "drop") refuse("Choose add or drop.");
  const { row, drawer } = await lockOpenDrawerSession(ctx, input.sessionId);
  const amount = Math.trunc(Number(input.amountCents));
  if (input.kind === "drop" && amount > row.expectedCents) refuse("You cannot drop more cash than the drawer holds.");
  const expected = await drawerEvent(ctx, row.id, input.kind, amount, `drawer:${row.id}:${input.kind}:${key}`, { note: input.note || "" });
  await ctx.audit({ eventType: `drawer.${input.kind}`, aggregateType: "CashDrawerSession", aggregateId: row.id, yardId: drawer.yardId, after: { amountCents: amount, expectedCents: expected } });
  return ctx.tx.cashDrawerSession.findUnique({ where: { id: row.id } });
}
async function countDrawerTx(ctx, input) {
  const { row, drawer } = await lockOpenDrawerSession(ctx, input.sessionId);
  const counted = Math.trunc(Number(input.countedCents));
  if (!Number.isSafeInteger(counted) || counted < 0) refuse("Enter the counted cash.");
  const expected = await drawerExpectedCents(ctx.tx, row.id);
  const variance = counted - expected;
  const closes = variance === 0;
  await compareAndSet(ctx.tx, "cashDrawerSession", row.id, "open", { status: closes ? "closed" : "counting", countedCents: counted, varianceCents: variance, expectedCents: expected, ...closes ? { closedAt: ctx.now } : {} });
  await ctx.audit({ eventType: closes ? "drawer.closed" : "drawer.counted", aggregateType: "CashDrawerSession", aggregateId: row.id, yardId: drawer.yardId, after: { countedCents: counted, expectedCents: expected, varianceCents: variance } });
  return ctx.tx.cashDrawerSession.findUnique({ where: { id: row.id } });
}
async function approveDrawerCloseTx(ctx, input) {
  const row = await lockRow(ctx.tx, "CashDrawerSession", input.sessionId);
  if (!row) refuse("Drawer session not found.");
  const drawer = await ctx.tx.cashDrawer.findUnique({ where: { id: row.drawer } });
  requireYard(ctx.session, drawer?.yardId);
  if (row.status !== "counting") refuse("Only a counted drawer with a variance waits for approval.");
  const note = String(input.note || "").trim();
  if (note.length < 3) refuse("Write a note explaining the variance.");
  if (row.cashier === ctx.actorId && !hasFlag(ctx.session, "canManageSettings")) refuse("Another manager must approve your own drawer variance.");
  await compareAndSet(ctx.tx, "cashDrawerSession", row.id, "counting", { status: "closed", closedAt: ctx.now, approvedById: ctx.actorId, approvalNote: note });
  await ctx.audit({ eventType: "drawer.variance_approved", aggregateType: "CashDrawerSession", aggregateId: row.id, yardId: drawer?.yardId, after: { varianceCents: row.varianceCents }, reason: note });
  return ctx.tx.cashDrawerSession.findUnique({ where: { id: row.id } });
}
async function recountDrawerTx(ctx, input) {
  const row = await lockRow(ctx.tx, "CashDrawerSession", input.sessionId);
  if (!row || row.status !== "counting") refuse("Only a counted drawer can be recounted.");
  if (row.cashier !== ctx.actorId && !hasFlag(ctx.session, "canManageCashDrawers")) refuse("This is another cashier\u2019s drawer.");
  await compareAndSet(ctx.tx, "cashDrawerSession", row.id, "counting", { status: "open", countedCents: null, varianceCents: null });
  return ctx.tx.cashDrawerSession.findUnique({ where: { id: row.id } });
}
async function cashPaidToday(tx, payout, now) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const where = { status: "paid", method: "cash", paidAt: { gte: start }, id: { not: payout.id } };
  if (payout.sellerId) where.sellerId = payout.sellerId;
  else if (payout.accountId) where.accountId = payout.accountId;
  else return 0;
  const agg = await tx.payout.aggregate({ where, _sum: { amountCents: true } });
  return agg._sum.amountCents || 0;
}
async function payPayoutTx(ctx, input) {
  const { tx, now } = ctx;
  await refreshDuePayouts(tx, now, { payoutId: input.payoutId });
  const payout = await lockRow(tx, "Payout", input.payoutId);
  if (!payout) refuse("Payout not found.");
  const ticket = payout.ticket ? await tx.scaleTicket.findUnique({ where: { id: payout.ticket } }) : null;
  const yardId = ticket?.yardId || null;
  if (yardId) requireYard(ctx.session, yardId);
  if (!hasFlag(ctx.session, "canPaySellers") && !payout.settlement) throw new CommandError("You do not have permission to do this.", "FORBIDDEN");
  if (payout.status === "paid") refuse("This payout is already paid.");
  if (payout.status === "held") {
    if (await hasPoliceHold(tx, payout.ticket)) refuse("A police hold is on this ticket. The payout cannot be paid.");
    refuse(`This payout is held until ${new Date(payout.releaseAt).toISOString()}.`);
  }
  if (payout.status !== "ready") refuse(`This payout is ${payout.status}.`);
  if (await hasPoliceHold(tx, payout.ticket)) refuse("A police hold is on this ticket. The payout cannot be paid.");
  const allowed = Array.isArray(payout.allowedMethods) && payout.allowedMethods.length ? payout.allowedMethods : ["cash", "check", "transfer"];
  if (!allowed.includes(input.method)) refuse(`This payout can be paid only by ${allowed.join(" or ")}.`);
  const data = { status: "paid", method: input.method, paidById: ctx.actorId, paidAt: now };
  let cashCents = payout.amountCents;
  if (input.method === "cash") {
    if (!input.drawerSessionId) refuse("Open your drawer to pay cash.");
    const { row } = await lockOpenDrawerSession(ctx, input.drawerSessionId);
    const { profile } = yardId ? await yardRules(tx, yardId) : { profile: {} };
    if (profile.cashRounding === "nickel_up") cashCents = roundCashUpToNickel(payout.amountCents);
    if (profile.cashLimitPerTicketCents && cashCents > profile.cashLimitPerTicketCents) refuse(`Cash over ${(profile.cashLimitPerTicketCents / 100).toFixed(2)} per ticket is not allowed here. Pay by check or transfer.`);
    if (profile.cashLimitPerDayCents && await cashPaidToday(tx, payout, now) + cashCents > profile.cashLimitPerDayCents) refuse("This seller has reached today\u2019s cash limit. Pay by check or transfer.");
    const expected = await drawerExpectedCents(tx, row.id);
    if (cashCents > expected) refuse(`The drawer holds ${(expected / 100).toFixed(2)}; add cash from the safe or pay by check.`);
    data.drawerSessionId = row.id;
  } else if (input.method === "check") {
    const checkNumber = String(input.checkNumber || "").trim();
    if (!checkNumber) refuse("Enter the check number.");
    data.checkNumber = checkNumber;
    data.bankAccountLabel = String(input.bankAccountLabel || "Operating").trim();
    const used = await tx.payout.findFirst({ where: { checkNumber, bankAccountLabel: data.bankAccountLabel, id: { not: payout.id } } });
    if (used) refuse(`Check ${checkNumber} on ${data.bankAccountLabel} is already used.`);
  } else {
    const reference = String(input.transferReference || "").trim();
    if (!reference) refuse("Enter the bank transfer reference.");
    data.transferReference = reference;
  }
  await compareAndSet(tx, "payout", payout.id, "ready", data, "This payout was just paid by someone else.");
  if (input.method === "cash") {
    await drawerEvent(ctx, String(data.drawerSessionId), "payout", cashCents, `payout:${payout.id}`, { payoutId: payout.id, ticketId: payout.ticket, note: cashCents !== payout.amountCents ? `Rounded up from ${payout.amountCents} cents` : "" });
  }
  await ctx.audit({ eventType: "payout.paid", aggregateType: "Payout", aggregateId: payout.id, yardId, after: { method: input.method, amountCents: payout.amountCents, cashCents: input.method === "cash" ? cashCents : void 0, checkNumber: data.checkNumber, transferReference: data.transferReference } });
  if (payout.ticket) await maybeSettleTicket(tx, payout.ticket, now);
  if (payout.settlement) await settleIfPaid(ctx, payout.settlement);
  return tx.payout.findUnique({ where: { id: payout.id } });
}
async function returnPayoutTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give the reason the payment came back.");
  const payout = await lockRow(ctx.tx, "Payout", input.payoutId);
  if (!payout) refuse("Payout not found.");
  if (payout.status !== "paid") refuse("Only a paid payout can be returned.");
  if (payout.method === "cash") refuse("A cash payout cannot be returned; record cash received with an adjustment ticket.");
  await compareAndSet(ctx.tx, "payout", payout.id, "paid", { status: "returned", returnReason: reason });
  const replacement = await ctx.tx.payout.create({
    data: {
      ticketId: payout.ticket,
      settlementId: payout.settlement,
      sellerId: payout.seller,
      accountId: payout.account,
      amountCents: payout.amountCents,
      status: "ready",
      allowedMethods: payout.allowedMethods,
      mailToAddress: payout.mailToAddress,
      replacesId: payout.id
    }
  });
  const lines = await ctx.tx.ticketLine.findMany({ where: { payouts: { some: { id: payout.id } } }, select: { id: true } });
  if (lines.length) await ctx.tx.payout.update({ where: { id: replacement.id }, data: { lines: { connect: lines } } });
  await ctx.audit({ eventType: "payout.returned", aggregateType: "Payout", aggregateId: payout.id, after: { replacementId: replacement.id }, reason });
  return replacement;
}
async function cancelPayoutTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const payout = await lockRow(ctx.tx, "Payout", input.payoutId);
  if (!payout) refuse("Payout not found.");
  await compareAndSet(ctx.tx, "payout", payout.id, ["ready", "held", "pending"], { status: "cancelled", cancelReason: reason }, "Only an unpaid payout can be cancelled.");
  await ctx.audit({ eventType: "payout.cancelled", aggregateType: "Payout", aggregateId: payout.id, reason });
  return ctx.tx.payout.findUnique({ where: { id: payout.id } });
}
async function applyPaymentToInvoice(ctx, invoiceId, amountCents) {
  const invoice = await lockRow(ctx.tx, "Invoice", invoiceId);
  if (!invoice) refuse("Invoice not found.");
  if (invoice.status === "void") refuse("This invoice is void.");
  if (invoice.status === "paid") refuse("This invoice is already paid.");
  const balance = invoice.totalCents - invoice.paidCents;
  if (amountCents > balance) refuse(`The balance due is ${(balance / 100).toFixed(2)}.`);
  const paid = invoice.paidCents + amountCents;
  const status2 = paid >= invoice.totalCents ? "paid" : "partially_paid";
  await compareAndSet(ctx.tx, "invoice", invoice.id, ["open", "partially_paid"], { paidCents: paid, status: status2 });
  if (status2 === "paid") await afterInvoicePaid(ctx, { ...invoice, id: invoice.id, status: status2, paidCents: paid });
  return status2;
}
async function afterInvoicePaid(ctx, invoice) {
  const full = await ctx.tx.invoice.findUnique({ where: { id: invoice.id } });
  if (full.kind === "sale") await afterSaleInvoicePaid(ctx.tx, full, ctx.now);
  if (full.ticketId) await maybeSettleTicket(ctx.tx, full.ticketId, ctx.now);
  if (full.settlementId) await settleIfPaid(ctx, full.settlementId);
  if (full.kind === "service" || full.serviceRequestId) {
    const request = await ctx.tx.serviceRequest.findFirst({ where: { OR: [{ invoiceId: full.id }, ...full.serviceRequestId ? [{ id: full.serviceRequestId }] : []] } });
    if (request?.status === "awaiting_payment") await ctx.tx.serviceRequest.updateMany({ where: { id: request.id, status: "awaiting_payment" }, data: { status: "requested" } });
  }
  await ctx.tx.accountCharge.updateMany({ where: { invoiceLine: { invoiceId: full.id }, status: "invoiced" }, data: { status: "settled" } });
}
async function recordInvoicePaymentTx(ctx, input, key) {
  const amount = Math.trunc(Number(input.amountCents));
  if (!Number.isSafeInteger(amount) || amount <= 0) refuse("The amount must be above zero.");
  if (!["wire", "ach", "check", "cash"].includes(input.method)) refuse("Choose wire, ACH, check or cash.");
  const reference = String(input.reference || "").trim();
  if (input.method !== "cash" && !reference) refuse("Enter the payment reference (wire, ACH or check number).");
  const status2 = await applyPaymentToInvoice(ctx, input.invoiceId, amount);
  const payment = await ctx.tx.payment.create({
    data: { invoiceId: input.invoiceId, method: input.method, amountCents: amount, reference, referenceKey: `manual:${input.method}:${reference || key}:${input.invoiceId}`, receivedAt: input.receivedAt ? new Date(input.receivedAt) : ctx.now, recordedById: ctx.actorId, status: "succeeded" }
  }).catch((error) => {
    if (error?.code === "P2002") refuse("This payment reference is already recorded on this invoice.");
    throw error;
  });
  if (input.method === "cash") {
    if (!input.drawerSessionId) refuse("Open your drawer to take cash.");
    const { row } = await lockOpenDrawerSession(ctx, input.drawerSessionId);
    const invoice = await ctx.tx.invoice.findUnique({ where: { id: input.invoiceId } });
    await drawerEvent(ctx, row.id, "collect", amount, `payment:${payment.id}`, { ticketId: invoice.ticketId, note: `Invoice ${invoice.number}` });
    if (invoice.ticketId) {
      await ctx.tx.$executeRawUnsafe(`UPDATE "ScaleTicket" SET "collectedCents" = "collectedCents" + $1 WHERE "id" = $2`, amount, invoice.ticketId);
      await maybeSettleTicket(ctx.tx, invoice.ticketId, ctx.now);
    }
  }
  await ctx.audit({ eventType: "invoice.payment_recorded", aggregateType: "Invoice", aggregateId: input.invoiceId, after: { paymentId: payment.id, method: input.method, amountCents: amount, reference, status: status2 } });
  return payment;
}
async function voidInvoiceTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const invoice = await lockRow(ctx.tx, "Invoice", input.invoiceId);
  if (!invoice) refuse("Invoice not found.");
  if (invoice.paidCents > 0) refuse("Money was received on this invoice; refund it first.");
  await compareAndSet(ctx.tx, "invoice", invoice.id, "open", { status: "void", voidReason: reason }, "Only an open invoice can be voided.");
  await ctx.tx.accountCharge.updateMany({ where: { invoiceLine: { invoiceId: invoice.id }, status: "invoiced" }, data: { status: "open", invoiceLineId: null } });
  await ctx.audit({ eventType: "invoice.voided", aggregateType: "Invoice", aggregateId: invoice.id, reason });
  return ctx.tx.invoice.findUnique({ where: { id: invoice.id } });
}
async function invoiceAccountChargesTx(ctx, input) {
  const account = await ctx.tx.account.findUnique({ where: { id: input.accountId } });
  if (!account) refuse("Account not found.");
  const charges = await ctx.tx.accountCharge.findMany({ where: { accountId: account.id, status: "open", settlementId: null } });
  if (!charges.length) refuse("This account has no open charges.");
  const total = charges.reduce((s, c) => s + c.amountCents, 0);
  if (total <= 0) refuse("The open charges do not add up to an amount due.");
  const number = await ctx.sequence("business", "invoice");
  const invoice = await ctx.tx.invoice.create({ data: { number, accountId: account.id, kind: "service", status: "open", subtotalCents: total, taxCents: 0, totalCents: total, dueOn: new Date(ctx.now.getTime() + Number(input.netDays ?? account.netDays ?? 30) * 864e5) } });
  for (const charge of charges) {
    const line = await ctx.tx.invoiceLine.create({ data: { invoiceId: invoice.id, description: charge.description || charge.kind, amountCents: charge.amountCents, kind: "fee" } });
    const won = await ctx.tx.accountCharge.updateMany({ where: { id: charge.id, status: "open" }, data: { status: "invoiced", invoiceLineId: line.id } });
    if (won.count !== 1) refuse("A charge changed while invoicing. Try again.");
  }
  await ctx.audit({ eventType: "invoice.issued", aggregateType: "Invoice", aggregateId: invoice.id, after: { totalCents: total, charges: charges.length } });
  return invoice;
}
function publicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "http://localhost:3000")).replace(/\/$/, "");
}
async function activeCardProvider(tx) {
  const provider = await tx.paymentProvider.findFirst({ where: { code: "pp_stripe", isInstalled: true } });
  if (!provider) refuse("Card payments are not switched on. Install the Stripe provider in Settings \u2192 Payments.");
  return provider;
}
async function createCardSessionTx(ctx, target, key) {
  const { tx } = ctx;
  let amountCents = 0;
  let description = "";
  let payerEmail = "";
  if (target.invoiceId) {
    const invoice = await lockRow(tx, "Invoice", target.invoiceId);
    if (!invoice || !["open", "partially_paid"].includes(invoice.status)) refuse("This invoice is not open.");
    amountCents = invoice.totalCents - invoice.paidCents;
    description = `Invoice ${invoice.number}`;
  } else if (target.serviceRequestId) {
    const request = await lockRow(tx, "ServiceRequest", target.serviceRequestId);
    if (!request || request.status !== "awaiting_payment") refuse("This request has nothing to pay.");
    amountCents = request.feeCents;
    description = `Service request ${request.number}`;
  } else refuse("Choose what to pay.");
  if (amountCents <= 0) refuse("Nothing is due.");
  const existing = await tx.paymentSession.findFirst({ where: { ...target.invoiceId ? { invoiceId: target.invoiceId } : { serviceRequestId: target.serviceRequestId }, status: "pending", amountCents, expiresAt: { gt: ctx.now } } });
  if (existing?.providerPaymentId) return { session: existing, reuse: true, description, payerEmail };
  const provider = await activeCardProvider(tx);
  const settings = await businessSettings(tx);
  const session = existing || await tx.paymentSession.create({
    data: {
      providerId: provider.id,
      invoiceId: target.invoiceId || null,
      serviceRequestId: target.serviceRequestId || null,
      payerId: ctx.actorId,
      amountCents,
      currencyCode: settings.currencyCode || "USD",
      status: "pending",
      idempotencyKeyHash: hashKey(`card-session:${key}`),
      expiresAt: new Date(ctx.now.getTime() + 23 * 36e5)
    }
  });
  if (ctx.actorId) payerEmail = (await tx.user.findUnique({ where: { id: ctx.actorId } }))?.email || "";
  return { session, reuse: false, description, payerEmail };
}
async function startProviderCheckout(prisma, sessionId, input) {
  const session = await prisma.paymentSession.findUnique({ where: { id: sessionId }, include: { provider: true } });
  if (session.providerPaymentId) {
    const meta = session.metadata || {};
    return { sessionId, url: meta.url || null };
  }
  const { adapter } = await paymentAdapter(session.provider.code);
  const base = publicBaseUrl();
  const sep = input.returnPath.includes("?") ? "&" : "?";
  const result = await adapter.createPaymentFunction({
    provider: { code: session.provider.code },
    amount: session.amountCents,
    currency: session.currencyCode,
    description: input.description,
    customerEmail: input.payerEmail,
    idempotencyKey: `recycling-session-${session.id}`,
    metadata: { paymentSessionId: session.id },
    successUrl: `${base}${input.returnPath}${sep}payment=${session.id}`,
    cancelUrl: `${base}${input.returnPath}${sep}payment=${session.id}&cancelled=1`
  });
  await prisma.paymentSession.updateMany({ where: { id: session.id, providerPaymentId: null }, data: { providerPaymentId: result.id, metadata: { url: result.url } } });
  return { sessionId, url: result.url };
}
async function reconcileCardSession(context, sessionId) {
  const prisma = context.sudo().prisma;
  const session = await prisma.paymentSession.findUnique({ where: { id: sessionId }, include: { provider: true } });
  if (!session) throw new CommandError("Payment not found.", "NOT_FOUND");
  const registration = getPaymentProviderRegistration(session.provider?.code || "");
  if (!registration || registration.settlement !== "processor" || !session.providerPaymentId) return session;
  if (!["pending", "requires_action", "authorized"].includes(session.status)) return session;
  const { adapter } = await paymentAdapter(session.provider.code);
  const remote = await adapter.getPaymentStatusFunction({ provider: { code: session.provider.code }, paymentId: session.providerPaymentId });
  const observed = String(remote.status || "");
  if (remote.amount != null && Number(remote.amount) !== session.amountCents) throw new CommandError("The provider reported a different amount. Review this payment with the provider.");
  const next = observed === "expired" ? "cancelled" : observed === "refunded" || observed === "partially_refunded" ? "captured" : observed;
  if (!SESSION_FORWARD[session.status]?.includes(next)) return session;
  return runCommand(context.sudo(), { name: "captureCardSession", input: { sessionId }, idempotencyKey: `${sessionId}:${next}` }, async (ctx) => {
    const row = await lockRow(ctx.tx, "PaymentSession", sessionId);
    if (!SESSION_FORWARD[row.status]?.includes(next)) return ctx.tx.paymentSession.findUnique({ where: { id: sessionId } });
    if (next !== "captured") {
      await compareAndSet(ctx.tx, "paymentSession", sessionId, row.status, { status: next });
      return ctx.tx.paymentSession.findUnique({ where: { id: sessionId } });
    }
    await compareAndSet(ctx.tx, "paymentSession", sessionId, row.status, { status: "captured", capturedAt: ctx.now, capturedCents: row.amountCents });
    const payment = await ctx.tx.payment.create({ data: { invoiceId: row.invoice, sessionId, method: "card", amountCents: row.amountCents, reference: row.providerPaymentId, referenceKey: `card:${row.providerPaymentId}`, receivedAt: ctx.now, status: "succeeded" } });
    if (row.invoice) {
      const invoice = await lockRow(ctx.tx, "Invoice", row.invoice);
      const room = invoice.totalCents - invoice.paidCents;
      if (invoice.status === "void" || room < row.amountCents) {
        await ctx.audit({ eventType: "payment.overpaid", aggregateType: "PaymentSession", aggregateId: sessionId, after: { invoiceId: row.invoice, amountCents: row.amountCents, balanceCents: room }, reason: "Card payment captured after the invoice was settled or voided; refund it." });
      } else {
        await applyPaymentToInvoice(ctx, row.invoice, row.amountCents);
      }
    }
    if (row.serviceRequest) {
      await ctx.tx.serviceRequest.updateMany({ where: { id: row.serviceRequest, status: "awaiting_payment" }, data: { status: "requested" } });
    }
    await ctx.audit({ eventType: "payment.captured", aggregateType: "PaymentSession", aggregateId: sessionId, after: { paymentId: payment.id, amountCents: row.amountCents } });
    return ctx.tx.paymentSession.findUnique({ where: { id: sessionId } });
  });
}
async function processPaymentWebhook(context, input) {
  const prisma = context.sudo().prisma;
  const code = input.providerCode.startsWith("pp_") ? input.providerCode : `pp_${input.providerCode}`;
  const registration = getPaymentProviderRegistration(code);
  if (!registration?.webhook) return { ok: false, status: 404, error: "Unknown provider." };
  const provider = await prisma.paymentProvider.findFirst({ where: { code, isInstalled: true } });
  if (!provider) return { ok: false, status: 404, error: "Provider is not installed." };
  let rawText;
  let event;
  try {
    rawText = new TextDecoder("utf-8", { fatal: true }).decode(input.rawBody);
    event = JSON.parse(rawText);
  } catch {
    return { ok: false, status: 400, error: "Body is not JSON." };
  }
  const { adapter } = await paymentAdapter(code);
  const verdict = await adapter.handleWebhookFunction({ provider: { code }, event, headers: input.headers, rawBody: rawText });
  if (!verdict?.isValid) return { ok: false, status: 400, error: "Signature is invalid." };
  const eventId = String(event?.id || "");
  if (!eventId) return { ok: false, status: 400, error: "Missing event id." };
  const payloadHash = paymentWebhookPayloadHash(input.rawBody);
  const existing = await prisma.paymentWebhookEvent.findUnique({ where: { providerEventId: `${code}:${eventId}` } });
  if (existing) return { ok: existing.payloadHash === payloadHash, status: existing.payloadHash === payloadHash ? 200 : 409, replayed: true };
  let sessionId = String(verdict.metadata?.paymentSessionId || "");
  if (!sessionId && verdict.checkoutSessionId) sessionId = (await prisma.paymentSession.findFirst({ where: { providerPaymentId: verdict.checkoutSessionId } }))?.id || "";
  let result = { ignored: true };
  if (sessionId) {
    const session = await reconcileCardSession(context, sessionId);
    result = { paymentSessionId: sessionId, status: session?.status };
  }
  try {
    await prisma.paymentWebhookEvent.create({ data: { provider: code, providerEventId: `${code}:${eventId}`, type: String(event?.type || ""), payloadHash, processedAt: /* @__PURE__ */ new Date(), result } });
  } catch (error) {
    if (error?.code !== "P2002") throw error;
    return { ok: true, status: 200, replayed: true };
  }
  return { ok: true, status: 200, replayed: false, result };
}
async function reserveRefundTx(ctx, input, key) {
  const amount = Math.trunc(Number(input.amountCents));
  if (!Number.isSafeInteger(amount) || amount <= 0) refuse("The refund must be above zero.");
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason for the refund.");
  const payment = await lockRow(ctx.tx, "Payment", input.paymentId);
  if (!payment || payment.status !== "succeeded") refuse("Payment not found.");
  const pending = await ctx.tx.refund.aggregate({ where: { paymentId: payment.id, status: "pending" }, _sum: { amountCents: true } });
  const room = payment.amountCents - payment.refundedCents - (pending._sum.amountCents || 0);
  if (amount > room) refuse(`At most ${(room / 100).toFixed(2)} can be refunded on this payment.`);
  const refund = await ctx.tx.refund.create({ data: { paymentId: payment.id, sessionId: payment.session, amountCents: amount, reason, status: "pending", claimId: input.claimId || null, serviceRequestId: input.serviceRequestId || null, createdById: ctx.actorId, idempotencyKeyHash: hashKey(`refund:${key}`) } });
  if (payment.method !== "card") {
    await finishRefund(ctx, refund.id, { ok: true, providerRefundId: null });
  }
  await ctx.audit({ eventType: "refund.created", aggregateType: "Refund", aggregateId: refund.id, after: { paymentId: payment.id, amountCents: amount, method: payment.method }, reason });
  return ctx.tx.refund.findUnique({ where: { id: refund.id } });
}
async function finishRefund(ctx, refundId, outcome) {
  const refund = await lockRow(ctx.tx, "Refund", refundId);
  if (!refund || refund.status !== "pending") return;
  if (!outcome.ok) {
    await compareAndSet(ctx.tx, "refund", refundId, "pending", { status: "failed", failureMessage: outcome.failureMessage || "The provider refused the refund." });
    return;
  }
  await compareAndSet(ctx.tx, "refund", refundId, "pending", { status: "succeeded", providerRefundId: outcome.providerRefundId });
  const payment = await lockRow(ctx.tx, "Payment", refund.payment);
  await ctx.tx.payment.update({ where: { id: payment.id }, data: { refundedCents: payment.refundedCents + refund.amountCents } });
  if (payment.session) {
    const s = await lockRow(ctx.tx, "PaymentSession", payment.session);
    const refunded = s.refundedCents + refund.amountCents;
    await ctx.tx.paymentSession.update({ where: { id: s.id }, data: { refundedCents: refunded, status: refunded >= s.capturedCents ? "refunded" : "partially_refunded" } });
  }
  if (payment.invoice && !refund.claim) {
    const invoice = await lockRow(ctx.tx, "Invoice", payment.invoice);
    await ctx.tx.invoice.update({ where: { id: invoice.id }, data: { refundedCents: invoice.refundedCents + refund.amountCents } });
  }
}
async function runProviderRefund(context, refundId) {
  const prisma = context.sudo().prisma;
  const refund = await prisma.refund.findUnique({ where: { id: refundId }, include: { session: { include: { provider: true } } } });
  if (!refund || refund.status !== "pending" || !refund.session?.providerPaymentId) return refund;
  const { adapter } = await paymentAdapter(refund.session.provider.code);
  let outcome;
  try {
    const result = await adapter.refundPaymentFunction({ provider: { code: refund.session.provider.code }, paymentId: refund.session.providerPaymentId, amount: refund.amountCents, idempotencyKey: `recycling-refund-${refund.id}` });
    outcome = { ok: result.status === "refunded" || result.status === "pending", providerRefundId: result.id || null, failureMessage: result.failureMessage };
  } catch (error) {
    outcome = { ok: false, providerRefundId: null, failureMessage: error instanceof Error ? error.message : String(error) };
  }
  await runCommand(context.sudo(), { name: "finishRefund", input: { refundId }, idempotencyKey: `finish:${refundId}` }, async (ctx) => {
    await finishRefund(ctx, refundId, outcome);
    return { id: refundId };
  });
  return prisma.refund.findUnique({ where: { id: refundId } });
}
async function buildSettlementTx(ctx, input) {
  const { tx } = ctx;
  const account = await tx.account.findUnique({ where: { id: input.accountId } });
  if (!account) refuse("Account not found.");
  const start = new Date(input.periodStart);
  const end = new Date(input.periodEnd);
  const dayOnly = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v));
  const days = dayOnly(input.periodStart) && dayOnly(input.periodEnd);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || (days ? end < start : end <= start)) refuse("The period is not valid.");
  const zone = (await businessSettings(tx))?.timezone || "America/New_York";
  const localDay = (d) => startOfLocalDay(new Date(d.getTime() + 12 * 36e5), zone);
  const from = days ? localDay(start) : start;
  const until = days ? new Date(localDay(end).getTime() + 26 * 36e5) : end;
  await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))", "recycling-settlement", account.id);
  const tickets = await tx.scaleTicket.findMany({ where: { accountId: account.id, paymentMode: "on_account", status: "completed", settlementId: null, completedAt: { gte: from, lt: days ? startOfLocalDay(until, zone) : until } } });
  const charges = await tx.accountCharge.findMany({ where: { accountId: account.id, status: "open", settlementId: null, OR: [{ serviceDate: null }, { serviceDate: { lt: days ? startOfLocalDay(until, zone) : until } }] } });
  const donations = account.isNonprofit ? await tx.donation.findMany({ where: { accountId: account.id, status: "credited", settlementId: null, kind: "payout_donation" } }) : [];
  if (!tickets.length && !charges.length && !donations.length) refuse("Nothing is due for this account in that period.");
  const ticketTotal = tickets.reduce((s, t) => s + t.totalCents, 0);
  const chargeTotal = charges.reduce((s, c) => s + c.amountCents, 0);
  const donationTotal = donations.reduce((s, d) => s + d.amountCents, 0);
  const number = await ctx.sequence("business", "settlement");
  const settlement = await tx.settlement.create({
    data: { accountId: account.id, number, status: "draft", periodStart: start, periodEnd: end, ticketTotalCents: ticketTotal, chargeTotalCents: chargeTotal, donationTotalCents: donationTotal, netCents: ticketTotal - chargeTotal + donationTotal }
  });
  for (const t of tickets) if ((await tx.scaleTicket.updateMany({ where: { id: t.id, settlementId: null, status: "completed" }, data: { settlementId: settlement.id } })).count !== 1) refuse("A ticket joined another settlement. Try again.");
  for (const c of charges) if ((await tx.accountCharge.updateMany({ where: { id: c.id, settlementId: null, status: "open" }, data: { settlementId: settlement.id } })).count !== 1) refuse("A charge joined another settlement. Try again.");
  for (const d of donations) if ((await tx.donation.updateMany({ where: { id: d.id, settlementId: null, status: "credited" }, data: { settlementId: settlement.id } })).count !== 1) refuse("A donation joined another settlement. Try again.");
  await ctx.audit({ eventType: "settlement.built", aggregateType: "Settlement", aggregateId: settlement.id, after: { tickets: tickets.length, charges: charges.length, donations: donations.length, netCents: settlement.netCents } });
  return settlement;
}
async function approveSettlementTx(ctx, input) {
  const { tx, now } = ctx;
  const s = await lockRow(tx, "Settlement", input.settlementId);
  if (!s) refuse("Settlement not found.");
  const account = await tx.account.findUnique({ where: { id: s.account } });
  const data = { status: "approved", approvedById: ctx.actorId, approvedAt: now };
  if (s.netCents > 0) {
    const payout = await tx.payout.create({ data: { settlementId: s.id, accountId: s.account, amountCents: s.netCents, status: "ready", allowedMethods: ["check", "transfer"] } });
    data.payoutId = payout.id;
  } else if (s.netCents < 0) {
    const number = await ctx.sequence("business", "invoice");
    const invoice = await tx.invoice.create({ data: { number, accountId: s.account, kind: "settlement_balance", status: "open", subtotalCents: -s.netCents, taxCents: 0, totalCents: -s.netCents, settlementId: s.id, dueOn: new Date(now.getTime() + Number(account?.netDays ?? 30) * 864e5), lines: { create: [{ description: `Settlement ${s.number} balance`, amountCents: -s.netCents, kind: "adjustment" }] } } });
    data.invoiceId = invoice.id;
  }
  await compareAndSet(tx, "settlement", s.id, "draft", data, "Only a draft settlement can be approved.");
  await tx.accountCharge.updateMany({ where: { settlementId: s.id, status: "open" }, data: { status: "settled" } });
  if (s.netCents === 0) await markSettlementPaid(ctx, s.id);
  await ctx.audit({ eventType: "settlement.approved", aggregateType: "Settlement", aggregateId: s.id, after: { netCents: s.netCents, payoutId: data.payoutId, invoiceId: data.invoiceId } });
  return tx.settlement.findUnique({ where: { id: s.id } });
}
async function markSettlementPaid(ctx, settlementId) {
  const won = await ctx.tx.settlement.updateMany({ where: { id: settlementId, status: "approved" }, data: { status: "paid", paidAt: ctx.now } });
  if (won.count !== 1) return;
  await ctx.tx.donation.updateMany({ where: { settlementId, status: "credited" }, data: { status: "disbursed" } });
  const tickets = await ctx.tx.scaleTicket.findMany({ where: { settlementId }, select: { id: true } });
  for (const t of tickets) await maybeSettleTicket(ctx.tx, t.id, ctx.now);
  await ctx.audit({ eventType: "settlement.paid", aggregateType: "Settlement", aggregateId: settlementId });
}
async function settleIfPaid(ctx, settlementId) {
  const s = await ctx.tx.settlement.findUnique({ where: { id: settlementId }, include: { payout: true, invoice: true } });
  if (!s || s.status !== "approved") return;
  if (s.payout && s.payout.status === "paid" || s.invoice && s.invoice.status === "paid") await markSettlementPaid(ctx, settlementId);
}
async function voidSettlementTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const s = await lockRow(ctx.tx, "Settlement", input.settlementId);
  if (!s) refuse("Settlement not found.");
  if (s.status === "approved") {
    const payout = s.payout ? await ctx.tx.payout.findUnique({ where: { id: s.payout } }) : null;
    const invoice = s.invoice ? await ctx.tx.invoice.findUnique({ where: { id: s.invoice } }) : null;
    if (payout?.status === "paid" || invoice && invoice.paidCents > 0) refuse("Money moved on this settlement; it cannot be voided.");
    if (payout) await compareAndSet(ctx.tx, "payout", payout.id, ["ready", "held", "pending"], { status: "cancelled", cancelReason: `Settlement voided: ${reason}` });
    if (invoice) await compareAndSet(ctx.tx, "invoice", invoice.id, "open", { status: "void", voidReason: `Settlement voided: ${reason}` });
    await ctx.tx.accountCharge.updateMany({ where: { settlementId: s.id, status: "settled" }, data: { status: "open" } });
  }
  await compareAndSet(ctx.tx, "settlement", s.id, ["draft", "approved"], { status: "void", voidReason: reason }, "A paid settlement cannot be voided.");
  await ctx.tx.scaleTicket.updateMany({ where: { settlementId: s.id }, data: { settlementId: null } });
  await ctx.tx.accountCharge.updateMany({ where: { settlementId: s.id }, data: { settlementId: null } });
  await ctx.tx.donation.updateMany({ where: { settlementId: s.id }, data: { settlementId: null } });
  await ctx.audit({ eventType: "settlement.voided", aggregateType: "Settlement", aggregateId: s.id, reason });
  return ctx.tx.settlement.findUnique({ where: { id: s.id } });
}
async function canSeeInvoice(context, invoice) {
  const session = context.session;
  if (hasFlag(session, "canManageFinance") || hasFlag(session, "canPaySellers")) return true;
  if (!session?.itemId) return false;
  const prisma = context.sudo().prisma;
  if (invoice.accountId && await prisma.accountContact.findFirst({ where: { accountId: invoice.accountId, userId: session.itemId, status: "active", role: { in: ["owner", "billing", "admin"] } } })) return true;
  if (invoice.sellerId && await prisma.seller.findFirst({ where: { id: invoice.sellerId, userId: session.itemId } })) return true;
  return false;
}
var import_node_crypto8, hashKey, SESSION_FORWARD, moneyTypeDefs, moneyMutationDefs, moneyQueryDefs, moneyResolvers;
var init_money = __esm({
  "features/keystone/commands/money.ts"() {
    "use strict";
    import_node_crypto8 = require("node:crypto");
    init_access();
    init_command();
    init_domain();
    init_sales();
    init_staff_boards();
    init_ticketMath();
    init_payment();
    init_paymentWebhookSecurity();
    hashKey = (value) => (0, import_node_crypto8.createHash)("sha256").update(value).digest("hex");
    SESSION_FORWARD = {
      pending: ["captured", "failed", "cancelled", "expired"],
      requires_action: ["captured", "failed", "cancelled", "expired"],
      authorized: ["captured", "failed", "cancelled"]
    };
    moneyTypeDefs = `
  type CardCheckout { paymentSessionId: ID!, url: String }
`;
    moneyMutationDefs = `
  openDrawerSession(drawerId: ID!, openingFloatCents: Int!, idempotencyKey: String): CashDrawerSession
  moveDrawerCash(sessionId: ID!, kind: String!, amountCents: Int!, note: String, idempotencyKey: String!): CashDrawerSession
  countDrawer(sessionId: ID!, countedCents: Int!, idempotencyKey: String): CashDrawerSession
  recountDrawer(sessionId: ID!): CashDrawerSession
  approveDrawerClose(sessionId: ID!, note: String!, idempotencyKey: String): CashDrawerSession
  payPayout(payoutId: ID!, method: String!, drawerSessionId: ID, checkNumber: String, bankAccountLabel: String, transferReference: String, idempotencyKey: String): Payout
  returnPayout(payoutId: ID!, reason: String!, idempotencyKey: String): Payout
  cancelPayout(payoutId: ID!, reason: String!, idempotencyKey: String): Payout
  recordInvoicePayment(invoiceId: ID!, method: String!, amountCents: Int!, reference: String, drawerSessionId: ID, receivedAt: String, idempotencyKey: String!): Payment
  voidInvoice(invoiceId: ID!, reason: String!, idempotencyKey: String): Invoice
  invoiceAccountCharges(accountId: ID!, netDays: Int, idempotencyKey: String): Invoice
  payInvoiceByCard(invoiceId: ID!, returnPath: String, idempotencyKey: String!): CardCheckout
  reconcilePaymentSession(paymentSessionId: ID!): PaymentSession
  refundPayment(paymentId: ID!, amountCents: Int!, reason: String!, idempotencyKey: String!): Refund
  buildSettlement(accountId: ID!, periodStart: String!, periodEnd: String!, idempotencyKey: String): Settlement
  approveSettlement(settlementId: ID!, idempotencyKey: String): Settlement
  voidSettlement(settlementId: ID!, reason: String!, idempotencyKey: String): Settlement
`;
    moneyQueryDefs = `
  payoutQueue(yardId: ID, includeReturned: Boolean): [Payout!]
`;
    moneyResolvers = {
      Mutation: {
        openDrawerSession: (_, a, c) => runCommand(c, { name: "openDrawerSession", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canPaySellers", "canManageCashDrawers"], aggregateType: "CashDrawerSession" }, (ctx) => openDrawerSessionTx(ctx, a)).then((r) => c.db.CashDrawerSession.findOne({ where: { id: r.id } })),
        moveDrawerCash: (_, a, c) => runCommand(c, { name: "moveDrawerCash", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canPaySellers", "canManageCashDrawers"] }, (ctx) => moveDrawerCashTx(ctx, a, String(cleanKey(a.idempotencyKey)))).then((r) => c.db.CashDrawerSession.findOne({ where: { id: r.id } })),
        countDrawer: (_, a, c) => runCommand(c, { name: "countDrawer", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canPaySellers", "canManageCashDrawers"] }, (ctx) => countDrawerTx(ctx, a)).then((r) => c.db.CashDrawerSession.findOne({ where: { id: r.id } })),
        recountDrawer: (_, a, c) => runCommand(c, { name: "recountDrawer", input: a, permission: ["canPaySellers", "canManageCashDrawers"] }, (ctx) => recountDrawerTx(ctx, a)).then((r) => c.db.CashDrawerSession.findOne({ where: { id: r.id } })),
        approveDrawerClose: (_, a, c) => runCommand(c, { name: "approveDrawerClose", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canApproveVariances"] }, (ctx) => approveDrawerCloseTx(ctx, a)).then((r) => c.db.CashDrawerSession.findOne({ where: { id: r.id } })),
        payPayout: (_, a, c) => runCommand(c, { name: "payPayout", input: { ...a, idempotencyKey: void 0 }, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canPaySellers", "canManageFinance"], aggregateType: "Payout" }, (ctx) => payPayoutTx(ctx, a)).then((r) => c.db.Payout.findOne({ where: { id: r.id } })),
        returnPayout: (_, a, c) => runCommand(c, { name: "returnPayout", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => returnPayoutTx(ctx, a)).then((r) => c.db.Payout.findOne({ where: { id: r.id } })),
        cancelPayout: (_, a, c) => runCommand(c, { name: "cancelPayout", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canApproveVariances" }, (ctx) => cancelPayoutTx(ctx, a)).then((r) => c.db.Payout.findOne({ where: { id: r.id } })),
        recordInvoicePayment: (_, a, c) => runCommand(c, { name: "recordInvoicePayment", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canManageFinance", "canPaySellers"] }, (ctx) => recordInvoicePaymentTx(ctx, a, String(cleanKey(a.idempotencyKey)))).then((r) => c.db.Payment.findOne({ where: { id: r.id } })),
        voidInvoice: (_, a, c) => runCommand(c, { name: "voidInvoice", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => voidInvoiceTx(ctx, a)).then((r) => c.db.Invoice.findOne({ where: { id: r.id } })),
        invoiceAccountCharges: (_, a, c) => runCommand(c, { name: "invoiceAccountCharges", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => invoiceAccountChargesTx(ctx, a)).then((r) => c.db.Invoice.findOne({ where: { id: r.id } })),
        payInvoiceByCard: async (_, a, c) => {
          const invoice = await c.sudo().prisma.invoice.findUnique({ where: { id: a.invoiceId } });
          if (!invoice || !await canSeeInvoice(c, invoice)) throw new CommandError("Invoice not found.", "NOT_FOUND");
          const created = await runCommand(c, { name: "payInvoiceByCard", input: { invoiceId: a.invoiceId }, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => createCardSessionTx(ctx, { invoiceId: a.invoiceId }, String(cleanKey(a.idempotencyKey))));
          const returnPath = typeof a.returnPath === "string" && a.returnPath.startsWith("/") && !a.returnPath.startsWith("//") ? a.returnPath : `/account/invoices/${a.invoiceId}`;
          const checkout = await startProviderCheckout(c.sudo().prisma, created.session.id, { description: created.description, payerEmail: created.payerEmail, returnPath });
          return { paymentSessionId: checkout.sessionId, url: checkout.url };
        },
        reconcilePaymentSession: async (_, a, c) => {
          const session = await c.sudo().prisma.paymentSession.findUnique({ where: { id: a.paymentSessionId } });
          if (!session) throw new CommandError("Payment not found.", "NOT_FOUND");
          const staff = hasFlag(c.session, "canManageFinance");
          if (!staff && session.payerId !== c.session?.itemId) throw new CommandError("Payment not found.", "NOT_FOUND");
          const result = await reconcileCardSession(c, a.paymentSessionId);
          return staff ? c.db.PaymentSession.findOne({ where: { id: result.id } }) : { id: result.id, status: result.status, amountCents: result.amountCents };
        },
        refundPayment: async (_, a, c) => {
          const r = await runCommand(c, { name: "refundPayment", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => reserveRefundTx(ctx, a, String(cleanKey(a.idempotencyKey))));
          if (r.status === "pending") await runProviderRefund(c, r.id);
          return c.db.Refund.findOne({ where: { id: r.id } });
        },
        buildSettlement: (_, a, c) => runCommand(c, { name: "buildSettlement", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => buildSettlementTx(ctx, a)).then((r) => c.db.Settlement.findOne({ where: { id: r.id } })),
        approveSettlement: (_, a, c) => runCommand(c, { name: "approveSettlement", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => approveSettlementTx(ctx, a)).then((r) => c.db.Settlement.findOne({ where: { id: r.id } })),
        voidSettlement: (_, a, c) => runCommand(c, { name: "voidSettlement", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManageFinance" }, (ctx) => voidSettlementTx(ctx, a)).then((r) => c.db.Settlement.findOne({ where: { id: r.id } }))
      },
      Query: {
        payoutQueue: async (_, { yardId, includeReturned }, c) => {
          if (!hasFlag(c.session, "canPaySellers") && !hasFlag(c.session, "canManageFinance")) throw new CommandError("Staff only.", "FORBIDDEN");
          await refreshDuePayouts(c.sudo().prisma, /* @__PURE__ */ new Date());
          return c.db.Payout.findMany({ where: { status: { in: includeReturned ? ["ready", "held", "returned"] : ["ready", "held"] }, ...yardId ? { ticket: { yard: { id: { equals: yardId } } } } : {} }, orderBy: [{ createdAt: "asc" }] });
        }
      }
    };
  }
});

// keystone.ts
var keystone_exports = {};
__export(keystone_exports, {
  default: () => keystone_default2
});
module.exports = __toCommonJS(keystone_exports);

// features/keystone/index.ts
var import_auth = require("@keystone-6/auth");
var import_core15 = require("@keystone-6/core");
var import_config = require("dotenv/config");

// features/keystone/models/people.ts
var import_core = require("@keystone-6/core");
var import_fields2 = require("@keystone-6/core/fields");
init_access();
init_trackingFields();
var canManageStaff = ({ session }) => permissions.canManageStaff({ session }) || permissions.canManagePeople({ session });
var User = (0, import_core.list)({
  access: {
    operation: {
      query: isSignedIn,
      create: canManageStaff,
      update: isSignedIn,
      delete: canManageStaff
    },
    filter: {
      query: rules.canReadPeople,
      update: rules.canUpdatePeople
    }
  },
  ui: {
    hideCreate: (args) => !canManageStaff(args),
    hideDelete: (args) => !canManageStaff(args),
    listView: { initialColumns: ["name", "email", "role", "yards"] }
  },
  fields: {
    name: (0, import_fields2.text)({ validation: { isRequired: true } }),
    email: (0, import_fields2.text)({ isFilterable: false, isOrderable: false, isIndexed: "unique", validation: { isRequired: true } }),
    password: (0, import_fields2.password)({
      access: {
        read: denyAll,
        update: ({ session, item }) => canManageStaff({ session }) || session?.itemId === item.id
      },
      validation: { isRequired: true }
    }),
    phone: (0, import_fields2.text)(),
    role: (0, import_fields2.relationship)({
      ref: "Role.assignedTo",
      access: { create: canManageStaff, update: canManageStaff },
      ui: { itemView: { fieldMode: (args) => canManageStaff(args) ? "edit" : "read" } }
    }),
    yards: (0, import_fields2.relationship)({
      ref: "Yard.staff",
      many: true,
      access: { create: canManageStaff, update: canManageStaff },
      ui: { itemView: { fieldMode: (args) => canManageStaff(args) ? "edit" : "read" } }
    }),
    sellerProfile: (0, import_fields2.relationship)({
      ref: "Seller.user",
      access: { create: denyAll, update: denyAll },
      ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "read" } }
    }),
    accountContacts: (0, import_fields2.relationship)({
      ref: "AccountContact.user",
      many: true,
      access: { create: denyAll, update: denyAll },
      ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "read" } }
    }),
    ...trackingFields
  }
});
var Role = (0, import_core.list)({
  access: {
    operation: {
      query: isSignedIn,
      create: permissions.canManageRoles,
      update: permissions.canManageRoles,
      delete: permissions.canManageRoles
    }
  },
  ui: {
    hideCreate: (args) => !permissions.canManageRoles(args),
    hideDelete: (args) => !permissions.canManageRoles(args),
    listView: { initialColumns: ["name", "assignedTo"] },
    itemView: { defaultFieldMode: (args) => permissions.canManageRoles(args) ? "edit" : "read" }
  },
  fields: {
    name: (0, import_fields2.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    ...Object.fromEntries(ROLE_FLAGS.map((flag2) => [flag2, (0, import_fields2.checkbox)({ defaultValue: false })])),
    assignedTo: (0, import_fields2.relationship)({ ref: "User.role", many: true, ui: { itemView: { fieldMode: "read" } } }),
    ...trackingFields
  }
});

// features/keystone/models/business.ts
var import_core2 = require("@keystone-6/core");
init_access();
init_trackingFields();
init_shared();
var BusinessSettings = (0, import_core2.list)({
  isSingleton: true,
  graphql: { plural: "BusinessSettingsItems" },
  access: {
    operation: {
      query: permissions.canAccessDashboard,
      create: permissions.canManageSettings,
      update: permissions.canManageSettings,
      delete: denyAll
    }
  },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true }, defaultValue: "Recycling" }),
    legalName: (0, import_fields3.text)(),
    logo: (0, import_fields3.image)({ storage: "my_images" }),
    weightUnit: choice(["lb", "kg"], "lb"),
    currencyCode: (0, import_fields3.text)({ defaultValue: "USD", validation: { isRequired: true } }),
    timezone: (0, import_fields3.text)({ defaultValue: "America/New_York", validation: { isRequired: true } }),
    isNonprofit: (0, import_fields3.checkbox)({ defaultValue: false }),
    ein: (0, import_fields3.text)(),
    supportEmail: (0, import_fields3.text)(),
    supportPhone: (0, import_fields3.text)(),
    about: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    marketVisibility: choice(["buyers_only", "public_without_prices", "public"], "public_without_prices"),
    storefrontTheme: (0, import_fields3.json)(),
    onboardingStatus: choice(["not_started", "in_progress", "completed"], "not_started"),
    ...trackingFields
  }
});
var publicYardFilter = ({ session }) => isStaff(session) ? true : { status: { equals: "active" } };
var Yard = (0, import_core2.list)({
  access: {
    operation: { query: allowAll, create: permissions.canManageSettings, update: permissions.canManageSettings, delete: permissions.canManageSettings },
    filter: { query: publicYardFilter }
  },
  ui: { labelField: "name", listView: { initialColumns: ["name", "slug", "status", "city"] } },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    code: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique", defaultValue: "MAIN", ui: { description: "Short code printed on ticket numbers, for example MAIN." } }),
    slug: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    status: choice(["active", "closed"], "active"),
    ...addressFields(),
    latitude: (0, import_fields3.decimal)({ precision: 9, scale: 6 }),
    longitude: (0, import_fields3.decimal)({ precision: 9, scale: 6 }),
    phone: (0, import_fields3.text)(),
    email: (0, import_fields3.text)(),
    timezone: (0, import_fields3.text)({ defaultValue: "America/New_York" }),
    hours: (0, import_fields3.json)({ ui: { description: 'Per weekday open and close, e.g. {"mon":{"open":"07:00","close":"16:30"}}' } }),
    closures: (0, import_fields3.relationship)({ ref: "YardClosure.yard", many: true }),
    acceptsPublic: (0, import_fields3.checkbox)({ defaultValue: true }),
    scaleTypes: (0, import_fields3.json)(),
    publicNotes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    payoutMethods: (0, import_fields3.json)({ defaultValue: ["cash", "check", "transfer"] }),
    rulesProfile: (0, import_fields3.relationship)({ ref: "RulesProfile", ...staffRead }),
    boardPriceList: (0, import_fields3.relationship)({ ref: "PriceList" }),
    feeTaxRatePercent: (0, import_fields3.decimal)({ precision: 6, scale: 3, defaultValue: "0", validation: { isRequired: true } }),
    scales: (0, import_fields3.relationship)({ ref: "Scale.yard", many: true, ...staffRead }),
    drawers: (0, import_fields3.relationship)({ ref: "CashDrawer.yard", many: true, ...staffRead }),
    staff: (0, import_fields3.relationship)({ ref: "User.yards", many: true, ...staffRead }),
    ...trackingFields
  }
});
var YardClosure = (0, import_core2.list)({
  access: {
    operation: { query: allowAll, create: permissions.canManageSettings, update: permissions.canManageSettings, delete: permissions.canManageSettings }
  },
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard.closures" }),
    date: (0, import_fields3.timestamp)({ validation: { isRequired: true } }),
    reason: (0, import_fields3.text)(),
    isPartial: (0, import_fields3.checkbox)({ defaultValue: false }),
    openTime: (0, import_fields3.text)(),
    closeTime: (0, import_fields3.text)(),
    ...trackingFields
  }
});
var Scale = (0, import_core2.list)({
  access: staffList({ create: permissions.canManageSettings, update: permissions.canManageSettings, delete: permissions.canManageSettings, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard.scales" }),
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    kind: choice(["truck", "floor", "bench"], "truck"),
    apiKeyHash: (0, import_fields3.text)({ ...serverOnlyField, isIndexed: "unique", db: { isNullable: true } }),
    lastReadingWeight: (0, import_fields3.decimal)({ precision: 14, scale: 2, ...commandOnlyFieldText }),
    lastReadingAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    lastReadingStable: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var Sequence = (0, import_core2.list)({
  access: staffList({ read: permissions.canManageSettings, create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    scopeKey: (0, import_fields3.text)({ validation: { isRequired: true }, ...commandOnlyFieldText, ui: { description: 'Yard id, or "business" for business-wide numbers.' } }),
    kind: choice(
      ["inbound_ticket", "outbound_ticket", "invoice", "settlement", "unit_tag", "sales_order", "job", "shipment", "service_request", "receipt", "account"],
      "inbound_ticket",
      commandOnlyFieldText
    ),
    next: (0, import_fields3.integer)({ defaultValue: 1, validation: { isRequired: true }, ...commandOnlyFieldText }),
    ...trackingFields
  }
});

// features/keystone/models/index.ts
init_catalog();

// features/keystone/models/parties.ts
var import_core4 = require("@keystone-6/core");
init_access();
init_trackingFields();
init_shared();
var sellerStaff = anyOf("canManageSellers", "canManageTickets");
var accountStaff = permissions.canManageAccounts;
var Seller = (0, import_core4.list)({
  access: staffList({ create: sellerStaff, update: sellerStaff, delete: denyAll }),
  ui: { labelField: "lastName", listView: { initialColumns: ["firstName", "lastName", "phone", "status", "idVerification"] } },
  fields: {
    user: (0, import_fields3.relationship)({ ref: "User.sellerProfile", isFilterable: true }),
    firstName: (0, import_fields3.text)({ validation: { isRequired: true } }),
    lastName: (0, import_fields3.text)({ validation: { isRequired: true } }),
    searchName: (0, import_fields3.text)({ ...commandOnlyFieldText, isIndexed: true, ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "hidden" }, listView: { fieldMode: "hidden" } } }),
    dateOfBirth: (0, import_fields3.timestamp)(),
    phone: (0, import_fields3.text)({ isIndexed: true }),
    email: (0, import_fields3.text)(),
    ...addressFields(),
    status: status(["active", "flagged", "do_not_buy"], "active"),
    statusReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    idVerification: status(["unverified", "verified", "expired"], "unverified"),
    preferredPayout: choice(["cash", "check", "transfer"], "cash"),
    priceList: (0, import_fields3.relationship)({ ref: "PriceList" }),
    defaultNonprofit: (0, import_fields3.relationship)({ ref: "Account" }),
    notes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    identityDocuments: (0, import_fields3.relationship)({ ref: "IdentityDocument.seller", many: true }),
    vehicles: (0, import_fields3.relationship)({ ref: "Vehicle.seller", many: true }),
    tickets: (0, import_fields3.relationship)({ ref: "ScaleTicket.seller", many: true, ui: { itemView: { fieldMode: "read" } } }),
    ...trackingFields
  },
  hooks: {
    resolveInput: ({ resolvedData, item }) => {
      const first = resolvedData.firstName ?? item?.firstName;
      const last = resolvedData.lastName ?? item?.lastName;
      if (resolvedData.firstName !== void 0 || resolvedData.lastName !== void 0) {
        resolvedData.searchName = `${first || ""} ${last || ""}`.trim().toLowerCase();
      }
      return resolvedData;
    }
  }
});
var IdentityDocument = (0, import_core4.list)({
  access: staffList({ read: sellerStaff, create: sellerStaff, update: sellerStaff, delete: denyAll }),
  fields: {
    seller: (0, import_fields3.relationship)({ ref: "Seller.identityDocuments" }),
    kind: choice(["drivers_license", "state_id", "passport", "military_id", "other"], "drivers_license"),
    number: (0, import_fields3.text)({ validation: { isRequired: true } }),
    numberNormalized: (0, import_fields3.text)({ ...serverOnlyField, isIndexed: true }),
    issuer: (0, import_fields3.text)(),
    expiresOn: (0, import_fields3.timestamp)(),
    frontImage: (0, import_fields3.image)({ storage: "private_images" }),
    backImage: (0, import_fields3.image)({ storage: "private_images" }),
    thumbprintImage: (0, import_fields3.image)({ storage: "private_images" }),
    verifiedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    verifiedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    isCurrent: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  },
  hooks: {
    resolveInput: ({ resolvedData }) => {
      if (typeof resolvedData.number === "string") resolvedData.numberNormalized = resolvedData.number.replace(/[^a-z0-9]/gi, "").toUpperCase();
      return resolvedData;
    }
  }
});
var Vehicle = (0, import_core4.list)({
  access: staffList({ create: sellerStaff, update: sellerStaff, delete: sellerStaff }),
  ui: { labelField: "plate" },
  fields: {
    seller: (0, import_fields3.relationship)({ ref: "Seller.vehicles" }),
    account: (0, import_fields3.relationship)({ ref: "Account.vehicles" }),
    plate: (0, import_fields3.text)({ isIndexed: true }),
    plateRegion: (0, import_fields3.text)(),
    make: (0, import_fields3.text)(),
    model: (0, import_fields3.text)(),
    color: (0, import_fields3.text)(),
    kind: choice(["car", "pickup", "box_truck", "trailer", "roll_off", "semi", "other"], "pickup"),
    storedTare: weight(),
    storedTareExpiresOn: (0, import_fields3.timestamp)(),
    isRemoved: (0, import_fields3.checkbox)({ defaultValue: false }),
    ...trackingFields
  },
  hooks: {
    resolveInput: ({ resolvedData }) => {
      if (typeof resolvedData.plate === "string") resolvedData.plate = resolvedData.plate.replace(/\s+/g, "").toUpperCase();
      return resolvedData;
    }
  }
});
var Account = (0, import_core4.list)({
  access: staffList({ create: accountStaff, update: accountStaff, delete: denyAll }),
  ui: { listView: { initialColumns: ["name", "accountNumber", "status", "isSupplier", "isBuyer", "isNonprofit"] } },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    legalName: (0, import_fields3.text)(),
    slug: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    accountNumber: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
    status: status(["active", "suspended"], "active"),
    statusReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    isSupplier: (0, import_fields3.checkbox)({ defaultValue: false }),
    isBuyer: (0, import_fields3.checkbox)({ defaultValue: false }),
    isNonprofit: (0, import_fields3.checkbox)({ defaultValue: false }),
    taxId: (0, import_fields3.text)(),
    ein: (0, import_fields3.text)(),
    billingAddressLine1: (0, import_fields3.text)(),
    billingAddressLine2: (0, import_fields3.text)(),
    billingCity: (0, import_fields3.text)(),
    billingRegion: (0, import_fields3.text)(),
    billingPostalCode: (0, import_fields3.text)(),
    billingCountry: (0, import_fields3.text)({ defaultValue: "US" }),
    billingEmail: (0, import_fields3.text)(),
    phone: (0, import_fields3.text)(),
    paymentTerms: choice(["pay_at_scale", "on_account", "prepay", "net"], "pay_at_scale"),
    netDays: (0, import_fields3.integer)({ defaultValue: 0 }),
    settlementCycle: choice(["weekly", "semi_monthly", "monthly"], "monthly"),
    weightBasis: choice(["shipped", "received"], "shipped"),
    hasCredit: (0, import_fields3.checkbox)({ defaultValue: false }),
    priceList: (0, import_fields3.relationship)({ ref: "PriceList.accounts" }),
    nonprofitSummary: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    nonprofitWebsite: (0, import_fields3.text)(),
    nonprofitLogo: (0, import_fields3.image)({ storage: "my_images" }),
    isPublicNonprofit: (0, import_fields3.checkbox)({ defaultValue: false }),
    contacts: (0, import_fields3.relationship)({ ref: "AccountContact.account", many: true }),
    sites: (0, import_fields3.relationship)({ ref: "ServiceSite.account", many: true }),
    documents: (0, import_fields3.relationship)({ ref: "AccountDocument.account", many: true }),
    vehicles: (0, import_fields3.relationship)({ ref: "Vehicle.account", many: true }),
    notes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    ...trackingFields
  }
});
var AccountContact = (0, import_core4.list)({
  access: staffList({ create: accountStaff, update: accountStaff, delete: denyAll }),
  fields: {
    account: (0, import_fields3.relationship)({ ref: "Account.contacts" }),
    user: (0, import_fields3.relationship)({ ref: "User.accountContacts" }),
    role: choice(["admin", "member", "billing", "driver"], "member"),
    status: status(["active", "invited", "removed"], "active"),
    inviteEmail: (0, import_fields3.text)(),
    inviteTokenHash: (0, import_fields3.text)({ ...serverOnlyField, isIndexed: "unique", db: { isNullable: true } }),
    ...trackingFields
  }
});
var AccountApplication = (0, import_core4.list)({
  access: staffList({ read: accountStaff, create: denyAll, update: accountStaff, delete: denyAll }),
  ui: { labelField: "businessName" },
  fields: {
    applicant: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    kind: choice(["supplier", "buyer", "nonprofit"], "supplier", commandOnlyFieldText),
    businessName: (0, import_fields3.text)({ validation: { isRequired: true } }),
    legalName: (0, import_fields3.text)(),
    taxId: (0, import_fields3.text)(),
    ...addressFields(),
    phone: (0, import_fields3.text)(),
    email: (0, import_fields3.text)(),
    materials: (0, import_fields3.json)(),
    monthlyVolume: (0, import_fields3.text)(),
    containerNeeds: (0, import_fields3.text)(),
    message: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    w9: (0, import_fields3.file)({ storage: "private_files" }),
    status: status(["submitted", "approved", "declined", "withdrawn"], "submitted"),
    decisionReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    decidedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    decidedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var AccountDocument = (0, import_core4.list)({
  // The portal read `accountDocuments` (C12) uses the plain name; the staff list query is accountDocumentItems.
  graphql: { plural: "AccountDocumentItems" },
  access: staffList({ create: anyOf("canManageAccounts", "canManageFinance"), update: anyOf("canManageAccounts", "canManageFinance"), delete: accountStaff }),
  fields: {
    account: (0, import_fields3.relationship)({ ref: "Account.documents" }),
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket" }),
    kind: choice(["w9", "licence", "insurance", "contract", "certificate", "other"], "other"),
    file: (0, import_fields3.file)({ storage: "private_files" }),
    title: (0, import_fields3.text)({ validation: { isRequired: true } }),
    body: (0, import_fields3.text)({ ...commandOnlyFieldText, ui: { ...commandOnlyFieldText.ui, displayMode: "textarea" } }),
    visibleToAccount: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var ServiceSite = (0, import_core4.list)({
  access: staffList({ create: anyOf("canManageAccounts", "canManageDispatch"), update: anyOf("canManageAccounts", "canManageDispatch"), delete: denyAll }),
  fields: {
    account: (0, import_fields3.relationship)({ ref: "Account.sites" }),
    seller: (0, import_fields3.relationship)({ ref: "Seller" }),
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    ...addressFields(),
    contactName: (0, import_fields3.text)(),
    contactPhone: (0, import_fields3.text)(),
    accessNotes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    latitude: (0, import_fields3.decimal)({ precision: 9, scale: 6 }),
    longitude: (0, import_fields3.decimal)({ precision: 9, scale: 6 }),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});

// features/keystone/models/index.ts
init_tickets();

// features/keystone/models/money.ts
var import_core6 = require("@keystone-6/core");
init_access();
init_trackingFields();
init_catalog();
init_shared();
var cashStaff = anyOf("canPaySellers", "canManageCashDrawers");
var financeStaff = permissions.canManageFinance;
var Payout = (0, import_core6.list)({
  access: staffList({ read: anyOf("canPaySellers", "canManageFinance", "canManageTickets", "canViewReports"), create: denyAll, update: denyAll, delete: denyAll, yard: "ticket.yard" }),
  fields: {
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.payouts", ...commandOnlyFieldText }),
    lines: (0, import_fields3.relationship)({ ref: "TicketLine.payout", many: true, ...commandOnlyFieldText }),
    settlement: (0, import_fields3.relationship)({ ref: "Settlement", ...commandOnlyFieldText }),
    seller: (0, import_fields3.relationship)({ ref: "Seller", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    amountCents: commandCents(),
    status: status(["pending", "held", "ready", "paid", "cancelled", "returned"], "pending"),
    allowedMethods: commandJson({ defaultValue: ["cash", "check", "transfer"] }),
    method: choice(["cash", "check", "transfer"], void 0, commandOnlyFieldText),
    releaseAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    checkNumber: (0, import_fields3.text)({ ...commandOnlyFieldText, db: { isNullable: true } }),
    bankAccountLabel: (0, import_fields3.text)({ ...commandOnlyFieldText, db: { isNullable: true } }),
    transferReference: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    mailToAddress: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    paidBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    paidAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    drawerSession: (0, import_fields3.relationship)({ ref: "CashDrawerSession", ...commandOnlyFieldText }),
    replaces: (0, import_fields3.relationship)({ ref: "Payout", ...commandOnlyFieldText }),
    returnReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    cancelReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    idempotencyKeyHash: (0, import_fields3.text)({ ...serverOnlyField, isIndexed: "unique", db: { isNullable: true } }),
    ...trackingFields
  }
});
var CashDrawer = (0, import_core6.list)({
  access: staffList({ create: permissions.canManageSettings, update: permissions.canManageSettings, delete: denyAll, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard.drawers" }),
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    sessions: (0, import_fields3.relationship)({ ref: "CashDrawerSession.drawer", many: true, ui: { itemView: { fieldMode: "read" } } }),
    ...trackingFields
  }
});
var CashDrawerSession = (0, import_core6.list)({
  access: staffList({ read: anyOf("canPaySellers", "canManageCashDrawers", "canApproveVariances", "canManageFinance"), create: denyAll, update: denyAll, delete: denyAll, yard: "drawer.yard" }),
  fields: {
    drawer: (0, import_fields3.relationship)({ ref: "CashDrawer.sessions", ...commandOnlyFieldText }),
    cashier: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    status: status(["open", "counting", "closed"], "open"),
    openingFloatCents: commandCents(),
    expectedCents: commandCents(),
    countedCents: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    varianceCents: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    openedAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
    closedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    approvedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    approvalNote: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    events: (0, import_fields3.relationship)({ ref: "CashDrawerEvent.session", many: true, ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var CashDrawerEvent = (0, import_core6.list)({
  access: appendOnlyList({ read: cashStaff, yard: "session.drawer.yard" }),
  fields: {
    session: (0, import_fields3.relationship)({ ref: "CashDrawerSession.events", ...commandOnlyFieldText }),
    kind: choice(["open", "payout", "collect", "add", "drop"], "add", commandOnlyFieldText),
    amountCents: commandCents(),
    payout: (0, import_fields3.relationship)({ ref: "Payout", ...commandOnlyFieldText }),
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket", ...commandOnlyFieldText }),
    note: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    referenceKey: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true }, ...commandOnlyFieldText }),
    createdBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var AccountCharge = (0, import_core6.list)({
  // The plain `accountCharges` query is the customer portal's (§8.3 C9); the list keeps its own name.
  graphql: { plural: "AccountChargeItems" },
  access: staffList({ read: anyOf("canManageFinance", "canManageAccounts", "canManageDispatch"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    kind: choice(["delivery", "haul", "rental", "dry_run", "processing", "other"], "other", commandOnlyFieldText),
    description: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    amountCents: commandCents(),
    job: (0, import_fields3.relationship)({ ref: "DispatchJob", ...commandOnlyFieldText }),
    container: (0, import_fields3.relationship)({ ref: "Container", ...commandOnlyFieldText }),
    serviceDate: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    referenceKey: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
    settlement: (0, import_fields3.relationship)({ ref: "Settlement.charges", ...commandOnlyFieldText }),
    invoiceLine: (0, import_fields3.relationship)({ ref: "InvoiceLine", ...commandOnlyFieldText }),
    status: status(["open", "settled", "invoiced", "waived"], "open"),
    ...trackingFields
  }
});
var Settlement = (0, import_core6.list)({
  access: staffList({ read: anyOf("canManageFinance", "canManageAccounts"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    number: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    status: status(["draft", "approved", "paid", "void"], "draft"),
    periodStart: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    periodEnd: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    tickets: (0, import_fields3.relationship)({ ref: "ScaleTicket.settlement", many: true, ...commandOnlyFieldText }),
    charges: (0, import_fields3.relationship)({ ref: "AccountCharge.settlement", many: true, ...commandOnlyFieldText }),
    donations: (0, import_fields3.relationship)({ ref: "Donation.settlement", many: true, ...commandOnlyFieldText }),
    ticketTotalCents: commandCents(),
    chargeTotalCents: commandCents(),
    donationTotalCents: commandCents(),
    netCents: commandCents(),
    payout: (0, import_fields3.relationship)({ ref: "Payout", ...commandOnlyFieldText }),
    invoice: (0, import_fields3.relationship)({ ref: "Invoice", ...commandOnlyFieldText }),
    approvedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    approvedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    paidAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    voidReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Invoice = (0, import_core6.list)({
  access: staffList({ read: anyOf("canManageFinance", "canManageSales", "canManageAccounts", "canManageDispatch"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    number: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    seller: (0, import_fields3.relationship)({ ref: "Seller", ...commandOnlyFieldText }),
    kind: choice(["sale", "settlement_balance", "service", "fee_ticket"], "sale", commandOnlyFieldText),
    status: status(["open", "partially_paid", "paid", "void"], "open"),
    lines: (0, import_fields3.relationship)({ ref: "InvoiceLine.invoice", many: true, ...commandOnlyFieldText }),
    subtotalCents: commandCents(),
    taxCents: commandCents(),
    totalCents: commandCents(),
    paidCents: commandCents(),
    refundedCents: commandCents(),
    dueOn: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    shipment: (0, import_fields3.relationship)({ ref: "Shipment", ...commandOnlyFieldText }),
    settlement: (0, import_fields3.relationship)({ ref: "Settlement", ...commandOnlyFieldText }),
    serviceRequest: (0, import_fields3.relationship)({ ref: "ServiceRequest", ...commandOnlyFieldText }),
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket", ...commandOnlyFieldText }),
    payments: (0, import_fields3.relationship)({ ref: "Payment.invoice", many: true, ...commandOnlyFieldText }),
    voidReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var InvoiceLine = (0, import_core6.list)({
  access: staffList({ read: anyOf("canManageFinance", "canManageSales", "canManageAccounts"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    invoice: (0, import_fields3.relationship)({ ref: "Invoice.lines", ...commandOnlyFieldText }),
    description: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    weight: weight({ ...commandOnlyFieldText }),
    unit: choice([...UNITS], void 0, commandOnlyFieldText),
    unitPrice: unitPrice({ ...commandOnlyFieldText }),
    amountCents: commandCents(),
    kind: choice(["material", "freight", "fee", "adjustment", "credit"], "material", commandOnlyFieldText),
    claim: (0, import_fields3.relationship)({ ref: "Claim", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Claim = (0, import_core6.list)({
  access: staffList({ read: anyOf("canManageSales", "canManageFinance"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    shipment: (0, import_fields3.relationship)({ ref: "Shipment", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    openedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    kind: choice(["short_weight", "contamination", "wrong_grade", "damage", "other"], "other", commandOnlyFieldText),
    description: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    photos: (0, import_fields3.json)({ defaultValue: [], ...commandOnlyFieldText }),
    claimedCents: commandCents(),
    status: status(["open", "accepted", "rejected", "withdrawn"], "open"),
    creditCents: commandCents(),
    decisionReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    decidedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    decidedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var PaymentProvider = (0, import_core6.list)({
  access: staffList({ read: anyOf("canManageSettings", "canManageFinance"), create: permissions.canManageSettings, update: permissions.canManageSettings, delete: denyAll }),
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    code: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    isInstalled: (0, import_fields3.checkbox)({ defaultValue: true }),
    credentials: (0, import_fields3.json)({ ...serverOnlyField }),
    metadata: (0, import_fields3.json)(),
    ...trackingFields
  }
});
var PaymentSession = (0, import_core6.list)({
  access: staffList({ read: anyOf("canManageFinance", "canPaySellers"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    provider: (0, import_fields3.relationship)({ ref: "PaymentProvider", ...commandOnlyFieldText }),
    invoice: (0, import_fields3.relationship)({ ref: "Invoice", ...commandOnlyFieldText }),
    serviceRequest: (0, import_fields3.relationship)({ ref: "ServiceRequest.paymentSession", ...commandOnlyFieldText }),
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket", ...commandOnlyFieldText }),
    payer: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    amountCents: commandCents(),
    currencyCode: (0, import_fields3.text)({ defaultValue: "USD", ...commandOnlyFieldText }),
    status: status(["pending", "requires_action", "authorized", "captured", "failed", "cancelled", "refunded", "partially_refunded"], "pending"),
    providerPaymentId: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
    clientSecret: (0, import_fields3.text)({ ...serverOnlyField }),
    idempotencyKeyHash: (0, import_fields3.text)({ isIndexed: "unique", ...serverOnlyField, db: { isNullable: true } }),
    capturedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    capturedCents: commandCents(),
    refundedCents: commandCents(),
    expiresAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    metadata: (0, import_fields3.json)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Payment = (0, import_core6.list)({
  access: staffList({ read: permissions.canManageFinance, create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    invoice: (0, import_fields3.relationship)({ ref: "Invoice.payments", ...commandOnlyFieldText }),
    session: (0, import_fields3.relationship)({ ref: "PaymentSession", ...commandOnlyFieldText }),
    method: choice(["card", "wire", "ach", "check", "cash"], "card", commandOnlyFieldText),
    amountCents: commandCents(),
    reference: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    referenceKey: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
    receivedAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
    recordedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    status: status(["succeeded", "reversed"], "succeeded"),
    refundedCents: commandCents(),
    ...trackingFields
  }
});
var Refund = (0, import_core6.list)({
  access: staffList({ read: permissions.canManageFinance, create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    payment: (0, import_fields3.relationship)({ ref: "Payment", ...commandOnlyFieldText }),
    session: (0, import_fields3.relationship)({ ref: "PaymentSession", ...commandOnlyFieldText }),
    amountCents: commandCents(),
    reason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    status: status(["pending", "succeeded", "failed"], "pending"),
    providerRefundId: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
    failureMessage: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    claim: (0, import_fields3.relationship)({ ref: "Claim", ...commandOnlyFieldText }),
    serviceRequest: (0, import_fields3.relationship)({ ref: "ServiceRequest", ...commandOnlyFieldText }),
    createdBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    idempotencyKeyHash: (0, import_fields3.text)({ isIndexed: "unique", ...serverOnlyField, db: { isNullable: true } }),
    ...trackingFields
  }
});
var PaymentWebhookEvent = (0, import_core6.list)({
  access: appendOnlyList({ read: permissions.canManageFinance }),
  fields: {
    provider: (0, import_fields3.text)({ validation: { isRequired: true }, ...commandOnlyFieldText }),
    providerEventId: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true }, ...commandOnlyFieldText }),
    type: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    payloadHash: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    processedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    result: (0, import_fields3.json)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});

// features/keystone/models/inventory.ts
var import_core7 = require("@keystone-6/core");
var import_fields5 = require("@keystone-6/core/fields");
var import_decimal = require("decimal.js");
init_access();
init_trackingFields();
init_catalog();
init_shared();
var invRead = anyOf("canManageInventory", "canGradeTickets", "canManageSales", "canViewReports");
var costRead = { access: { read: anyOf("canManageInventory", "canManageSales", "canManageFinance", "canViewReports") } };
var InventoryBalance = (0, import_core7.list)({
  access: staffList({ read: invRead, create: denyAll, update: denyAll, delete: denyAll, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    onHandWeight: commandWeight(),
    reservedWeight: commandWeight(),
    heldWeight: commandWeight(),
    totalCostCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true }, ...commandOnlyFieldText, ...costRead }),
    availableWeight: (0, import_fields5.virtual)({
      field: import_core7.graphql.field({
        type: import_core7.graphql.String,
        resolve(item) {
          return new import_decimal.Decimal(String(item.onHandWeight ?? 0)).minus(String(item.reservedWeight ?? 0)).minus(String(item.heldWeight ?? 0)).toFixed(2);
        }
      })
    }),
    averageCostPerUnit: (0, import_fields5.virtual)({
      ...costRead,
      field: import_core7.graphql.field({
        type: import_core7.graphql.String,
        resolve(item) {
          const onHand = new import_decimal.Decimal(String(item.onHandWeight ?? 0));
          if (onHand.lte(0)) return "0";
          return new import_decimal.Decimal(item.totalCostCents ?? 0).div(onHand).toFixed(5);
        }
      })
    }),
    ...trackingFields
  }
});
var InventoryMovement = (0, import_core7.list)({
  access: appendOnlyList({ read: invRead, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    kind: choice(["receive", "ship", "regrade_out", "regrade_in", "process_in", "process_out", "transfer_out", "transfer_in", "adjust", "reverse", "hold", "release"], "receive", commandOnlyFieldText),
    weightDelta: commandWeight(),
    costDeltaCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true }, ...commandOnlyFieldText, ...costRead }),
    weightAfter: commandWeight(),
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket", ...commandOnlyFieldText }),
    ticketLine: (0, import_fields3.relationship)({ ref: "TicketLine", ...commandOnlyFieldText }),
    processingRun: (0, import_fields3.relationship)({ ref: "ProcessingRun", ...commandOnlyFieldText }),
    transfer: (0, import_fields3.relationship)({ ref: "YardTransfer", ...commandOnlyFieldText }),
    unit: (0, import_fields3.relationship)({ ref: "InventoryUnit", ...commandOnlyFieldText }),
    reason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    needsReview: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
    reviewedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    reviewedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    referenceKey: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true }, ...commandOnlyFieldText }),
    occurredAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
    createdBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var InventoryUnit = (0, import_core7.list)({
  access: staffList({ read: invRead, create: denyAll, update: permissions.canManageInventory, delete: denyAll, yard: "yard" }),
  ui: { labelField: "tagNumber" },
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    tagNumber: (0, import_fields3.text)({ validation: { isRequired: true }, ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    form: choice(["bale", "box", "gaylord", "drum", "pallet", "bundle"], "bale", commandOnlyFieldText),
    weight: commandWeight(),
    location: (0, import_fields3.text)(),
    status: status(["available", "held", "allocated", "shipped", "consumed"], "available"),
    costCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true }, ...commandOnlyFieldText, ...costRead }),
    shipment: (0, import_fields3.relationship)({ ref: "Shipment.units", ...commandOnlyFieldText }),
    listing: (0, import_fields3.relationship)({ ref: "Listing.units", ...commandOnlyFieldText }),
    transfer: (0, import_fields3.relationship)({ ref: "YardTransfer.units", ...commandOnlyFieldText }),
    photo: (0, import_fields3.image)({ storage: "my_images" }),
    createdFromRun: (0, import_fields3.relationship)({ ref: "ProcessingRun", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var ProcessingRun = (0, import_core7.list)({
  access: staffList({ read: invRead, create: denyAll, update: denyAll, delete: denyAll, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    kind: choice(["bale", "shear", "shred", "strip", "sort", "torch", "other"], "other", commandOnlyFieldText),
    status: status(["draft", "posted", "void"], "draft"),
    inputs: commandJson({ defaultValue: [] }),
    outputs: commandJson({ defaultValue: [] }),
    lossWeight: commandWeight(),
    processingCostCents: commandCents(),
    operator: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    postedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    notes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    ...trackingFields
  }
});
var YardTransfer = (0, import_core7.list)({
  access: staffList({ read: invRead, create: denyAll, update: denyAll, delete: denyAll, yard: ["fromYard", "toYard"] }),
  fields: {
    fromYard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    toYard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    status: status(["draft", "in_transit", "received", "cancelled"], "draft"),
    lines: commandJson({ defaultValue: [] }),
    units: (0, import_fields3.relationship)({ ref: "InventoryUnit.transfer", many: true, ...commandOnlyFieldText }),
    sentAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    receivedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    sentBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    receivedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Listing = (0, import_core7.list)({
  access: staffList({ read: permissions.canAccessDashboard, create: denyAll, update: permissions.canManageSales, delete: denyAll, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    title: (0, import_fields3.text)({ validation: { isRequired: true } }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    form: choice(["bale", "loose", "box", "gaylord", "drum", "pallet", "bundle"], "loose"),
    description: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    photos: (0, import_fields3.json)({ defaultValue: [] }),
    estimatedWeight: weight(),
    availableWeight: commandWeight(),
    units: (0, import_fields3.relationship)({ ref: "InventoryUnit.listing", many: true, ...commandOnlyFieldText }),
    askUnitPrice: unitPrice(),
    unit: choice([...UNITS], "lb"),
    allowOffers: (0, import_fields3.checkbox)({ defaultValue: true }),
    buyNow: (0, import_fields3.checkbox)({ defaultValue: false }),
    minimumWeight: weight(),
    terms: choice(["fob_yard", "delivered"], "fob_yard"),
    closesAt: (0, import_fields3.timestamp)(),
    status: status(["draft", "open", "paused", "sold_out", "closed"], "draft"),
    offers: (0, import_fields3.relationship)({ ref: "Offer.listing", many: true, ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Offer = (0, import_core7.list)({
  access: staffList({ read: permissions.canManageSales, create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    listing: (0, import_fields3.relationship)({ ref: "Listing.offers", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    contact: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    weight: commandWeight(),
    unitPrice: unitPrice({ ...commandOnlyFieldText }),
    unit: choice([...UNITS], "lb", commandOnlyFieldText),
    pickupFrom: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    pickupTo: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    message: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    status: status(["submitted", "countered", "accepted", "declined", "withdrawn", "expired"], "submitted"),
    counterUnitPrice: unitPrice({ ...commandOnlyFieldText }),
    counterWeight: weight({ ...commandOnlyFieldText }),
    counterMessage: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    decisionReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    expiresAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    decidedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    salesOrder: (0, import_fields3.relationship)({ ref: "SalesOrder.offer", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var SalesOrder = (0, import_core7.list)({
  access: staffList({ read: anyOf("canManageSales", "canManageFinance"), create: denyAll, update: permissions.canManageSales, delete: denyAll, yard: "yard" }),
  fields: {
    number: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    status: status(["draft", "confirmed", "in_fulfilment", "fulfilled", "closed", "cancelled"], "draft"),
    terms: choice(["fob_yard", "delivered"], "fob_yard", commandOnlyFieldText),
    paymentTerms: choice(["prepay", "net"], "net", commandOnlyFieldText),
    netDays: (0, import_fields3.integer)({ defaultValue: 30, ...commandOnlyFieldText }),
    weightBasis: choice(["shipped", "received"], "shipped", commandOnlyFieldText),
    shipFrom: (0, import_fields3.text)(),
    shipTo: (0, import_fields3.text)(),
    shipWindowStart: (0, import_fields3.timestamp)(),
    shipWindowEnd: (0, import_fields3.timestamp)(),
    lines: (0, import_fields3.relationship)({ ref: "SalesOrderLine.order", many: true, ...commandOnlyFieldText }),
    shipments: (0, import_fields3.relationship)({ ref: "Shipment.order", many: true, ...commandOnlyFieldText }),
    offer: (0, import_fields3.relationship)({ ref: "Offer.salesOrder", ...commandOnlyFieldText }),
    buyerReference: (0, import_fields3.text)(),
    cancelReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    notes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    ...trackingFields
  }
});
var SalesOrderLine = (0, import_core7.list)({
  access: staffList({ read: anyOf("canManageSales", "canManageFinance"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    order: (0, import_fields3.relationship)({ ref: "SalesOrder.lines", ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    materialName: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    weight: commandWeight(),
    tolerancePercent: weight({ defaultValue: "5", ...commandOnlyFieldText }),
    unit: choice([...UNITS], "lb", commandOnlyFieldText),
    unitPrice: unitPrice({ ...commandOnlyFieldText }),
    shippedWeight: commandWeight(),
    reservedWeight: commandWeight(),
    listing: (0, import_fields3.relationship)({ ref: "Listing", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Shipment = (0, import_core7.list)({
  access: staffList({ read: anyOf("canManageSales", "canManageTickets", "canManageFinance"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    order: (0, import_fields3.relationship)({ ref: "SalesOrder.shipments", ...commandOnlyFieldText }),
    number: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    status: status(["scheduled", "loading", "loaded", "released", "delivered", "reconciled", "cancelled"], "scheduled"),
    carrier: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    driverName: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    truckPlate: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    trailerNumber: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    sealNumber: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    bolNumber: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    scheduledFor: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.shipment", ...commandOnlyFieldText }),
    units: (0, import_fields3.relationship)({ ref: "InventoryUnit.shipment", many: true, ...commandOnlyFieldText }),
    lines: commandJson({ defaultValue: [] }),
    shippedWeight: commandWeight(),
    receivedWeight: weight({ ...commandOnlyFieldText }),
    receivedGradeNote: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    freightCents: commandCents(),
    invoice: (0, import_fields3.relationship)({ ref: "Invoice", ...commandOnlyFieldText }),
    job: (0, import_fields3.relationship)({ ref: "DispatchJob", ...commandOnlyFieldText }),
    releasedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    deliveredAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});

// features/keystone/models/dispatch.ts
var import_core8 = require("@keystone-6/core");
var import_fields6 = require("@keystone-6/core/fields");
init_access();
init_trackingFields();
init_shared();
var dispatchStaff = permissions.canManageDispatch;
var ContainerType = (0, import_core8.list)({
  access: {
    operation: { query: allowAll, create: dispatchStaff, update: dispatchStaff, delete: denyAll },
    filter: { query: ({ session }) => isStaff(session) ? true : { isPublic: { equals: true } } }
  },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    kind: choice(["roll_off", "lugger", "hopper", "gaylord", "drum", "trailer"], "roll_off"),
    capacityLabel: (0, import_fields3.text)(),
    dimensions: (0, import_fields3.text)(),
    description: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    image: (0, import_fields3.image)({ storage: "my_images" }),
    suitableFor: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    deliveryFeeCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    haulFeeCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    rentalFeePerDayCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    freeRentalDays: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    dryRunFeeCents: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    isPublic: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var Container = (0, import_core8.list)({
  access: staffList({ create: dispatchStaff, update: dispatchStaff, delete: denyAll, yard: "homeYard" }),
  ui: { labelField: "number" },
  fields: {
    number: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    type: (0, import_fields3.relationship)({ ref: "ContainerType" }),
    homeYard: (0, import_fields3.relationship)({ ref: "Yard" }),
    status: status(["in_yard", "assigned", "in_transit", "at_customer", "maintenance", "retired"], "in_yard"),
    tareWeight: weight(),
    site: (0, import_fields3.relationship)({ ref: "ServiceSite", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    placedOn: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    rentalChargedThrough: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    currentMaterial: (0, import_fields3.relationship)({ ref: "Material" }),
    notes: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    daysOnSite: (0, import_fields6.virtual)({
      field: import_core8.graphql.field({
        type: import_core8.graphql.Int,
        resolve(item) {
          if (item.status !== "at_customer" || !item.placedOn) return null;
          return Math.max(0, Math.floor((Date.now() - new Date(item.placedOn).getTime()) / 864e5));
        }
      })
    }),
    ...trackingFields
  }
});
var ServiceRequest = (0, import_core8.list)({
  access: staffList({ read: anyOf("canManageDispatch", "canManageAccounts", "canManageFinance"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    number: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    seller: (0, import_fields3.relationship)({ ref: "Seller", ...commandOnlyFieldText }),
    requestedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    site: (0, import_fields3.relationship)({ ref: "ServiceSite", ...commandOnlyFieldText }),
    kind: choice(["deliver", "swap", "pickup", "remove", "live_load", "public_pickup"], "deliver", commandOnlyFieldText),
    containerType: (0, import_fields3.relationship)({ ref: "ContainerType", ...commandOnlyFieldText }),
    container: (0, import_fields3.relationship)({ ref: "Container", ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    itemsDescription: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    photos: (0, import_fields3.json)({ defaultValue: [], ...commandOnlyFieldText }),
    preferredDate: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    preferredWindow: choice(["morning", "afternoon", "any"], "any", commandOnlyFieldText),
    accessNotes: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    status: status(["requested", "awaiting_payment", "approved", "scheduled", "completed", "declined", "cancelled"], "requested"),
    feeCents: commandCents(),
    quoteNote: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    quoteAcceptedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    chargeToAccount: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
    paymentSession: (0, import_fields3.relationship)({ ref: "PaymentSession.serviceRequest", ...commandOnlyFieldText }),
    invoice: (0, import_fields3.relationship)({ ref: "Invoice", ...commandOnlyFieldText }),
    decisionReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    job: (0, import_fields3.relationship)({ ref: "DispatchJob.request", ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var Truck = (0, import_core8.list)({
  access: staffList({ create: dispatchStaff, update: dispatchStaff, delete: denyAll, yard: "yard" }),
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    plate: (0, import_fields3.text)(),
    kind: choice(["roll_off", "lugger", "flatbed", "box", "tractor"], "roll_off"),
    yard: (0, import_fields3.relationship)({ ref: "Yard" }),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var DispatchJob = (0, import_core8.list)({
  access: {
    operation: { query: anyOf("canManageDispatch", "canDriveJobs", "canManageTickets"), create: denyAll, update: denyAll, delete: denyAll },
    filter: {
      query: ({ session }) => {
        if (!isStaff(session)) return false;
        const role = session.data.role || {};
        if (role.canManageDispatch || role.canManageTickets || role.canManageSettings) return true;
        return { driver: { id: { equals: session.itemId } } };
      }
    }
  },
  fields: {
    number: (0, import_fields3.integer)({ ...commandOnlyFieldText }),
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    request: (0, import_fields3.relationship)({ ref: "ServiceRequest.job", ...commandOnlyFieldText }),
    shipment: (0, import_fields3.relationship)({ ref: "Shipment", ...commandOnlyFieldText }),
    kind: choice(["deliver", "swap", "pickup", "remove", "live_load", "public_pickup", "deliver_to_buyer"], "deliver", commandOnlyFieldText),
    status: status(["planned", "assigned", "en_route", "on_site", "completed", "failed", "cancelled"], "planned"),
    scheduledDate: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    sequence: (0, import_fields3.integer)({ defaultValue: 0, ...commandOnlyFieldText }),
    driver: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    truck: (0, import_fields3.relationship)({ ref: "Truck", ...commandOnlyFieldText }),
    dropContainer: (0, import_fields3.relationship)({ ref: "Container", ...commandOnlyFieldText }),
    pickContainer: (0, import_fields3.relationship)({ ref: "Container", ...commandOnlyFieldText }),
    site: (0, import_fields3.relationship)({ ref: "ServiceSite", ...commandOnlyFieldText }),
    startedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    arrivedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    completedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    photos: (0, import_fields3.json)({ defaultValue: [], ...commandOnlyFieldText }),
    signedName: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    failureReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    driverNotes: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var DonationCampaign = (0, import_core8.list)({
  access: {
    operation: { query: allowAll, create: anyOf("canManageAccounts", "canManageFinance"), update: anyOf("canManageAccounts", "canManageFinance"), delete: denyAll },
    filter: { query: ({ session }) => isStaff(session) ? true : { isPublic: { equals: true }, status: { equals: "active" } } }
  },
  fields: {
    account: (0, import_fields3.relationship)({ ref: "Account" }),
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    description: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    image: (0, import_fields3.image)({ storage: "my_images" }),
    goalWeight: weight(),
    goalCents: (0, import_fields3.integer)(),
    startsOn: (0, import_fields3.timestamp)(),
    endsOn: (0, import_fields3.timestamp)(),
    isPublic: (0, import_fields3.checkbox)({ defaultValue: true }),
    status: choice(["draft", "active", "ended"], "draft"),
    raisedCents: (0, import_fields6.virtual)({
      field: import_core8.graphql.field({
        type: import_core8.graphql.Int,
        async resolve(item, _a, context) {
          const rows = await context.sudo().prisma.donation.aggregate({ where: { campaignId: item.id, status: { in: ["credited", "disbursed"] } }, _sum: { amountCents: true } });
          return rows._sum.amountCents || 0;
        }
      })
    }),
    raisedWeight: (0, import_fields6.virtual)({
      field: import_core8.graphql.field({
        type: import_core8.graphql.String,
        async resolve(item, _a, context) {
          const rows = await context.sudo().prisma.donation.aggregate({ where: { campaignId: item.id, status: { in: ["credited", "disbursed"] } }, _sum: { weight: true } });
          return String(rows._sum.weight || "0");
        }
      })
    }),
    donorCount: (0, import_fields6.virtual)({
      field: import_core8.graphql.field({
        type: import_core8.graphql.Int,
        async resolve(item, _a, context) {
          const rows = await context.sudo().prisma.donation.groupBy({ by: ["sellerId"], where: { campaignId: item.id, status: { in: ["credited", "disbursed"] } } });
          return rows.length;
        }
      })
    }),
    ...trackingFields
  }
});
var Donation = (0, import_core8.list)({
  access: staffList({ read: anyOf("canManageAccounts", "canManageFinance", "canManageTickets", "canViewReports"), create: denyAll, update: denyAll, delete: denyAll }),
  fields: {
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket", ...commandOnlyFieldText }),
    seller: (0, import_fields3.relationship)({ ref: "Seller", ...commandOnlyFieldText }),
    account: (0, import_fields3.relationship)({ ref: "Account", ...commandOnlyFieldText }),
    campaign: (0, import_fields3.relationship)({ ref: "DonationCampaign", ...commandOnlyFieldText }),
    amountCents: commandCents(),
    weight: weight({ ...commandOnlyFieldText }),
    itemsSummary: (0, import_fields3.json)({ defaultValue: [], ...commandOnlyFieldText }),
    kind: choice(["payout_donation", "goods_donation"], "payout_donation", commandOnlyFieldText),
    status: status(["pledged", "credited", "disbursed", "cancelled"], "pledged"),
    receiptNumber: (0, import_fields3.text)({ isIndexed: "unique", ...commandOnlyFieldText, db: { isNullable: true } }),
    receiptIssuedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    goodsOrServicesProvided: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
    showDonorName: (0, import_fields3.checkbox)({ defaultValue: false, ...commandOnlyFieldText }),
    settlement: (0, import_fields3.relationship)({ ref: "Settlement.donations", ...commandOnlyFieldText }),
    ...trackingFields
  }
});

// features/keystone/models/compliance.ts
var import_core9 = require("@keystone-6/core");
init_access();
init_trackingFields();
init_shared();
var complianceStaff = permissions.canManageCompliance;
var rulesEditors = anyOf("canManageCompliance", "canManageSettings");
var RulesProfile = (0, import_core9.list)({
  access: staffList({ create: rulesEditors, update: rulesEditors, delete: denyAll }),
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    region: (0, import_fields3.text)(),
    template: choice(["general", "ohio", "florida", "custom"], "general"),
    requireGovernmentId: (0, import_fields3.checkbox)({ defaultValue: true }),
    requireIdPhoto: (0, import_fields3.checkbox)({ defaultValue: true }),
    requireSellerPhoto: (0, import_fields3.checkbox)({ defaultValue: false }),
    requireMaterialPhoto: (0, import_fields3.checkbox)({ defaultValue: true }),
    requireVehiclePlate: (0, import_fields3.checkbox)({ defaultValue: true }),
    requireSignature: (0, import_fields3.checkbox)({ defaultValue: true }),
    requireThumbprint: (0, import_fields3.checkbox)({ defaultValue: false }),
    minimumSellerAge: (0, import_fields3.integer)({ defaultValue: 18, validation: { isRequired: true } }),
    cashLimitPerTicketCents: (0, import_fields3.integer)(),
    cashLimitPerDayCents: (0, import_fields3.integer)(),
    cashRounding: choice(["none", "nickel_up"], "none"),
    defaultPaymentHoldDays: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    defaultMaterialHoldDays: (0, import_fields3.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    allowEarlyRelease: (0, import_fields3.checkbox)({ defaultValue: false }),
    retentionDays: (0, import_fields3.integer)({ defaultValue: 730, validation: { isRequired: true } }),
    dailyReport: (0, import_fields3.checkbox)({ defaultValue: false }),
    reportDueTime: (0, import_fields3.text)(),
    reportOmitsPrice: (0, import_fields3.checkbox)({ defaultValue: false }),
    ownershipStatement: (0, import_fields3.text)({
      ui: { displayMode: "textarea" },
      defaultValue: "I am the lawful owner of the material sold on this ticket, or I am authorised by the owner to sell it."
    }),
    restrictions: (0, import_fields3.relationship)({ ref: "MaterialRestriction.profile", many: true }),
    ...trackingFields
  }
});
var MaterialRestriction = (0, import_core9.list)({
  access: staffList({ create: rulesEditors, update: rulesEditors, delete: rulesEditors }),
  fields: {
    profile: (0, import_fields3.relationship)({ ref: "RulesProfile.restrictions" }),
    material: (0, import_fields3.relationship)({ ref: "Material" }),
    category: (0, import_fields3.relationship)({ ref: "MaterialCategory" }),
    label: (0, import_fields3.text)({ validation: { isRequired: true } }),
    kind: choice(["prohibited", "proof_of_ownership", "commercial_only", "payment_rule"], "payment_rule"),
    requiredDocuments: (0, import_fields3.json)({ defaultValue: [] }),
    forbidCash: (0, import_fields3.checkbox)({ defaultValue: false }),
    allowedMethods: (0, import_fields3.json)(),
    paymentHoldDays: (0, import_fields3.integer)({ defaultValue: 0 }),
    materialHoldDays: (0, import_fields3.integer)({ defaultValue: 0 }),
    mailCheckOnly: (0, import_fields3.checkbox)({ defaultValue: false }),
    publicNote: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    ...trackingFields
  }
});
var HoldTag = (0, import_core9.list)({
  access: staffList({ read: anyOf("canManageCompliance", "canManageInventory", "canManageTickets", "canPaySellers"), create: denyAll, update: denyAll, delete: denyAll, yard: "yard" }),
  fields: {
    ticket: (0, import_fields3.relationship)({ ref: "ScaleTicket.holdTags", ...commandOnlyFieldText }),
    line: (0, import_fields3.relationship)({ ref: "TicketLine", ...commandOnlyFieldText }),
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    material: (0, import_fields3.relationship)({ ref: "Material", ...commandOnlyFieldText }),
    weight: commandWeight(),
    kind: choice(["material", "police"], "material", commandOnlyFieldText),
    status: status(["held", "released", "police_hold", "seized", "cancelled"], "held"),
    releaseAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    releasedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    releasedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    releaseReason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    caseNumber: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    agency: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var DoNotBuyEntry = (0, import_core9.list)({
  access: staffList({ read: anyOf("canManageCompliance", "canManageTickets", "canManageSellers"), create: complianceStaff, update: complianceStaff, delete: denyAll }),
  ui: { labelField: "lastName" },
  fields: {
    firstName: (0, import_fields3.text)(),
    lastName: (0, import_fields3.text)(),
    nameNormalized: (0, import_fields3.text)({ isIndexed: true, ...commandOnlyFieldText, ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "hidden" }, listView: { fieldMode: "hidden" } } }),
    dateOfBirth: (0, import_fields3.timestamp)(),
    idNumber: (0, import_fields3.text)(),
    idNumberNormalized: (0, import_fields3.text)({ isIndexed: true, ...commandOnlyFieldText, ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "hidden" }, listView: { fieldMode: "hidden" } } }),
    plate: (0, import_fields3.text)(),
    plateNormalized: (0, import_fields3.text)({ isIndexed: true, ...commandOnlyFieldText, ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "hidden" }, listView: { fieldMode: "hidden" } } }),
    source: choice(["yard", "court", "state_list", "law_enforcement"], "yard"),
    reason: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    expiresOn: (0, import_fields3.timestamp)(),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    seller: (0, import_fields3.relationship)({ ref: "Seller" }),
    addedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    ...trackingFields
  },
  hooks: {
    resolveInput: ({ resolvedData, item, context, operation }) => {
      const first = resolvedData.firstName ?? item?.firstName ?? "";
      const last = resolvedData.lastName ?? item?.lastName ?? "";
      resolvedData.nameNormalized = `${first} ${last}`.trim().toLowerCase().replace(/\s+/g, " ");
      const id = resolvedData.idNumber ?? item?.idNumber;
      resolvedData.idNumberNormalized = id ? String(id).replace(/[^a-z0-9]/gi, "").toUpperCase() : "";
      const plate = resolvedData.plate ?? item?.plate;
      resolvedData.plateNormalized = plate ? String(plate).replace(/[^a-z0-9]/gi, "").toUpperCase() : "";
      if (operation === "create" && context.session?.itemId) resolvedData.addedBy = { connect: { id: context.session.itemId } };
      return resolvedData;
    }
  }
});
var TheftAlert = (0, import_core9.list)({
  access: staffList({ create: complianceStaff, update: complianceStaff, delete: denyAll }),
  fields: {
    title: (0, import_fields3.text)({ validation: { isRequired: true } }),
    description: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    materials: (0, import_fields3.relationship)({ ref: "Material", many: true }),
    keywords: (0, import_fields3.text)(),
    reportedOn: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" } }),
    agency: (0, import_fields3.text)(),
    contact: (0, import_fields3.text)(),
    sourceUrl: (0, import_fields3.text)(),
    expiresOn: (0, import_fields3.timestamp)(),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var ComplianceReport = (0, import_core9.list)({
  access: staffList({ read: complianceStaff, create: denyAll, update: denyAll, delete: denyAll, yard: "yard" }),
  fields: {
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    reportDate: (0, import_fields3.text)({ validation: { isRequired: true }, ...commandOnlyFieldText, ui: { description: "YYYY-MM-DD in the yard time zone" } }),
    status: status(["generated", "submitted"], "generated"),
    ticketCount: (0, import_fields3.integer)({ defaultValue: 0, ...commandOnlyFieldText }),
    file: (0, import_fields3.file)({ storage: "private_files", ...commandOnlyFieldText }),
    csv: (0, import_fields3.text)({ ...commandOnlyFieldText, ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "hidden" }, listView: { fieldMode: "hidden" } } }),
    fileHash: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    generatedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    submittedBy: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    submittedAt: (0, import_fields3.timestamp)({ ...commandOnlyFieldText }),
    submissionNote: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var AuditEvent = (0, import_core9.list)({
  access: appendOnlyList({ read: anyOf("canManageCompliance", "canManageFinance", "canManageSettings"), yard: void 0 }),
  fields: {
    eventKey: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true }, ...commandOnlyFieldText }),
    eventType: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: true, ...commandOnlyFieldText }),
    aggregateType: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    aggregateId: (0, import_fields3.text)({ isIndexed: true, ...commandOnlyFieldText }),
    yard: (0, import_fields3.relationship)({ ref: "Yard", ...commandOnlyFieldText }),
    actor: (0, import_fields3.relationship)({ ref: "User", ...commandOnlyFieldText }),
    before: (0, import_fields3.json)({ ...commandOnlyFieldText }),
    after: (0, import_fields3.json)({ ...commandOnlyFieldText }),
    reason: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    occurredAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
    ...trackingFields
  }
});
var CommandReceipt = (0, import_core9.list)({
  access: appendOnlyList({ read: permissions.canManageSettings }),
  fields: {
    eventKey: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true }, ...commandOnlyFieldText }),
    eventType: (0, import_fields3.text)({ validation: { isRequired: true }, ...commandOnlyFieldText }),
    aggregateType: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    aggregateId: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    payloadHash: (0, import_fields3.text)({ validation: { isRequired: true }, ...commandOnlyFieldText }),
    result: (0, import_fields3.json)({ ...commandOnlyFieldText }),
    actorId: (0, import_fields3.text)({ ...commandOnlyFieldText }),
    occurredAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...commandOnlyFieldText }),
    ...trackingFields
  }
});

// features/keystone/models/OAuthApp.ts
var import_core10 = require("@keystone-6/core");
var import_fields7 = require("@keystone-6/core/fields");
init_access();
init_trackingFields();

// features/keystone/mcp-oauth/core.ts
var import_node_crypto = __toESM(require("node:crypto"));
var MCP_SCOPES = ["mcp:read", "mcp:write"];
var MCP_ACCESS_PREFIX = "mcp_at_";
var ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
var REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
var AUTHORIZATION_CODE_TTL_MS = 5 * 60 * 1e3;
var CONSENT_TICKET_TTL_MS = 10 * 60 * 1e3;
var DEVELOPMENT_SECRET = "this secret should only be used in testing";
function secret() {
  return process.env.SESSION_SECRET || DEVELOPMENT_SECRET;
}
function randomToken(prefix, bytes = 32) {
  return `${prefix}${import_node_crypto.default.randomBytes(bytes).toString("base64url")}`;
}
function digestToken(token, purpose = "mcp-oauth-token") {
  return import_node_crypto.default.createHmac("sha256", secret()).update(`${purpose}\0${token}`, "utf8").digest("hex");
}
function bearerToken(header) {
  const value = Array.isArray(header) ? header[0] : header;
  if (typeof value !== "string") return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(value);
  return match ? match[1] : null;
}
function isMcpAccessToken(token) {
  return typeof token === "string" && token.startsWith(MCP_ACCESS_PREFIX) && token.length > MCP_ACCESS_PREFIX.length;
}
function storedScopes(value) {
  return Array.isArray(value) ? MCP_SCOPES.filter((scope) => value.includes(scope)) : [];
}

// features/keystone/models/OAuthApp.ts
var OAuthApp = (0, import_core10.list)({
  access: {
    operation: {
      query: permissions.canManagePeople,
      create: permissions.canManagePeople,
      update: permissions.canManagePeople,
      delete: permissions.canManagePeople
    }
  },
  fields: {
    name: (0, import_fields7.text)({
      validation: {
        isRequired: true
      }
    }),
    clientId: (0, import_fields7.text)({
      isIndexed: "unique",
      hooks: {
        resolveInput: ({ operation, resolvedData }) => {
          if (operation === "create" && !resolvedData.clientId) {
            return randomToken("mcp_cl_", 18);
          }
          return resolvedData.clientId;
        }
      },
      ui: {
        createView: { fieldMode: "hidden" },
        itemView: { fieldMode: "read" },
        description: "Auto-generated unique identifier for your application."
      }
    }),
    clientSecret: (0, import_fields7.text)({
      access: {
        read: () => false
      },
      hooks: {
        resolveInput: ({ resolvedData }) => {
          if (resolvedData.clientSecret) {
            return digestToken(resolvedData.clientSecret, "oauth-client-secret");
          }
          return void 0;
        }
      },
      ui: {
        createView: { fieldMode: "hidden" },
        itemView: { fieldMode: "hidden" },
        description: "Stored only as a digest. Public MCP clients have no secret."
      }
    }),
    tokenEndpointAuthMethod: (0, import_fields7.select)({
      options: [
        { label: "Client secret (POST)", value: "client_secret_post" },
        { label: "Client secret (Basic)", value: "client_secret_basic" },
        { label: "None (public PKCE client)", value: "none" }
      ],
      defaultValue: "client_secret_post",
      ui: {
        description: "How the app authenticates at the token endpoint. MCP clients are public (none)."
      }
    }),
    redirectUris: (0, import_fields7.json)({
      defaultValue: [],
      ui: {
        description: "Array of allowed redirect URIs for OAuth callbacks"
      }
    }),
    scopes: (0, import_fields7.json)({
      defaultValue: [...MCP_SCOPES],
      ui: {
        description: "Array of allowed OAuth scopes. MCP scopes only narrow the signed-in user's own access."
      }
    }),
    webhookUrl: (0, import_fields7.text)({
      ui: {
        description: "URL to receive webhook notifications"
      }
    }),
    status: (0, import_fields7.select)({
      options: [
        { label: "Active", value: "active" },
        { label: "Suspended", value: "suspended" },
        { label: "Pending", value: "pending" }
      ],
      defaultValue: "active"
    }),
    installUrl: (0, import_fields7.text)({
      ui: {
        description: "URL where users can install this app"
      }
    }),
    uninstallUrl: (0, import_fields7.text)({
      ui: {
        description: "URL to handle app uninstallation"
      }
    }),
    description: (0, import_fields7.text)({
      ui: {
        displayMode: "textarea"
      }
    }),
    metadata: (0, import_fields7.json)({
      defaultValue: {},
      ui: {
        description: "Additional app-specific configuration and settings"
      }
    }),
    developerEmail: (0, import_fields7.text)(),
    privacyPolicyUrl: (0, import_fields7.text)(),
    termsOfServiceUrl: (0, import_fields7.text)(),
    supportUrl: (0, import_fields7.text)(),
    ...trackingFields
  },
  ui: {
    labelField: "name",
    listView: {
      initialColumns: ["name", "clientId", "status", "createdAt"]
    }
  }
});

// features/keystone/models/OAuthToken.ts
var import_core12 = require("@keystone-6/core");
var import_fields8 = require("@keystone-6/core/fields");
init_access();
init_trackingFields();
var digestTokenInput = {
  resolveInput: ({ resolvedData, fieldKey }) => resolvedData[fieldKey] ? digestToken(resolvedData[fieldKey]) : resolvedData[fieldKey]
};
var OAuthToken = (0, import_core12.list)({
  access: {
    operation: {
      query: permissions.canManagePeople,
      create: permissions.canManagePeople,
      update: permissions.canManagePeople,
      delete: permissions.canManagePeople
    }
  },
  fields: {
    tokenType: (0, import_fields8.select)({
      options: [
        { label: "Authorization Code", value: "authorization_code" },
        { label: "Access Token", value: "access_token" },
        { label: "Refresh Token", value: "refresh_token" }
      ],
      validation: {
        isRequired: true
      }
    }),
    token: (0, import_fields8.text)({
      access: { read: () => false },
      validation: {
        isRequired: true
      },
      isIndexed: "unique",
      hooks: digestTokenInput
    }),
    clientId: (0, import_fields8.text)({
      validation: {
        isRequired: true
      },
      isIndexed: true
    }),
    user: (0, import_fields8.relationship)({
      ref: "User",
      ui: {
        description: "The user who authorized this token"
      }
    }),
    scopes: (0, import_fields8.json)({
      defaultValue: [],
      ui: {
        description: "Array of granted scopes"
      }
    }),
    redirectUri: (0, import_fields8.text)({
      ui: {
        description: "The redirect URI used during authorization"
      }
    }),
    resource: (0, import_fields8.text)({
      ui: {
        description: "The MCP endpoint (RFC 8707 resource) this grant is for"
      }
    }),
    expiresAt: (0, import_fields8.timestamp)({
      ui: {
        description: "When this token expires"
      }
    }),
    isRevoked: (0, import_fields8.select)({
      options: [
        { label: "Active", value: "false" },
        { label: "Revoked", value: "true" }
      ],
      defaultValue: "false"
    }),
    authorizationCode: (0, import_fields8.text)({
      access: { read: () => false },
      hooks: digestTokenInput,
      ui: {
        description: "The authorization code that was exchanged for this token (for access tokens)"
      }
    }),
    refreshToken: (0, import_fields8.text)({
      access: { read: () => false },
      hooks: digestTokenInput,
      ui: {
        description: "Associated refresh token (for access tokens)"
      }
    }),
    accessToken: (0, import_fields8.text)({
      access: { read: () => false },
      hooks: digestTokenInput,
      ui: {
        description: "Associated access token (for refresh tokens)"
      }
    }),
    state: (0, import_fields8.text)({
      ui: {
        description: "OAuth state parameter for CSRF protection"
      }
    }),
    codeChallenge: (0, import_fields8.text)({
      ui: {
        description: "PKCE code challenge"
      }
    }),
    codeChallengeMethod: (0, import_fields8.select)({
      options: [
        { label: "Plain", value: "plain" },
        { label: "SHA256", value: "S256" }
      ],
      ui: {
        description: "PKCE code challenge method"
      }
    }),
    ...trackingFields
  },
  ui: {
    labelField: "clientId",
    listView: {
      initialColumns: ["tokenType", "clientId", "user", "scopes", "expiresAt", "isRevoked"]
    }
  }
});

// features/keystone/models/index.ts
var models = {
  // §6.1
  User,
  Role,
  // §6.2
  BusinessSettings,
  Yard,
  YardClosure,
  Scale,
  Sequence,
  // §6.3
  MaterialCategory,
  Material,
  PriceList,
  PriceEntry,
  // §6.4
  Seller,
  IdentityDocument,
  Vehicle,
  Account,
  AccountContact,
  AccountApplication,
  AccountDocument,
  ServiceSite,
  // §6.5
  Visit,
  ScaleTicket,
  TicketLine,
  WeighEvent,
  TicketAttachment,
  // §6.6
  Payout,
  CashDrawer,
  CashDrawerSession,
  CashDrawerEvent,
  AccountCharge,
  Settlement,
  // §6.7
  InventoryBalance,
  InventoryMovement,
  InventoryUnit,
  ProcessingRun,
  YardTransfer,
  // §6.8
  Listing,
  Offer,
  SalesOrder,
  SalesOrderLine,
  Shipment,
  Invoice,
  InvoiceLine,
  Claim,
  // §6.9
  PaymentProvider,
  PaymentSession,
  Payment,
  Refund,
  PaymentWebhookEvent,
  // §6.10
  ContainerType,
  Container,
  ServiceRequest,
  Truck,
  DispatchJob,
  // §6.11
  DonationCampaign,
  Donation,
  // §6.12
  RulesProfile,
  MaterialRestriction,
  HoldTag,
  DoNotBuyEntry,
  TheftAlert,
  ComplianceReport,
  AuditEvent,
  CommandReceipt,
  // MCP OAuth (starter)
  OAuthApp,
  OAuthToken
};
var DOMAIN_LIST_COUNT = Object.keys(models).length - 2;

// features/keystone/index.ts
var import_session = require("@keystone-6/core/session");

// features/keystone/mutations/index.ts
var import_schema = require("@graphql-tools/schema");
var import_utils = require("@graphql-tools/utils");

// features/keystone/mutations/redirectToInit.ts
async function redirectToInit(root, args, context) {
  const userCount = await context.sudo().query.User.count({});
  if (userCount === 0) {
    return true;
  }
  return false;
}
var redirectToInit_default = redirectToInit;

// features/keystone/commands/index.ts
init_tickets2();
init_money();

// features/keystone/commands/inventory.ts
var import_decimal8 = require("decimal.js");
init_access();
init_command();
init_inventory();
init_domain();
init_ticketMath();
async function balanceRow(tx, yardId, materialId) {
  return tx.inventoryBalance.findFirst({ where: { yardId, materialId } });
}
function available(b) {
  if (!b) return new import_decimal8.Decimal(0);
  return new import_decimal8.Decimal(String(b.onHandWeight)).minus(String(b.heldWeight)).minus(String(b.reservedWeight));
}
function positive(value, label) {
  const d = dec(value);
  if (!d.gt(0)) refuse(`${label} must be above zero.`);
  return d;
}
async function regradeTx(ctx, input, key) {
  requireYard(ctx.session, input.yardId);
  if (input.fromMaterialId === input.toMaterialId) refuse("Choose a different material.");
  const weight2 = positive(input.weight, "The weight");
  const reason = String(input.reason || "").trim() || "Regrade";
  const out = await postMovement(ctx.tx, { yardId: input.yardId, materialId: input.fromMaterialId, kind: "regrade_out", weightDelta: weight2.negated(), referenceKey: `regrade:${key}:out`, reason, actorId: ctx.actorId });
  await postMovement(ctx.tx, { yardId: input.yardId, materialId: input.toMaterialId, kind: "regrade_in", weightDelta: weight2, costDeltaCents: -out.costDeltaCents, referenceKey: `regrade:${key}:in`, reason, actorId: ctx.actorId });
  await ctx.audit({ eventType: "inventory.regraded", aggregateType: "InventoryMovement", aggregateId: out.id, yardId: input.yardId, after: { from: input.fromMaterialId, to: input.toMaterialId, weight: weight2.toFixed(2) }, reason });
  return { id: out.id };
}
async function adjustInventoryTx(ctx, input, key) {
  requireYard(ctx.session, input.yardId);
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give the reason for the adjustment.");
  const delta = dec(input.weightDelta);
  if (delta.isZero()) refuse("The change cannot be zero.");
  const result = await postMovement(ctx.tx, { yardId: input.yardId, materialId: input.materialId, kind: "adjust", weightDelta: delta, costDeltaCents: delta.isNegative() ? void 0 : 0, referenceKey: `adjust:${key}`, reason, actorId: ctx.actorId });
  await ctx.audit({ eventType: "inventory.adjusted", aggregateType: "InventoryMovement", aggregateId: result.id, yardId: input.yardId, after: { materialId: input.materialId, weightDelta: delta.toFixed(2) }, reason });
  return { id: result.id };
}
async function reviewMovementTx(ctx, input) {
  const movement = await ctx.tx.inventoryMovement.findUnique({ where: { id: input.movementId } });
  if (!movement || !movement.needsReview) refuse("Nothing to review.");
  requireYard(ctx.session, movement.yardId);
  const existing = await ctx.tx.auditEvent.findFirst({ where: { eventType: "inventory.reviewed", aggregateId: movement.id } });
  if (existing) return { id: movement.id };
  await ctx.audit({ eventType: "inventory.reviewed", aggregateType: "InventoryMovement", aggregateId: movement.id, yardId: movement.yardId, key: `inventory.reviewed:${movement.id}` });
  return { id: movement.id };
}
async function createUnitTx(ctx, input) {
  requireYard(ctx.session, input.yardId);
  const weight2 = positive(input.weight, "The unit weight");
  const balance = await balanceRow(ctx.tx, input.yardId, input.materialId);
  const tagged = await ctx.tx.inventoryUnit.aggregate({ where: { yardId: input.yardId, materialId: input.materialId, status: { in: ["available", "held", "allocated"] } }, _sum: { weight: true } });
  const untagged = available(balance).minus(String(tagged._sum.weight ?? 0));
  if (weight2.gt(untagged)) refuse(`Only ${untagged.toFixed(2)} of this material is untagged at the yard.`);
  const tagNumber = input.tagNumber?.trim() || `T${String(await ctx.sequence(`yard:${input.yardId}`, "unit_tag", input.yardId)).padStart(6, "0")}`;
  const cost = balance ? averageCostCents(new import_decimal8.Decimal(String(balance.onHandWeight)), balance.totalCostCents, weight2) : 0;
  const unit = await ctx.tx.inventoryUnit.create({ data: { yardId: input.yardId, materialId: input.materialId, tagNumber, form: input.form || "bale", weight: weight2.toFixed(2), location: input.location || "", status: "available", costCents: cost } });
  await ctx.audit({ eventType: "unit.created", aggregateType: "InventoryUnit", aggregateId: unit.id, yardId: input.yardId, after: { tagNumber, weight: weight2.toFixed(2) } });
  return unit;
}
async function postProcessingRunTx(ctx, input) {
  const { tx } = ctx;
  requireYard(ctx.session, input.yardId);
  if (!input.inputs?.length || !input.outputs?.length) refuse("A processing run needs inputs and outputs.");
  const inTotal = input.inputs.reduce((s, l) => s.plus(positive(l.weight, "Each input weight")), new import_decimal8.Decimal(0));
  const outTotal = input.outputs.reduce((s, l) => s.plus(positive(l.weight, "Each output weight")), new import_decimal8.Decimal(0));
  if (outTotal.gt(inTotal)) refuse("Outputs cannot weigh more than inputs.");
  const extraCost = Math.max(0, Math.trunc(Number(input.processingCostCents || 0)));
  const run = await tx.processingRun.create({ data: { yardId: input.yardId, kind: input.kind || "other", status: "posted", inputs: input.inputs, outputs: input.outputs, lossWeight: inTotal.minus(outTotal).toFixed(2), processingCostCents: extraCost, operatorId: ctx.actorId, postedAt: ctx.now, notes: input.notes || "" } });
  let pool = extraCost;
  for (const [i, line] of input.inputs.entries()) {
    for (const unitId of line.unitIds || []) {
      const won = await tx.inventoryUnit.updateMany({ where: { id: unitId, status: "available", yardId: input.yardId }, data: { status: "consumed" } });
      if (won.count !== 1) refuse("A unit in this run is no longer available.");
    }
    const m = await postMovement(tx, { yardId: input.yardId, materialId: line.materialId, kind: "process_in", weightDelta: dec(line.weight).negated(), processingRunId: run.id, referenceKey: `run:${run.id}:in:${i}`, actorId: ctx.actorId });
    pool += -m.costDeltaCents;
  }
  let spent = 0;
  for (const [i, line] of input.outputs.entries()) {
    const share = i === input.outputs.length - 1 ? pool - spent : new import_decimal8.Decimal(pool).times(dec(line.weight)).div(outTotal).toDecimalPlaces(0, import_decimal8.Decimal.ROUND_HALF_UP).toNumber();
    spent += share;
    await postMovement(tx, { yardId: input.yardId, materialId: line.materialId, kind: "process_out", weightDelta: dec(line.weight), costDeltaCents: share, processingRunId: run.id, referenceKey: `run:${run.id}:out:${i}`, actorId: ctx.actorId });
    if (line.makeUnit) {
      const tagNumber = `T${String(await ctx.sequence(`yard:${input.yardId}`, "unit_tag", input.yardId)).padStart(6, "0")}`;
      await tx.inventoryUnit.create({ data: { yardId: input.yardId, materialId: line.materialId, tagNumber, form: line.form || "bale", weight: dec(line.weight).toFixed(2), status: "available", costCents: share, createdFromRunId: run.id } });
    }
  }
  await ctx.audit({ eventType: "processing.posted", aggregateType: "ProcessingRun", aggregateId: run.id, yardId: input.yardId, after: { inWeight: inTotal.toFixed(2), outWeight: outTotal.toFixed(2), costCents: pool } });
  return run;
}
async function sendTransferTx(ctx, input) {
  const { tx } = ctx;
  requireYard(ctx.session, input.fromYardId);
  if (input.fromYardId === input.toYardId) refuse("Choose another yard.");
  if (!input.lines?.length && !input.unitIds?.length) refuse("Add what is being sent.");
  const transfer = await tx.yardTransfer.create({ data: { fromYardId: input.fromYardId, toYardId: input.toYardId, status: "in_transit", lines: [], sentAt: ctx.now, sentById: ctx.actorId } });
  const lines = [];
  const byMaterial = /* @__PURE__ */ new Map();
  for (const l of input.lines || []) byMaterial.set(l.materialId, (byMaterial.get(l.materialId) || new import_decimal8.Decimal(0)).plus(positive(l.weight, "Each weight")));
  for (const unitId of input.unitIds || []) {
    const unit = await tx.inventoryUnit.findUnique({ where: { id: unitId } });
    const won = await tx.inventoryUnit.updateMany({ where: { id: unitId, status: "available", yardId: input.fromYardId }, data: { status: "allocated", transferId: transfer.id } });
    if (!unit || won.count !== 1) refuse("A unit is no longer available to send.");
    byMaterial.set(unit.materialId, (byMaterial.get(unit.materialId) || new import_decimal8.Decimal(0)).plus(String(unit.weight)));
  }
  for (const [materialId, weight2] of byMaterial) {
    const m = await postMovement(tx, { yardId: input.fromYardId, materialId, kind: "transfer_out", weightDelta: weight2.negated(), transferId: transfer.id, referenceKey: `transfer:${transfer.id}:${materialId}:out`, actorId: ctx.actorId });
    lines.push({ materialId, weight: weight2.toFixed(2), costCents: -m.costDeltaCents });
  }
  await tx.yardTransfer.update({ where: { id: transfer.id }, data: { lines } });
  await ctx.audit({ eventType: "transfer.sent", aggregateType: "YardTransfer", aggregateId: transfer.id, yardId: input.fromYardId, after: { lines } });
  return transfer;
}
async function receiveTransferTx(ctx, input) {
  const { tx } = ctx;
  const transfer = await lockRow(tx, "YardTransfer", input.transferId);
  if (!transfer) refuse("Transfer not found.");
  requireYard(ctx.session, transfer.toYard);
  if (transfer.status !== "in_transit") refuse("This transfer is not in transit.");
  const sent = Array.isArray(transfer.lines) ? transfer.lines : [];
  const lines = [];
  for (const line of sent) {
    const got = input.received?.find((r) => r.materialId === line.materialId);
    const weight2 = got ? dec(got.weight) : new import_decimal8.Decimal(line.weight);
    if (weight2.isNegative()) refuse("A received weight cannot be negative.");
    if (weight2.gt(0)) await postMovement(tx, { yardId: transfer.toYard, materialId: line.materialId, kind: "transfer_in", weightDelta: weight2, costDeltaCents: line.costCents, transferId: transfer.id, referenceKey: `transfer:${transfer.id}:${line.materialId}:in`, actorId: ctx.actorId, reason: weight2.equals(line.weight) ? "" : `Sent ${line.weight}, received ${weight2.toFixed(2)}` });
    lines.push({ ...line, receivedWeight: weight2.toFixed(2), differenceWeight: weight2.minus(line.weight).toFixed(2) });
  }
  await tx.inventoryUnit.updateMany({ where: { transferId: transfer.id, status: "allocated" }, data: { status: "available", yardId: transfer.toYard } });
  await compareAndSet(tx, "yardTransfer", transfer.id, "in_transit", { status: "received", receivedAt: ctx.now, receivedById: ctx.actorId, lines });
  await ctx.audit({ eventType: "transfer.received", aggregateType: "YardTransfer", aggregateId: transfer.id, yardId: transfer.toYard, after: { lines } });
  return tx.yardTransfer.findUnique({ where: { id: transfer.id } });
}
async function lockTag(ctx, id) {
  const tag = await lockRow(ctx.tx, "HoldTag", id);
  if (!tag) refuse("Hold tag not found.");
  requireYard(ctx.session, tag.yard);
  return tag;
}
async function releaseHoldTagTx(ctx, input) {
  const tag = await lockTag(ctx, input.holdTagId);
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  if (tag.status === "held") {
    const ticket = await ctx.tx.scaleTicket.findUnique({ where: { id: tag.ticket }, include: { yard: { include: { rulesProfile: true } } } });
    if (!ticket?.yard?.rulesProfile?.allowEarlyRelease && new Date(tag.releaseAt) > ctx.now) refuse("The rules for this yard do not allow an early release.");
  } else if (tag.status === "police_hold") {
    if (!input.caseNumber && !tag.caseNumber) refuse("Enter the case number from the agency.");
  } else refuse(`This hold is ${tag.status}.`);
  await compareAndSet(ctx.tx, "holdTag", tag.id, ["held", "police_hold"], { status: "released", releasedAt: ctx.now, releasedById: ctx.actorId, releaseReason: reason, ...input.caseNumber ? { caseNumber: input.caseNumber } : {} });
  await postMovement(ctx.tx, { yardId: tag.yard, materialId: tag.material, kind: "release", weightDelta: new import_decimal8.Decimal(String(tag.weight)).negated(), bucket: "held", referenceKey: `hold:${tag.id}:release`, ticketId: tag.ticket, actorId: ctx.actorId, reason });
  await refreshDuePayouts(ctx.tx, ctx.now, { ticketId: tag.ticket });
  await ctx.audit({ eventType: "hold.released", aggregateType: "HoldTag", aggregateId: tag.id, yardId: tag.yard, before: { status: tag.status }, reason });
  return ctx.tx.holdTag.findUnique({ where: { id: tag.id } });
}
async function policeHoldTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3 || !String(input.agency || "").trim()) refuse("Enter the agency and the reason.");
  let tags = [];
  if (input.holdTagId) tags = [await lockTag(ctx, input.holdTagId)];
  else if (input.ticketId) {
    const ticket = await ctx.tx.scaleTicket.findUnique({ where: { id: input.ticketId }, include: { lines: true } });
    if (!ticket || !["completed", "settled"].includes(ticket.status)) refuse("Only a completed ticket can be put on police hold.");
    requireYard(ctx.session, ticket.yardId);
    for (const line of ticket.lines) {
      let tag = await ctx.tx.holdTag.findFirst({ where: { lineId: line.id, status: { in: ["held", "police_hold"] } } });
      if (!tag) {
        tag = await ctx.tx.holdTag.create({ data: { ticketId: ticket.id, lineId: line.id, yardId: ticket.yardId, materialId: line.materialId, weight: String(line.payWeight), kind: "police", status: "held" } });
        await postMovement(ctx.tx, { yardId: ticket.yardId, materialId: line.materialId, kind: "hold", weightDelta: new import_decimal8.Decimal(String(line.payWeight)), bucket: "held", referenceKey: `hold:${tag.id}:place`, ticketId: ticket.id, ticketLineId: line.id, actorId: ctx.actorId, reason });
      }
      tags.push({ ...tag, yard: tag.yardId, ticket: tag.ticketId, material: tag.materialId });
    }
  } else refuse("Choose the hold tag or the ticket.");
  for (const tag of tags) {
    if (tag.status === "police_hold") continue;
    await compareAndSet(ctx.tx, "holdTag", tag.id, "held", { status: "police_hold", kind: "police", agency: input.agency, caseNumber: input.caseNumber || "", releaseAt: null });
  }
  const ticketId = tags[0]?.ticket || input.ticketId;
  if (ticketId) await ctx.tx.payout.updateMany({ where: { ticketId, status: "ready" }, data: { status: "held" } });
  await ctx.audit({ eventType: "hold.police", aggregateType: "ScaleTicket", aggregateId: ticketId, yardId: tags[0]?.yard, after: { tags: tags.map((t) => t.id), agency: input.agency, caseNumber: input.caseNumber }, reason });
  return { id: tags[0]?.id };
}
async function seizeHoldTagTx(ctx, input) {
  const tag = await lockTag(ctx, input.holdTagId);
  if (tag.status !== "police_hold") refuse("Only material on police hold can be seized.");
  if (!String(input.caseNumber || "").trim()) refuse("Enter the case number.");
  await compareAndSet(ctx.tx, "holdTag", tag.id, "police_hold", { status: "seized", releasedAt: ctx.now, releasedById: ctx.actorId, releaseReason: input.reason || "Seized", caseNumber: input.caseNumber });
  const weight2 = new import_decimal8.Decimal(String(tag.weight));
  await postMovement(ctx.tx, { yardId: tag.yard, materialId: tag.material, kind: "release", weightDelta: weight2.negated(), bucket: "held", referenceKey: `hold:${tag.id}:release`, ticketId: tag.ticket, actorId: ctx.actorId });
  await postMovement(ctx.tx, { yardId: tag.yard, materialId: tag.material, kind: "adjust", weightDelta: weight2.negated(), referenceKey: `hold:${tag.id}:seized`, ticketId: tag.ticket, actorId: ctx.actorId, reason: `Seized, case ${input.caseNumber}` });
  await ctx.audit({ eventType: "hold.seized", aggregateType: "HoldTag", aggregateId: tag.id, yardId: tag.yard, after: { caseNumber: input.caseNumber, weight: weight2.toFixed(2) }, reason: input.reason });
  return ctx.tx.holdTag.findUnique({ where: { id: tag.id } });
}
var inventoryTypeDefs = `
  input RunLineInput { materialId: ID!, weight: String!, unitIds: [ID!], makeUnit: Boolean, form: String }
  input WeightLineInput { materialId: ID!, weight: String! }
  type InventoryResult { id: ID }
`;
var inventoryMutationDefs = `
  regradeInventory(yardId: ID!, fromMaterialId: ID!, toMaterialId: ID!, weight: String!, reason: String, idempotencyKey: String!): InventoryResult
  adjustInventory(yardId: ID!, materialId: ID!, weightDelta: String!, reason: String!, idempotencyKey: String!): InventoryResult
  reviewInventoryMovement(movementId: ID!): InventoryResult
  createInventoryUnit(yardId: ID!, materialId: ID!, weight: String!, form: String, location: String, tagNumber: String, idempotencyKey: String): InventoryUnit
  postProcessingRun(yardId: ID!, kind: String!, inputs: [RunLineInput!]!, outputs: [RunLineInput!]!, processingCostCents: Int, notes: String, idempotencyKey: String): ProcessingRun
  sendYardTransfer(fromYardId: ID!, toYardId: ID!, lines: [WeightLineInput!], unitIds: [ID!], idempotencyKey: String): YardTransfer
  receiveYardTransfer(transferId: ID!, received: [WeightLineInput!], idempotencyKey: String): YardTransfer
  releaseHoldTag(holdTagId: ID!, reason: String!, caseNumber: String, idempotencyKey: String): HoldTag
  placePoliceHold(holdTagId: ID, ticketId: ID, agency: String!, caseNumber: String, reason: String!, idempotencyKey: String): InventoryResult
  seizeHoldTag(holdTagId: ID!, caseNumber: String!, reason: String!, idempotencyKey: String): HoldTag
`;
var inventoryQueryDefs = `
  releaseDueHolds(yardId: ID): Int
`;
var INV = "canManageInventory";
var COMP = "canManageCompliance";
var inventoryResolvers = {
  Mutation: {
    regradeInventory: (_, a, c) => runCommand(c, { name: "regradeInventory", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [INV, "canGradeTickets"] }, (ctx) => regradeTx(ctx, a, String(cleanKey(a.idempotencyKey)))),
    adjustInventory: (_, a, c) => runCommand(c, { name: "adjustInventory", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [INV] }, (ctx) => adjustInventoryTx(ctx, a, String(cleanKey(a.idempotencyKey)))),
    reviewInventoryMovement: (_, a, c) => runCommand(c, { name: "reviewInventoryMovement", input: a, permission: ["canApproveVariances"] }, (ctx) => reviewMovementTx(ctx, a)),
    createInventoryUnit: (_, a, c) => runCommand(c, { name: "createInventoryUnit", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [INV] }, (ctx) => createUnitTx(ctx, a)).then((r) => c.db.InventoryUnit.findOne({ where: { id: r.id } })),
    postProcessingRun: (_, a, c) => runCommand(c, { name: "postProcessingRun", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [INV] }, (ctx) => postProcessingRunTx(ctx, a)).then((r) => c.db.ProcessingRun.findOne({ where: { id: r.id } })),
    sendYardTransfer: (_, a, c) => runCommand(c, { name: "sendYardTransfer", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [INV] }, (ctx) => sendTransferTx(ctx, a)).then((r) => c.db.YardTransfer.findOne({ where: { id: r.id } })),
    receiveYardTransfer: (_, a, c) => runCommand(c, { name: "receiveYardTransfer", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [INV, "canManageTickets"] }, (ctx) => receiveTransferTx(ctx, a)).then((r) => c.db.YardTransfer.findOne({ where: { id: r.id } })),
    releaseHoldTag: (_, a, c) => runCommand(c, { name: "releaseHoldTag", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [COMP] }, (ctx) => releaseHoldTagTx(ctx, a)).then((r) => c.db.HoldTag.findOne({ where: { id: r.id } })),
    placePoliceHold: (_, a, c) => runCommand(c, { name: "placePoliceHold", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [COMP] }, (ctx) => policeHoldTx(ctx, a)),
    seizeHoldTag: (_, a, c) => runCommand(c, { name: "seizeHoldTag", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [COMP] }, (ctx) => seizeHoldTagTx(ctx, a)).then((r) => c.db.HoldTag.findOne({ where: { id: r.id } }))
  },
  Query: {
    releaseDueHolds: async (_, a, c) => {
      if (!hasFlag(c.session, "canAccessDashboard")) return 0;
      const prisma = c.sudo().prisma;
      const count = await prisma.$transaction((tx) => releaseDueHoldTags(tx, /* @__PURE__ */ new Date(), a.yardId ? { yardId: a.yardId } : {}));
      return count;
    }
  }
};

// features/keystone/commands/accounts.ts
var import_node_crypto9 = require("node:crypto");
init_access();
init_domain();
init_command();
var hash = (v) => (0, import_node_crypto9.createHash)("sha256").update(v).digest("hex");
function slugify(value) {
  return String(value || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "account";
}
async function uniqueSlug(tx, base) {
  const root = slugify(base);
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    if (!await tx.account.findFirst({ where: { slug } })) return slug;
  }
  return `${root}-${(0, import_node_crypto9.randomBytes)(3).toString("hex")}`;
}
async function requireAccountRole(tx, session, accountId, roles = ["admin", "member", "billing", "driver"], staffFlag = "canManageAccounts") {
  if (staffFlag && hasFlag(session, staffFlag)) return { staff: true, contact: null };
  if (!session?.itemId) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
  const contact = await tx.accountContact.findFirst({ where: { accountId, userId: session.itemId, status: "active", role: { in: roles } } });
  if (!contact) throw new CommandError("Account not found.", "NOT_FOUND");
  return { staff: false, contact };
}
async function submitApplicationTx(ctx, input) {
  if (!["supplier", "buyer", "nonprofit"].includes(input.kind)) refuse("Choose supplier, buyer or nonprofit.");
  const name = String(input.businessName || "").trim();
  if (name.length < 2) refuse("Enter the business name.");
  if (input.kind === "nonprofit" && !String(input.taxId || "").trim()) refuse("Enter the EIN of the nonprofit.");
  const open = await ctx.tx.accountApplication.findFirst({ where: { applicantId: ctx.actorId, kind: input.kind, status: "submitted", businessName: name } });
  if (open) refuse("You already have an application waiting for this business.");
  const s = (v) => typeof v === "string" ? v.trim() : "";
  const app = await ctx.tx.accountApplication.create({
    data: {
      applicantId: ctx.actorId,
      kind: input.kind,
      businessName: name,
      legalName: s(input.legalName),
      taxId: s(input.taxId),
      addressLine1: s(input.addressLine1),
      addressLine2: s(input.addressLine2),
      city: s(input.city),
      region: s(input.region),
      postalCode: s(input.postalCode),
      country: s(input.country) || "US",
      phone: s(input.phone),
      email: s(input.email),
      materials: input.materials ?? null,
      monthlyVolume: s(input.monthlyVolume),
      containerNeeds: s(input.containerNeeds),
      message: s(input.message),
      status: "submitted"
    }
  });
  await ctx.audit({ eventType: "application.submitted", aggregateType: "AccountApplication", aggregateId: app.id, after: { kind: input.kind, businessName: name } });
  return app;
}
async function decideApplicationTx(ctx, input) {
  const { tx } = ctx;
  const app = await lockRow(tx, "AccountApplication", input.applicationId);
  if (!app) refuse("Application not found.");
  if (app.status !== "submitted") refuse(`This application is ${app.status}.`);
  if (input.decision === "decline") {
    const reason = String(input.reason || "").trim();
    if (reason.length < 3) refuse("Give the applicant a reason.");
    await compareAndSet(tx, "accountApplication", app.id, "submitted", { status: "declined", decisionReason: reason, decidedById: ctx.actorId, decidedAt: ctx.now });
    await ctx.audit({ eventType: "application.declined", aggregateType: "AccountApplication", aggregateId: app.id, reason });
    return tx.accountApplication.findUnique({ where: { id: app.id } });
  }
  if (input.decision !== "approve") refuse("Choose approve or decline.");
  const kindFlag = app.kind === "buyer" ? { isBuyer: true } : app.kind === "nonprofit" ? { isNonprofit: true } : { isSupplier: true };
  let account;
  if (input.accountId) {
    account = await tx.account.update({ where: { id: input.accountId }, data: { ...kindFlag, status: "active" } });
  } else {
    const terms = input.paymentTerms || (app.kind === "buyer" ? "prepay" : "on_account");
    if (!["pay_at_scale", "on_account", "prepay", "net"].includes(terms)) refuse("Choose valid payment terms.");
    const number = await ctx.sequence("business", "account");
    account = await tx.account.create({
      data: {
        name: app.businessName,
        legalName: app.legalName || app.businessName,
        slug: await uniqueSlug(tx, app.businessName),
        accountNumber: `A${String(number).padStart(5, "0")}`,
        status: "active",
        ...kindFlag,
        taxId: app.kind === "nonprofit" ? "" : app.taxId,
        ein: app.kind === "nonprofit" ? app.taxId : "",
        billingAddressLine1: app.addressLine1,
        billingAddressLine2: app.addressLine2,
        billingCity: app.city,
        billingRegion: app.region,
        billingPostalCode: app.postalCode,
        billingCountry: app.country,
        billingEmail: app.email,
        phone: app.phone,
        paymentTerms: terms,
        netDays: Math.max(0, Math.trunc(Number(input.netDays ?? (terms === "net" ? 30 : 0)))),
        weightBasis: input.weightBasis === "received" ? "received" : "shipped",
        hasCredit: Boolean(input.hasCredit),
        priceListId: input.priceListId || null
      }
    });
  }
  if (app.applicant) {
    await tx.$executeRawUnsafe(
      `INSERT INTO "AccountContact" ("id", "account", "user", "role", "status", "inviteEmail", "createdAt", "updatedAt") VALUES (gen_random_uuid()::text, $1, $2, 'admin', 'active', '', NOW(), NOW())
       ON CONFLICT ("account", "user") DO UPDATE SET "status" = 'active', "role" = 'admin', "updatedAt" = NOW()`,
      account.id,
      app.applicant
    );
  }
  await compareAndSet(tx, "accountApplication", app.id, "submitted", { status: "approved", accountId: account.id, decidedById: ctx.actorId, decidedAt: ctx.now, decisionReason: input.reason || "" });
  await ctx.audit({ eventType: "application.approved", aggregateType: "AccountApplication", aggregateId: app.id, after: { accountId: account.id, kind: app.kind } });
  return tx.accountApplication.findUnique({ where: { id: app.id } });
}
async function withdrawApplicationTx(ctx, input) {
  const app = await ctx.tx.accountApplication.findUnique({ where: { id: input.applicationId } });
  if (!app || app.applicantId !== ctx.actorId) throw new CommandError("Application not found.", "NOT_FOUND");
  await compareAndSet(ctx.tx, "accountApplication", app.id, "submitted", { status: "withdrawn" }, "Only a waiting application can be withdrawn.");
  await ctx.audit({ eventType: "application.withdrawn", aggregateType: "AccountApplication", aggregateId: app.id });
  return ctx.tx.accountApplication.findUnique({ where: { id: app.id } });
}
async function setAccountStatusTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const from = input.status === "active" ? "suspended" : input.status === "suspended" ? "active" : null;
  if (!from) refuse("Choose active or suspended.");
  await compareAndSet(ctx.tx, "account", input.accountId, from, { status: input.status, statusReason: reason }, `The account is not ${from}.`);
  await ctx.audit({ eventType: `account.${input.status}`, aggregateType: "Account", aggregateId: input.accountId, before: { status: from }, reason });
  return ctx.tx.account.findUnique({ where: { id: input.accountId } });
}
async function inviteContactTx(ctx, input) {
  await requireAccountRole(ctx.tx, ctx.session, input.accountId, ["admin"]);
  const email = String(input.email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) refuse("Enter an email address.");
  if (!["admin", "member", "billing", "driver"].includes(input.role)) refuse("Choose a role.");
  const token = (0, import_node_crypto9.randomBytes)(24).toString("base64url");
  const user = await ctx.tx.user.findFirst({ where: { email } });
  if (user) {
    const existing = await ctx.tx.accountContact.findFirst({ where: { accountId: input.accountId, userId: user.id } });
    if (existing?.status === "active") refuse("This person is already on the team.");
    if (existing) {
      await ctx.tx.accountContact.update({ where: { id: existing.id }, data: { status: "invited", role: input.role, inviteEmail: email, inviteTokenHash: hash(token) } });
      return { contactId: existing.id, token };
    }
  }
  const pending = await ctx.tx.accountContact.findFirst({ where: { accountId: input.accountId, inviteEmail: email, status: "invited" } });
  if (pending) {
    await ctx.tx.accountContact.update({ where: { id: pending.id }, data: { role: input.role, inviteTokenHash: hash(token) } });
    return { contactId: pending.id, token };
  }
  const contact = await ctx.tx.accountContact.create({ data: { accountId: input.accountId, userId: null, role: input.role, status: "invited", inviteEmail: email, inviteTokenHash: hash(token) } });
  await ctx.audit({ eventType: "contact.invited", aggregateType: "AccountContact", aggregateId: contact.id, after: { email, role: input.role } });
  return { contactId: contact.id, token };
}
async function acceptInviteTx(ctx, input) {
  const contact = await ctx.tx.accountContact.findFirst({ where: { inviteTokenHash: hash(String(input.token || "")), status: "invited" } });
  if (!contact) refuse("This invitation is not valid any more.");
  const user = await ctx.tx.user.findUnique({ where: { id: ctx.actorId } });
  if (contact.inviteEmail && user.email.toLowerCase() !== contact.inviteEmail.toLowerCase()) refuse("Sign in with the email address the invitation was sent to.");
  const dup = await ctx.tx.accountContact.findFirst({ where: { accountId: contact.accountId, userId: user.id, id: { not: contact.id } } });
  if (dup) {
    await ctx.tx.accountContact.update({ where: { id: dup.id }, data: { status: "active", role: contact.role } });
    await ctx.tx.accountContact.update({ where: { id: contact.id }, data: { status: "removed", inviteTokenHash: null } });
    return dup;
  }
  const won = await ctx.tx.accountContact.updateMany({ where: { id: contact.id, status: "invited" }, data: { status: "active", userId: user.id, inviteTokenHash: null } });
  if (won.count !== 1) refuse("This invitation is not valid any more.");
  await ctx.audit({ eventType: "contact.joined", aggregateType: "AccountContact", aggregateId: contact.id });
  return ctx.tx.accountContact.findUnique({ where: { id: contact.id } });
}
async function updateContactTx(ctx, input) {
  const contact = await ctx.tx.accountContact.findUnique({ where: { id: input.contactId } });
  if (!contact) refuse("Contact not found.");
  await requireAccountRole(ctx.tx, ctx.session, contact.accountId, ["admin"]);
  if (input.remove || input.role && input.role !== "admin" && contact.role === "admin") {
    const admins = await ctx.tx.accountContact.count({ where: { accountId: contact.accountId, status: "active", role: "admin", id: { not: contact.id } } });
    if (admins === 0 && contact.status === "active" && contact.role === "admin") refuse("An account needs at least one admin.");
  }
  const data = {};
  if (input.remove) Object.assign(data, { status: "removed", inviteTokenHash: null });
  else if (input.role) {
    if (!["admin", "member", "billing", "driver"].includes(input.role)) refuse("Choose a role.");
    data.role = input.role;
  }
  await ctx.tx.accountContact.update({ where: { id: contact.id }, data });
  await ctx.audit({ eventType: input.remove ? "contact.removed" : "contact.updated", aggregateType: "AccountContact", aggregateId: contact.id, before: { role: contact.role, status: contact.status }, after: data });
  return ctx.tx.accountContact.findUnique({ where: { id: contact.id } });
}
async function upsertSiteTx(ctx, input) {
  await requireAccountRole(ctx.tx, ctx.session, input.accountId, ["admin", "member"], "canManageAccounts");
  if (!String(input.name || "").trim() || !String(input.addressLine1 || "").trim() || !String(input.city || "").trim()) refuse("Enter the site name, street and city.");
  const s = (v) => typeof v === "string" ? v.trim() : "";
  const data = { name: s(input.name), addressLine1: s(input.addressLine1), addressLine2: s(input.addressLine2), city: s(input.city), region: s(input.region), postalCode: s(input.postalCode), country: s(input.country) || "US", contactName: s(input.contactName), contactPhone: s(input.contactPhone), accessNotes: s(input.accessNotes), isActive: input.isActive ?? true };
  if (input.siteId) {
    const site = await ctx.tx.serviceSite.findUnique({ where: { id: input.siteId } });
    if (!site || site.accountId !== input.accountId) throw new CommandError("Site not found.", "NOT_FOUND");
    return ctx.tx.serviceSite.update({ where: { id: site.id }, data });
  }
  return ctx.tx.serviceSite.create({ data: { ...data, accountId: input.accountId } });
}
async function setSellerStatusTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const seller = await lockRow(ctx.tx, "Seller", input.sellerId);
  if (!seller) refuse("Seller not found.");
  const managers = hasFlag(ctx.session, "canManageCompliance") || hasFlag(ctx.session, "canApproveVariances") || hasFlag(ctx.session, "canManageSellers");
  const allowed = {
    flagged: { from: ["active"], who: hasFlag(ctx.session, "canManageTickets") || managers },
    do_not_buy: { from: ["active", "flagged"], who: hasFlag(ctx.session, "canManageCompliance") || hasFlag(ctx.session, "canApproveVariances") },
    active: { from: seller.status === "do_not_buy" ? ["do_not_buy"] : ["flagged"], who: seller.status === "do_not_buy" ? hasFlag(ctx.session, "canApproveVariances") || hasFlag(ctx.session, "canManageCompliance") : managers }
  };
  const rule = allowed[input.status];
  if (!rule) refuse("Choose active, flagged or do-not-buy.");
  if (!rule.who) throw new CommandError("A manager must make this change.", "FORBIDDEN");
  await compareAndSet(ctx.tx, "seller", seller.id, rule.from, { status: input.status, statusReason: reason }, `A ${seller.status} seller cannot become ${input.status}.`);
  if (input.status === "do_not_buy") {
    await ctx.tx.doNotBuyEntry.create({ data: { firstName: seller.firstName, lastName: seller.lastName, nameNormalized: normalizeName(seller.firstName, seller.lastName), dateOfBirth: seller.dateOfBirth, source: "yard", reason, isActive: true, sellerId: seller.id, addedById: ctx.actorId } });
  } else if (seller.status === "do_not_buy") {
    await ctx.tx.doNotBuyEntry.updateMany({ where: { sellerId: seller.id, source: "yard", isActive: true }, data: { isActive: false } });
  }
  await ctx.audit({ eventType: `seller.${input.status}`, aggregateType: "Seller", aggregateId: seller.id, before: { status: seller.status }, reason });
  return ctx.tx.seller.findUnique({ where: { id: seller.id } });
}
async function verifyIdentityTx(ctx, input) {
  const doc = await ctx.tx.identityDocument.findUnique({ where: { id: input.identityDocumentId } });
  if (!doc) refuse("ID not found.");
  if (doc.expiresOn && new Date(doc.expiresOn) < ctx.now) refuse("This ID has expired.");
  await ctx.tx.identityDocument.update({ where: { id: doc.id }, data: { verifiedById: ctx.actorId, verifiedAt: ctx.now } });
  await ctx.tx.seller.update({ where: { id: doc.sellerId }, data: { idVerification: "verified" } });
  await ctx.audit({ eventType: "seller.id_verified", aggregateType: "IdentityDocument", aggregateId: doc.id });
  return ctx.tx.seller.findUnique({ where: { id: doc.sellerId } });
}
var accountTypeDefs = `
  type AccountInvite { contactId: ID!, token: String! }
`;
var accountMutationDefs = `
  submitAccountApplication(kind: String!, businessName: String!, legalName: String, taxId: String, addressLine1: String, addressLine2: String, city: String, region: String, postalCode: String, country: String, phone: String, email: String, materials: JSON, monthlyVolume: String, containerNeeds: String, message: String, idempotencyKey: String): AccountApplication
  decideAccountApplication(applicationId: ID!, decision: String!, reason: String, accountId: ID, paymentTerms: String, netDays: Int, weightBasis: String, hasCredit: Boolean, priceListId: ID, idempotencyKey: String): AccountApplication
  withdrawApplication(applicationId: ID!): AccountApplication
  setAccountStatus(accountId: ID!, status: String!, reason: String!): Account
  inviteAccountContact(accountId: ID!, email: String!, role: String!): AccountInvite
  acceptAccountInvite(token: String!): AccountContact
  updateAccountContact(contactId: ID!, role: String, remove: Boolean): AccountContact
  upsertAccountSite(accountId: ID!, siteId: ID, name: String!, addressLine1: String!, addressLine2: String, city: String!, region: String, postalCode: String, country: String, contactName: String, contactPhone: String, accessNotes: String, isActive: Boolean): ServiceSite
  setSellerStatus(sellerId: ID!, status: String!, reason: String!): Seller
  verifySellerIdentity(identityDocumentId: ID!): Seller
`;
var sudoOne = (c, list12) => (r) => r?.id ? c.sudo().db[list12].findOne({ where: { id: r.id } }) : null;
var one = (c, list12) => (r) => r?.id ? c.db[list12].findOne({ where: { id: r.id } }) : null;
var accountResolvers = {
  Mutation: {
    submitAccountApplication: (_, a, c) => runCommand(c, { name: "submitAccountApplication", input: a, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => submitApplicationTx(ctx, a)).then(sudoOne(c, "AccountApplication")),
    decideAccountApplication: (_, a, c) => runCommand(c, { name: "decideAccountApplication", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: ["canManageAccounts", "canManageSales"] }, (ctx) => decideApplicationTx(ctx, a)).then(one(c, "AccountApplication")),
    withdrawApplication: (_, a, c) => runCommand(c, { name: "withdrawApplication", input: a, requireSignIn: true }, (ctx) => withdrawApplicationTx(ctx, a)).then(sudoOne(c, "AccountApplication")),
    setAccountStatus: (_, a, c) => runCommand(c, { name: "setAccountStatus", input: a, permission: ["canManageAccounts", "canManageFinance", "canManageSales"] }, (ctx) => setAccountStatusTx(ctx, a)).then(one(c, "Account")),
    inviteAccountContact: (_, a, c) => runCommand(c, { name: "inviteAccountContact", input: a, requireSignIn: true }, (ctx) => inviteContactTx(ctx, a)),
    acceptAccountInvite: (_, a, c) => runCommand(c, { name: "acceptAccountInvite", input: { token: hash(String(a.token)) }, requireSignIn: true }, (ctx) => acceptInviteTx(ctx, a)).then(sudoOne(c, "AccountContact")),
    updateAccountContact: (_, a, c) => runCommand(c, { name: "updateAccountContact", input: a, requireSignIn: true }, (ctx) => updateContactTx(ctx, a)).then(sudoOne(c, "AccountContact")),
    upsertAccountSite: (_, a, c) => runCommand(c, { name: "upsertAccountSite", input: a, requireSignIn: true }, (ctx) => upsertSiteTx(ctx, a)).then(sudoOne(c, "ServiceSite")),
    setSellerStatus: (_, a, c) => runCommand(c, { name: "setSellerStatus", input: a, permission: ["canManageTickets", "canManageSellers", "canManageCompliance"] }, (ctx) => setSellerStatusTx(ctx, a)).then(one(c, "Seller")),
    verifySellerIdentity: (_, a, c) => runCommand(c, { name: "verifySellerIdentity", input: a, permission: ["canManageTickets", "canManageSellers"] }, (ctx) => verifyIdentityTx(ctx, a)).then(one(c, "Seller"))
  }
};

// features/keystone/commands/dispatch.ts
init_access();
init_command();
init_money();
var DAY2 = 864e5;
function feeFor(kind, type) {
  if (!type) return 0;
  if (kind === "deliver") return type.deliveryFeeCents;
  if (["swap", "pickup", "remove", "live_load"].includes(kind)) return type.haulFeeCents;
  return 0;
}
async function requireRequestAccess(tx, session, request) {
  if (hasFlag(session, "canManageDispatch")) return;
  if (request.accountId) return void await requireAccountRole(tx, session, request.accountId, ["admin", "member"], null);
  if (request.requestedById && request.requestedById === session?.itemId) return;
  throw new CommandError("Request not found.", "NOT_FOUND");
}
async function createServiceRequestTx(ctx, input) {
  const { tx } = ctx;
  const yard = await tx.yard.findUnique({ where: { id: input.yardId } });
  if (!yard || yard.status !== "active") refuse("Choose an open yard.");
  const kinds = ["deliver", "swap", "pickup", "remove", "live_load", "public_pickup"];
  if (!kinds.includes(input.kind)) refuse("Choose what you need.");
  let account = null;
  let sellerId = null;
  let siteId = input.siteId || null;
  if (input.accountId) {
    await requireAccountRole(tx, ctx.session, input.accountId, ["admin", "member"], "canManageDispatch");
    account = await tx.account.findUnique({ where: { id: input.accountId } });
    if (account.status !== "active") refuse("This account is suspended and cannot request service.");
    if (input.kind === "public_pickup") refuse("Accounts request a container service, not a public pickup.");
    if (!siteId) refuse("Choose the site.");
    const site = await tx.serviceSite.findUnique({ where: { id: siteId } });
    if (!site || site.accountId !== account.id || !site.isActive) refuse("Choose one of your active sites.");
  } else {
    if (input.kind !== "public_pickup") refuse("Container service is for commercial accounts. Ask for a pickup instead.");
    if (!String(input.itemsDescription || "").trim()) refuse("Tell us what to pick up.");
    if (!input.address?.addressLine1 || !input.address.city) refuse("Enter the pickup address.");
    const seller = ctx.actorId ? await tx.seller.findFirst({ where: { userId: ctx.actorId } }) : null;
    sellerId = seller?.id || null;
    const site = await tx.serviceSite.create({ data: { sellerId, name: input.address.name || "Pickup address", addressLine1: input.address.addressLine1, addressLine2: input.address.addressLine2 || "", city: input.address.city, region: input.address.region || "", postalCode: input.address.postalCode || "", country: "US", contactName: input.address.contactName || "", contactPhone: input.address.contactPhone || "", isActive: true } });
    siteId = site.id;
  }
  let type = null;
  if (input.containerTypeId) type = await tx.containerType.findUnique({ where: { id: input.containerTypeId } });
  if (["deliver", "swap"].includes(input.kind) && !type) refuse("Choose the container size.");
  if (["pickup", "remove", "swap"].includes(input.kind)) {
    if (!input.containerId) refuse("Choose the container on site.");
    const container = await tx.container.findUnique({ where: { id: input.containerId } });
    if (!container || container.accountId !== account?.id || container.status !== "at_customer") refuse("That container is not on your site.");
    if (!type) type = await tx.containerType.findUnique({ where: { id: container.typeId } });
  }
  const fee = feeFor(input.kind, type);
  const chargeToAccount = Boolean(account?.hasCredit);
  const status2 = fee > 0 && !chargeToAccount ? "awaiting_payment" : "requested";
  const number = await ctx.sequence("business", "service_request");
  const request = await tx.serviceRequest.create({
    data: {
      number,
      yardId: yard.id,
      accountId: account?.id || null,
      sellerId,
      requestedById: ctx.actorId,
      siteId,
      kind: input.kind,
      containerTypeId: type?.id || null,
      containerId: input.containerId || null,
      materialId: input.materialId || null,
      itemsDescription: input.itemsDescription || "",
      photos: input.photos || [],
      preferredDate: input.preferredDate ? new Date(input.preferredDate) : null,
      preferredWindow: ["morning", "afternoon"].includes(String(input.preferredWindow)) ? input.preferredWindow : "any",
      accessNotes: input.accessNotes || "",
      status: status2,
      feeCents: fee,
      chargeToAccount
    }
  });
  await ctx.audit({ eventType: "service_request.created", aggregateType: "ServiceRequest", aggregateId: request.id, yardId: yard.id, after: { kind: input.kind, feeCents: fee, status: status2 } });
  return request;
}
async function quoteServiceRequestTx(ctx, input) {
  const request = await lockRow(ctx.tx, "ServiceRequest", input.requestId);
  if (!request) refuse("Request not found.");
  requireYard(ctx.session, request.yard);
  if (request.kind !== "public_pickup") refuse("Only a public pickup is quoted.");
  const fee = Math.trunc(Number(input.feeCents));
  if (!Number.isSafeInteger(fee) || fee < 0) refuse("Enter the fee (zero for free).");
  await compareAndSet(ctx.tx, "serviceRequest", request.id, "requested", { feeCents: fee, quoteNote: input.note || "", quoteAcceptedAt: null });
  await ctx.audit({ eventType: "service_request.quoted", aggregateType: "ServiceRequest", aggregateId: request.id, yardId: request.yard, after: { feeCents: fee } });
  return ctx.tx.serviceRequest.findUnique({ where: { id: request.id } });
}
async function acceptServiceQuoteTx(ctx, input) {
  const request = await ctx.tx.serviceRequest.findUnique({ where: { id: input.requestId } });
  if (!request) refuse("Request not found.");
  await requireRequestAccess(ctx.tx, ctx.session, request);
  if (request.quoteAcceptedAt) return request;
  const status2 = request.feeCents > 0 ? "awaiting_payment" : "requested";
  await compareAndSet(ctx.tx, "serviceRequest", request.id, "requested", { quoteAcceptedAt: ctx.now, status: status2 });
  await ctx.audit({ eventType: "service_request.quote_accepted", aggregateType: "ServiceRequest", aggregateId: request.id, after: { feeCents: request.feeCents } });
  return ctx.tx.serviceRequest.findUnique({ where: { id: request.id } });
}
async function approveServiceRequestTx(ctx, input) {
  const request = await lockRow(ctx.tx, "ServiceRequest", input.requestId);
  if (!request) refuse("Request not found.");
  requireYard(ctx.session, request.yard);
  if (request.kind === "public_pickup" && !request.quoteAcceptedAt) refuse("The customer has not accepted the quote yet.");
  await compareAndSet(ctx.tx, "serviceRequest", request.id, "requested", { status: "approved" }, request.status === "awaiting_payment" ? "The fee has not been paid yet." : `This request is ${request.status}.`);
  await ctx.audit({ eventType: "service_request.approved", aggregateType: "ServiceRequest", aggregateId: request.id, yardId: request.yard });
  return ctx.tx.serviceRequest.findUnique({ where: { id: request.id } });
}
async function closeRequestTx(ctx, request, to, reason, from) {
  const linked = await ctx.tx.dispatchJob.findFirst({ where: { requestId: request.id, status: { not: "cancelled" } } });
  if (linked) {
    const job = await lockRow(ctx.tx, "DispatchJob", linked.id);
    if (job && ["en_route", "on_site", "completed", "failed"].includes(job.status)) refuse("The truck is already on its way; ask the yard.");
    if (job) {
      await compareAndSet(ctx.tx, "dispatchJob", job.id, ["planned", "assigned"], { status: "cancelled" });
      if (job.dropContainer) await ctx.tx.container.updateMany({ where: { id: job.dropContainer, status: "assigned" }, data: { status: "in_yard" } });
    }
  }
  await compareAndSet(ctx.tx, "serviceRequest", request.id, from, { status: to, decisionReason: reason }, `This request is ${request.status}.`);
  const payments = await ctx.tx.payment.findMany({ where: { session: { serviceRequestId: request.id }, status: "succeeded" } });
  const refunds = [];
  for (const p of payments) {
    const room = p.amountCents - p.refundedCents;
    if (room <= 0) continue;
    const r = await reserveRefundTx(ctx, { paymentId: p.id, amountCents: room, reason: `Request ${request.number} ${to}`, serviceRequestId: request.id }, `request:${request.id}:${p.id}`);
    if (r.status === "pending") refunds.push(r.id);
  }
  await ctx.audit({ eventType: `service_request.${to}`, aggregateType: "ServiceRequest", aggregateId: request.id, yardId: request.yard, reason, after: { refunds: refunds.length } });
  return { id: request.id, refunds };
}
async function declineServiceRequestTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const request = await lockRow(ctx.tx, "ServiceRequest", input.requestId);
  if (!request) refuse("Request not found.");
  requireYard(ctx.session, request.yard);
  return closeRequestTx(ctx, request, "declined", reason, ["requested", "awaiting_payment", "approved"]);
}
async function cancelServiceRequestTx(ctx, input) {
  const request = await lockRow(ctx.tx, "ServiceRequest", input.requestId);
  if (!request) refuse("Request not found.");
  await requireRequestAccess(ctx.tx, ctx.session, { ...request, accountId: request.account, requestedById: request.requestedBy });
  return closeRequestTx(ctx, request, "cancelled", String(input.reason || "").trim() || "Cancelled", ["requested", "awaiting_payment", "approved", "scheduled"]);
}
async function scheduleJobTx(ctx, input) {
  const { tx } = ctx;
  let request = null;
  let yardId = input.yardId || null;
  let kind = input.kind || "deliver";
  let siteId = null;
  if (input.requestId) {
    request = await lockRow(tx, "ServiceRequest", input.requestId);
    if (!request) refuse("Request not found.");
    if (await tx.dispatchJob.findFirst({ where: { requestId: request.id, status: { notIn: ["cancelled", "failed"] } } })) refuse("This request already has a job.");
    yardId = request.yard;
    kind = request.kind;
    siteId = request.site;
  } else if (input.shipmentId) {
    const shipment = await tx.shipment.findUnique({ where: { id: input.shipmentId }, include: { order: true } });
    if (!shipment) refuse("Shipment not found.");
    yardId = shipment.order.yardId;
    kind = "deliver_to_buyer";
  }
  if (!yardId) refuse("Choose the yard.");
  requireYard(ctx.session, yardId);
  const date = new Date(input.scheduledDate);
  if (Number.isNaN(date.getTime())) refuse("Choose the day.");
  const pick = input.pickContainerId || (request && ["pickup", "remove", "swap"].includes(kind) ? request.container : null);
  const number = await ctx.sequence("business", "dispatch_job");
  const job = await tx.dispatchJob.create({
    data: {
      number,
      yardId,
      requestId: request?.id || null,
      shipmentId: input.shipmentId || null,
      kind,
      status: "planned",
      scheduledDate: date,
      sequence: Math.trunc(Number(input.sequence || 0)),
      siteId,
      pickContainerId: pick,
      dropContainerId: null
    }
  });
  if (request) await compareAndSet(tx, "serviceRequest", request.id, "approved", { status: "scheduled" }, "Approve the request first.");
  if (input.driverId || input.truckId || input.dropContainerId) await assignJobInner(ctx, job.id, input);
  await ctx.audit({ eventType: "job.scheduled", aggregateType: "DispatchJob", aggregateId: job.id, yardId, after: { kind, date: date.toISOString(), requestId: request?.id } });
  return tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function assignJobInner(ctx, jobId, input) {
  const { tx } = ctx;
  const job = await lockRow(tx, "DispatchJob", jobId);
  if (!job) refuse("Job not found.");
  const data = {};
  if (input.driverId) {
    const driver = await tx.user.findUnique({ where: { id: input.driverId }, include: { role: true } });
    if (!driver?.role?.canDriveJobs) refuse("Choose a driver.");
    data.driverId = driver.id;
  }
  if (input.truckId) {
    const truck = await tx.truck.findUnique({ where: { id: input.truckId } });
    if (!truck?.isActive) refuse("Choose an active truck.");
    data.truckId = truck.id;
  }
  if (input.dropContainerId && input.dropContainerId !== job.dropContainer) {
    if (!["deliver", "swap"].includes(job.kind)) refuse("Only a delivery or swap drops a container.");
    const won = await tx.container.updateMany({ where: { id: input.dropContainerId, status: "in_yard" }, data: { status: "assigned" } });
    if (won.count !== 1) refuse("That container is not free in the yard.");
    if (job.dropContainer) await tx.container.updateMany({ where: { id: job.dropContainer, status: "assigned" }, data: { status: "in_yard" } });
    data.dropContainerId = input.dropContainerId;
  }
  const merged = { driver: data.driverId ?? job.driver, truck: data.truckId ?? job.truck, drop: data.dropContainerId ?? job.dropContainer };
  const ready = merged.driver && merged.truck && (!["deliver", "swap"].includes(job.kind) || merged.drop);
  if (ready && job.status === "planned") data.status = "assigned";
  await compareAndSet(tx, "dispatchJob", job.id, ["planned", "assigned"], data, "This job has started; it cannot be changed.");
}
async function assignJobTx(ctx, input) {
  const job = await ctx.tx.dispatchJob.findUnique({ where: { id: input.jobId } });
  if (!job) refuse("Job not found.");
  requireYard(ctx.session, job.yardId);
  await assignJobInner(ctx, job.id, input);
  await ctx.audit({ eventType: "job.assigned", aggregateType: "DispatchJob", aggregateId: job.id, yardId: job.yardId, after: input });
  return ctx.tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function lockDriverJob(ctx, jobId) {
  const job = await lockRow(ctx.tx, "DispatchJob", jobId);
  if (!job) refuse("Job not found.");
  if (!hasFlag(ctx.session, "canManageDispatch") && job.driver !== ctx.actorId) throw new CommandError("Job not found.", "NOT_FOUND");
  return job;
}
async function startJobTx(ctx, input) {
  const job = await lockDriverJob(ctx, input.jobId);
  await compareAndSet(ctx.tx, "dispatchJob", job.id, "assigned", { status: "en_route", startedAt: ctx.now }, "Only an assigned job can start.");
  if (job.dropContainer) await compareAndSet(ctx.tx, "container", job.dropContainer, "assigned", { status: "in_transit" });
  await ctx.audit({ eventType: "job.started", aggregateType: "DispatchJob", aggregateId: job.id, yardId: job.yard });
  return ctx.tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function arriveJobTx(ctx, input) {
  const job = await lockDriverJob(ctx, input.jobId);
  await compareAndSet(ctx.tx, "dispatchJob", job.id, "en_route", { status: "on_site", arrivedAt: ctx.now }, "Start the job first.");
  await ctx.audit({ eventType: "job.arrived", aggregateType: "DispatchJob", aggregateId: job.id, yardId: job.yard });
  return ctx.tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function accrueContainerRental(tx, containerId, through) {
  const container = await tx.container.findUnique({ where: { id: containerId }, include: { type: true } });
  if (!container?.placedOn || !container.accountId || !container.type) return 0;
  const perDay = container.type.rentalFeePerDayCents;
  if (perDay <= 0) return 0;
  const freeUntil = new Date(new Date(container.placedOn).getTime() + container.type.freeRentalDays * DAY2);
  const from = container.rentalChargedThrough && new Date(container.rentalChargedThrough) > freeUntil ? new Date(container.rentalChargedThrough) : freeUntil;
  const days = Math.floor((through.getTime() - from.getTime()) / DAY2);
  if (days <= 0) return 0;
  const until = new Date(from.getTime() + days * DAY2);
  const won = await tx.container.updateMany({ where: { id: container.id, rentalChargedThrough: container.rentalChargedThrough }, data: { rentalChargedThrough: until } });
  if (won.count !== 1) return 0;
  await tx.accountCharge.create({ data: { accountId: container.accountId, kind: "rental", description: `Container ${container.number} rental, ${days} day${days === 1 ? "" : "s"}`, amountCents: perDay * days, containerId: container.id, serviceDate: until, referenceKey: `rental:${container.id}:${until.toISOString()}`, status: "open" } });
  return days;
}
async function completeJobTx(ctx, input) {
  const { tx, now } = ctx;
  const job = await lockDriverJob(ctx, input.jobId);
  if (job.status !== "on_site") refuse("Arrive on site first.");
  const site = job.site ? await tx.serviceSite.findUnique({ where: { id: job.site } }) : null;
  const request = job.request ? await tx.serviceRequest.findUnique({ where: { id: job.request } }) : null;
  if (job.dropContainer) {
    const drop = await tx.container.findUnique({ where: { id: job.dropContainer } });
    if (input.dropContainerNumber && input.dropContainerNumber.trim() !== drop.number) refuse(`The container dropped should be ${drop.number}.`);
    await compareAndSet(tx, "container", drop.id, "in_transit", { status: "at_customer", siteId: site?.id || null, accountId: site?.accountId || request?.accountId || null, placedOn: now, rentalChargedThrough: null });
  }
  if (job.pickContainer) {
    const pick = await tx.container.findUnique({ where: { id: job.pickContainer } });
    if (input.pickContainerNumber && input.pickContainerNumber.trim() !== pick.number) refuse(`The container picked up should be ${pick.number}.`);
    await accrueContainerRental(tx, pick.id, now);
    await compareAndSet(tx, "container", pick.id, "at_customer", { status: "in_transit" }, `Container ${pick.number} is not at the customer.`);
  }
  await compareAndSet(tx, "dispatchJob", job.id, "on_site", { status: "completed", completedAt: now, photos: input.photos || [], signedName: input.signedName || "", driverNotes: input.driverNotes || "" });
  if (request) {
    await compareAndSet(tx, "serviceRequest", request.id, "scheduled", { status: "completed" });
    if (request.chargeToAccount && request.feeCents > 0 && request.accountId) {
      await tx.accountCharge.create({ data: { accountId: request.accountId, kind: request.kind === "deliver" ? "delivery" : "haul", description: `Request ${request.number}: ${request.kind.replace("_", " ")}`, amountCents: request.feeCents, jobId: job.id, containerId: job.dropContainer || job.pickContainer, serviceDate: now, referenceKey: `job:${job.id}:fee`, status: "open" } });
    }
  }
  await ctx.audit({ eventType: "job.completed", aggregateType: "DispatchJob", aggregateId: job.id, yardId: job.yard, after: { drop: job.dropContainer, pick: job.pickContainer } });
  return tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function failJobTx(ctx, input) {
  const { tx } = ctx;
  const job = await lockDriverJob(ctx, input.jobId);
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Say why the job failed.");
  await compareAndSet(tx, "dispatchJob", job.id, ["en_route", "on_site"], { status: "failed", failureReason: reason, completedAt: ctx.now }, "Only a job on the road can fail.");
  if (job.dropContainer) await tx.container.updateMany({ where: { id: job.dropContainer, status: "in_transit" }, data: { status: "in_yard" } });
  const request = job.request ? await tx.serviceRequest.findUnique({ where: { id: job.request }, include: { containerType: true } }) : null;
  if (request) await compareAndSet(tx, "serviceRequest", request.id, "scheduled", { status: "approved" });
  if (input.chargeDryRun && request?.accountId && request.containerType?.dryRunFeeCents) {
    await tx.accountCharge.create({ data: { accountId: request.accountId, kind: "dry_run", description: `Dry run on request ${request.number}: ${reason}`, amountCents: request.containerType.dryRunFeeCents, jobId: job.id, serviceDate: ctx.now, referenceKey: `job:${job.id}:dry_run`, status: "open" } });
  }
  await ctx.audit({ eventType: "job.failed", aggregateType: "DispatchJob", aggregateId: job.id, yardId: job.yard, reason });
  return tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function cancelJobTx(ctx, input) {
  const job = await lockRow(ctx.tx, "DispatchJob", input.jobId);
  if (!job) refuse("Job not found.");
  requireYard(ctx.session, job.yard);
  await compareAndSet(ctx.tx, "dispatchJob", job.id, ["planned", "assigned"], { status: "cancelled", failureReason: input.reason || "" }, "A job on the road cannot be cancelled; mark it failed.");
  if (job.dropContainer) await ctx.tx.container.updateMany({ where: { id: job.dropContainer, status: "assigned" }, data: { status: "in_yard" } });
  if (job.request) await ctx.tx.serviceRequest.updateMany({ where: { id: job.request, status: "scheduled" }, data: { status: "approved" } });
  await ctx.audit({ eventType: "job.cancelled", aggregateType: "DispatchJob", aggregateId: job.id, yardId: job.yard, reason: input.reason });
  return ctx.tx.dispatchJob.findUnique({ where: { id: job.id } });
}
async function setContainerStatusTx(ctx, input) {
  const from = { maintenance: ["in_yard"], in_yard: ["maintenance", "in_transit"], retired: ["in_yard", "maintenance"] };
  if (!from[input.status]) refuse("Choose in yard, maintenance or retired.");
  const container = await ctx.tx.container.findUnique({ where: { id: input.containerId } });
  if (!container) refuse("Container not found.");
  requireYard(ctx.session, container.homeYardId);
  const extra = input.status === "in_yard" ? { siteId: null, accountId: null, placedOn: null } : {};
  await compareAndSet(ctx.tx, "container", container.id, from[input.status], { status: input.status, ...extra }, `A container that is ${container.status} cannot become ${input.status}.`);
  await ctx.audit({ eventType: `container.${input.status}`, aggregateType: "Container", aggregateId: container.id, before: { status: container.status }, reason: input.note || void 0 });
  return ctx.tx.container.findUnique({ where: { id: container.id } });
}
async function accrueRentalsTx(ctx, input) {
  const containers = await ctx.tx.container.findMany({ where: { status: "at_customer", ...input.accountId ? { accountId: input.accountId } : {} }, select: { id: true } });
  let days = 0;
  for (const c of containers) days += await accrueContainerRental(ctx.tx, c.id, ctx.now);
  return { days };
}
var dispatchTypeDefs = `
  input PickupAddressInput { name: String, addressLine1: String!, addressLine2: String, city: String!, region: String, postalCode: String, contactName: String, contactPhone: String }
  type RentalAccrual { days: Int! }
`;
var dispatchMutationDefs = `
  createServiceRequest(yardId: ID!, kind: String!, accountId: ID, siteId: ID, containerTypeId: ID, containerId: ID, materialId: ID, itemsDescription: String, photos: [String!], preferredDate: String, preferredWindow: String, accessNotes: String, address: PickupAddressInput, idempotencyKey: String): ServiceRequest
  quoteServiceRequest(requestId: ID!, feeCents: Int!, note: String): ServiceRequest
  acceptServiceQuote(requestId: ID!): ServiceRequest
  payServiceRequestByCard(requestId: ID!, returnPath: String, idempotencyKey: String!): CardCheckout
  approveServiceRequest(requestId: ID!): ServiceRequest
  declineServiceRequest(requestId: ID!, reason: String!): ServiceRequest
  cancelServiceRequest(requestId: ID!, reason: String): ServiceRequest
  scheduleDispatchJob(requestId: ID, shipmentId: ID, yardId: ID, kind: String, scheduledDate: String!, driverId: ID, truckId: ID, dropContainerId: ID, pickContainerId: ID, sequence: Int, idempotencyKey: String): DispatchJob
  assignDispatchJob(jobId: ID!, driverId: ID, truckId: ID, dropContainerId: ID): DispatchJob
  startDispatchJob(jobId: ID!): DispatchJob
  arriveDispatchJob(jobId: ID!): DispatchJob
  completeDispatchJob(jobId: ID!, dropContainerNumber: String, pickContainerNumber: String, photos: [String!], signedName: String, driverNotes: String): DispatchJob
  failDispatchJob(jobId: ID!, reason: String!, chargeDryRun: Boolean): DispatchJob
  cancelDispatchJob(jobId: ID!, reason: String!): DispatchJob
  setContainerStatus(containerId: ID!, status: String!, note: String): Container
  accrueContainerRentals(accountId: ID): RentalAccrual
`;
var D = "canManageDispatch";
var staffOne = (c, list12) => (r) => r?.id ? c.db[list12].findOne({ where: { id: r.id } }) : null;
var sudoOne2 = (c, list12) => (r) => r?.id ? c.sudo().db[list12].findOne({ where: { id: r.id } }) : null;
async function refundAfter(c, r) {
  for (const id of r?.refunds || []) await runProviderRefund(c, id);
  return r;
}
var dispatchResolvers = {
  Mutation: {
    createServiceRequest: (_, a, c) => runCommand(c, { name: "createServiceRequest", input: a, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => createServiceRequestTx(ctx, a)).then(sudoOne2(c, "ServiceRequest")),
    quoteServiceRequest: (_, a, c) => runCommand(c, { name: "quoteServiceRequest", input: a, permission: D }, (ctx) => quoteServiceRequestTx(ctx, a)).then(staffOne(c, "ServiceRequest")),
    acceptServiceQuote: (_, a, c) => runCommand(c, { name: "acceptServiceQuote", input: a, requireSignIn: true }, (ctx) => acceptServiceQuoteTx(ctx, a)).then(sudoOne2(c, "ServiceRequest")),
    payServiceRequestByCard: async (_, a, c) => {
      const request = await c.sudo().prisma.serviceRequest.findUnique({ where: { id: a.requestId } });
      if (!request) throw new CommandError("Request not found.", "NOT_FOUND");
      await requireRequestAccess(c.sudo().prisma, c.session, request);
      const created = await runCommand(c, { name: "payServiceRequestByCard", input: { requestId: a.requestId }, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => createCardSessionTx(ctx, { serviceRequestId: a.requestId }, String(cleanKey(a.idempotencyKey))));
      const returnPath = typeof a.returnPath === "string" && a.returnPath.startsWith("/") && !a.returnPath.startsWith("//") ? a.returnPath : `/account/pickups/${a.requestId}`;
      const checkout = await startProviderCheckout(c.sudo().prisma, created.session.id, { description: created.description, payerEmail: created.payerEmail, returnPath });
      return { paymentSessionId: checkout.sessionId, url: checkout.url };
    },
    approveServiceRequest: (_, a, c) => runCommand(c, { name: "approveServiceRequest", input: a, permission: D }, (ctx) => approveServiceRequestTx(ctx, a)).then(staffOne(c, "ServiceRequest")),
    declineServiceRequest: (_, a, c) => runCommand(c, { name: "declineServiceRequest", input: a, permission: D }, (ctx) => declineServiceRequestTx(ctx, a)).then((r) => refundAfter(c, r)).then(staffOne(c, "ServiceRequest")),
    cancelServiceRequest: (_, a, c) => runCommand(c, { name: "cancelServiceRequest", input: a, requireSignIn: true }, (ctx) => cancelServiceRequestTx(ctx, a)).then((r) => refundAfter(c, r)).then(sudoOne2(c, "ServiceRequest")),
    scheduleDispatchJob: (_, a, c) => runCommand(c, { name: "scheduleDispatchJob", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: D }, (ctx) => scheduleJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    assignDispatchJob: (_, a, c) => runCommand(c, { name: "assignDispatchJob", input: a, permission: D }, (ctx) => assignJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    startDispatchJob: (_, a, c) => runCommand(c, { name: "startDispatchJob", input: a, permission: [D, "canDriveJobs"] }, (ctx) => startJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    arriveDispatchJob: (_, a, c) => runCommand(c, { name: "arriveDispatchJob", input: a, permission: [D, "canDriveJobs"] }, (ctx) => arriveJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    completeDispatchJob: (_, a, c) => runCommand(c, { name: "completeDispatchJob", input: a, permission: [D, "canDriveJobs"] }, (ctx) => completeJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    failDispatchJob: (_, a, c) => runCommand(c, { name: "failDispatchJob", input: a, permission: [D, "canDriveJobs"] }, (ctx) => failJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    cancelDispatchJob: (_, a, c) => runCommand(c, { name: "cancelDispatchJob", input: a, permission: D }, (ctx) => cancelJobTx(ctx, a)).then(staffOne(c, "DispatchJob")),
    setContainerStatus: (_, a, c) => runCommand(c, { name: "setContainerStatus", input: a, permission: D }, (ctx) => setContainerStatusTx(ctx, a)).then(staffOne(c, "Container")),
    accrueContainerRentals: (_, a, c) => runCommand(c, { name: "accrueContainerRentals", input: a, permission: [D, "canManageFinance"] }, (ctx) => accrueRentalsTx(ctx, a))
  }
};

// features/keystone/commands/compliance.ts
var import_node_crypto10 = require("node:crypto");
init_access();
init_command();
init_domain();

// features/recycling/csv.ts
function csvCell(value) {
  if (value === null || value === void 0) return '""';
  let text7 = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(text7) && !/^-?\d+(\.\d+)?$/.test(text7)) text7 = `'${text7}`;
  return `"${text7.replace(/"/g, '""')}"`;
}
function toCsv(header, rows) {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
function parseCsv(input) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const text7 = input.replace(/^\uFEFF/, "");
  for (let i = 0; i < text7.length; i++) {
    const ch = text7[i];
    if (quoted) {
      if (ch === '"') {
        if (text7[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text7[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}
function parseCsvObjects(input) {
  const [header, ...rows] = parseCsv(input);
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return rows.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

// features/keystone/commands/compliance.ts
function dayBounds(date, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) refuse("Use a date like 2026-11-20.");
  const [y, m, d] = date.split("-").map(Number);
  const offsetAt = (utc) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(utc));
    const get = (t) => Number(parts.find((p) => p.type === t)?.value);
    return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - utc;
  };
  const local2 = (day2) => {
    const guess = Date.UTC(y, m - 1, day2);
    return new Date(guess - offsetAt(guess - offsetAt(guess)));
  };
  return { start: local2(d), end: local2(d + 1) };
}
var DAILY_REPORT_COLUMNS = [
  "ticket_number",
  "completed_at",
  "seller_last_name",
  "seller_first_name",
  "date_of_birth",
  "address",
  "id_type",
  "id_number",
  "id_issuer",
  "id_expires",
  "vehicle_plate",
  "vehicle_plate_region",
  "vehicle_description",
  "material",
  "net_weight",
  "pay_weight",
  "unit",
  "unit_price",
  "amount",
  "payment_methods",
  "operator"
];
async function buildDailyReportRows(tx, yardId, date) {
  const yard = await tx.yard.findUnique({ where: { id: yardId } });
  if (!yard) refuse("Yard not found.");
  const { profile } = await yardRules(tx, yardId);
  const omitPrice = Boolean(profile.reportOmitsPrice);
  const { start, end } = dayBounds(date, yard.timezone || "America/New_York");
  const tickets = await tx.scaleTicket.findMany({
    where: { yardId, direction: "inbound", status: { in: ["completed", "settled"] }, completedAt: { gte: start, lt: end }, isAdjustment: false, sellerId: { not: null } },
    include: { seller: { include: { identityDocuments: { where: { isCurrent: true }, orderBy: { createdAt: "desc" }, take: 1 } } }, lines: { orderBy: { sortOrder: "asc" } }, payouts: true, completedBy: true },
    orderBy: { number: "asc" }
  });
  const rows = [];
  for (const t of tickets) {
    const s = t.seller;
    const id = s?.identityDocuments?.[0];
    const address = [s?.addressLine1, s?.addressLine2, s?.city, s?.region, s?.postalCode].filter(Boolean).join(", ");
    const methods = [...new Set((t.payouts || []).map((p) => (p.allowedMethods || []).join("/")))].join("; ");
    for (const l of t.lines) {
      rows.push([
        `${yard.code}-I-${String(t.number).padStart(6, "0")}`,
        t.completedAt,
        s?.lastName,
        s?.firstName,
        s?.dateOfBirth ? new Date(s.dateOfBirth).toISOString().slice(0, 10) : "",
        address,
        id?.kind || "",
        id?.number || "",
        id?.issuer || "",
        id?.expiresOn ? new Date(id.expiresOn).toISOString().slice(0, 10) : "",
        t.vehiclePlate,
        t.vehiclePlateRegion,
        t.vehicleDescription,
        l.materialName,
        String(l.netWeight),
        String(l.payWeight),
        l.unit,
        omitPrice ? "" : String(l.unitPrice ?? ""),
        omitPrice ? "" : (l.amountCents / 100).toFixed(2),
        methods,
        t.completedBy?.name || ""
      ]);
    }
  }
  return { rows, ticketCount: tickets.length, omitPrice };
}
async function generateDailyReportTx(ctx, input) {
  requireYard(ctx.session, input.yardId);
  const existing = await ctx.tx.complianceReport.findFirst({ where: { yardId: input.yardId, reportDate: input.reportDate } });
  if (existing?.status === "submitted") refuse("This report was already submitted; it cannot be generated again.");
  const { rows, ticketCount } = await buildDailyReportRows(ctx.tx, input.yardId, input.reportDate);
  const csv = toCsv([...DAILY_REPORT_COLUMNS], rows);
  const fileHash = (0, import_node_crypto10.createHash)("sha256").update(csv).digest("hex");
  const data = { csv, fileHash, ticketCount, generatedById: ctx.actorId, status: "generated" };
  const report = existing ? await ctx.tx.complianceReport.update({ where: { id: existing.id }, data }) : await ctx.tx.complianceReport.create({ data: { yardId: input.yardId, reportDate: input.reportDate, ...data } });
  await ctx.audit({ eventType: "compliance_report.generated", aggregateType: "ComplianceReport", aggregateId: report.id, yardId: input.yardId, after: { reportDate: input.reportDate, ticketCount, fileHash } });
  return report;
}
async function markReportSubmittedTx(ctx, input) {
  const report = await ctx.tx.complianceReport.findUnique({ where: { id: input.reportId } });
  if (!report) refuse("Report not found.");
  requireYard(ctx.session, report.yardId);
  await compareAndSet(ctx.tx, "complianceReport", report.id, "generated", { status: "submitted", submittedAt: ctx.now, submittedById: ctx.actorId, submissionNote: input.note || "" }, "This report was already submitted.");
  await ctx.audit({ eventType: "compliance_report.submitted", aggregateType: "ComplianceReport", aggregateId: report.id, yardId: report.yardId, after: { fileHash: report.fileHash } });
  return ctx.tx.complianceReport.findUnique({ where: { id: report.id } });
}
async function importDoNotBuyTx(ctx, input) {
  const rows = parseCsvObjects(String(input.csv || ""));
  if (!rows.length) refuse("The file has no rows.");
  if (rows.length > 5e3) refuse("Import at most 5,000 rows at a time.");
  const sources = ["yard", "court", "state_list", "law_enforcement"];
  let created = 0;
  let skipped = 0;
  const errors = [];
  for (const [i, r] of rows.entries()) {
    const first = r.first_name || r.firstname || "";
    const last = r.last_name || r.lastname || "";
    const idNumber = r.id_number || r.id || "";
    const plate = r.plate || r.vehicle_plate || "";
    if (!(last && (r.date_of_birth || idNumber)) && !plate && !idNumber) {
      errors.push(`Row ${i + 2}: needs a name with date of birth, an ID number or a plate.`);
      continue;
    }
    const dob = r.date_of_birth ? /* @__PURE__ */ new Date(`${r.date_of_birth}T00:00:00Z`) : null;
    if (dob && Number.isNaN(dob.getTime())) {
      errors.push(`Row ${i + 2}: date of birth is not a date.`);
      continue;
    }
    const expires = r.expires_on ? /* @__PURE__ */ new Date(`${r.expires_on}T00:00:00Z`) : null;
    const nameNormalized = normalizeName(first, last);
    const idNumberNormalized = normalizeId(idNumber);
    const plateNormalized = normalizeId(plate);
    const dup = await ctx.tx.doNotBuyEntry.findFirst({ where: { isActive: true, nameNormalized, idNumberNormalized, plateNormalized } });
    if (dup) {
      skipped++;
      continue;
    }
    const source = sources.includes(r.source) ? r.source : sources.includes(String(input.source)) ? input.source : "state_list";
    await ctx.tx.doNotBuyEntry.create({ data: { firstName: first, lastName: last, nameNormalized, dateOfBirth: dob, idNumber, idNumberNormalized, plate, plateNormalized, source, reason: r.reason || "Imported list", expiresOn: expires && !Number.isNaN(expires.getTime()) ? expires : null, isActive: true, addedById: ctx.actorId } });
    created++;
  }
  await ctx.audit({ eventType: "do_not_buy.imported", aggregateType: "DoNotBuyEntry", aggregateId: "import", after: { created, skipped, errors: errors.length } });
  return { created, skipped, errors: errors.slice(0, 50) };
}
async function matchingTheftAlerts(tx, materialId, now = /* @__PURE__ */ new Date()) {
  const material = await tx.material.findUnique({ where: { id: materialId } });
  if (!material) return [];
  const alerts = await tx.theftAlert.findMany({ where: { isActive: true, OR: [{ expiresOn: null }, { expiresOn: { gt: now } }] }, include: { materials: { select: { id: true } } }, orderBy: { reportedOn: "desc" }, take: 200 });
  const name = material.name.toLowerCase();
  return alerts.filter((a) => a.materials.some((m) => m.id === materialId) || String(a.keywords || "").split(",").map((k) => k.trim().toLowerCase()).filter(Boolean).some((k) => name.includes(k)));
}
async function policeLookup(tx, session, input) {
  const where = { direction: "inbound", status: { in: ["completed", "settled", "voided"] } };
  if (!seesAllYards(session)) where.yardId = { in: sessionYardIds(session) };
  if (input.yardId) where.yardId = seesAllYards(session) || sessionYardIds(session).includes(input.yardId) ? input.yardId : "__none__";
  const and = [];
  if (input.name?.trim()) {
    const parts = input.name.trim().split(/\s+/);
    and.push({ seller: { AND: parts.map((p) => ({ OR: [{ firstName: { contains: p, mode: "insensitive" } }, { lastName: { contains: p, mode: "insensitive" } }] })) } });
  }
  if (input.idNumber?.trim()) and.push({ seller: { identityDocuments: { some: { numberNormalized: normalizeId(input.idNumber) } } } });
  if (input.plate?.trim()) and.push({ vehiclePlate: { contains: normalizeId(input.plate), mode: "insensitive" } });
  if (input.materialId) and.push({ lines: { some: { materialId: input.materialId } } });
  if (input.from || input.to) and.push({ completedAt: { ...input.from ? { gte: new Date(input.from) } : {}, ...input.to ? { lt: new Date(input.to) } : {} } });
  if (!and.length) refuse("Search by at least one of name, ID number, plate, material or dates.");
  where.AND = and;
  return tx.scaleTicket.findMany({ where, orderBy: { completedAt: "desc" }, take: 200, select: { id: true } });
}
var complianceTypeDefs = `
  type DoNotBuyImportResult { created: Int!, skipped: Int!, errors: [String!]! }
`;
var complianceMutationDefs = `
  generateComplianceReport(yardId: ID!, reportDate: String!): ComplianceReport
  markComplianceReportSubmitted(reportId: ID!, note: String): ComplianceReport
  importDoNotBuyList(csv: String!, source: String): DoNotBuyImportResult
`;
var complianceQueryDefs = `
  theftAlertsForMaterial(materialId: ID!): [TheftAlert!]
  policeLookup(name: String, idNumber: String, plate: String, materialId: ID, from: String, to: String, yardId: ID): [ScaleTicket!]
  complianceReportCsv(reportId: ID!): String
`;
var C = "canManageCompliance";
var complianceResolvers = {
  Mutation: {
    generateComplianceReport: (_, a, c) => runCommand(c, { name: "generateComplianceReport", input: a, permission: C }, (ctx) => generateDailyReportTx(ctx, a)).then((r) => c.db.ComplianceReport.findOne({ where: { id: r.id } })),
    markComplianceReportSubmitted: (_, a, c) => runCommand(c, { name: "markComplianceReportSubmitted", input: a, permission: C }, (ctx) => markReportSubmittedTx(ctx, a)).then((r) => c.db.ComplianceReport.findOne({ where: { id: r.id } })),
    importDoNotBuyList: (_, a, c) => runCommand(c, { name: "importDoNotBuyList", input: { size: String(a.csv || "").length, source: a.source }, permission: C }, (ctx) => importDoNotBuyTx(ctx, a))
  },
  Query: {
    theftAlertsForMaterial: async (_, a, c) => {
      if (!hasFlag(c.session, "canManageTickets") && !hasFlag(c.session, C)) return [];
      const alerts = await matchingTheftAlerts(c.sudo().prisma, a.materialId);
      return c.db.TheftAlert.findMany({ where: { id: { in: alerts.map((x) => x.id) } } });
    },
    policeLookup: async (_, a, c) => {
      if (!hasFlag(c.session, C)) throw new CommandError("You cannot search tickets this way.", "FORBIDDEN");
      const ids = await policeLookup(c.sudo().prisma, c.session, a);
      return c.db.ScaleTicket.findMany({ where: { id: { in: ids.map((t) => t.id) } }, orderBy: { completedAt: "desc" } });
    },
    complianceReportCsv: async (_, a, c) => {
      if (!hasFlag(c.session, C)) throw new CommandError("Report not found.", "NOT_FOUND");
      const report = await c.sudo().prisma.complianceReport.findUnique({ where: { id: a.reportId } });
      if (!report) throw new CommandError("Report not found.", "NOT_FOUND");
      requireYard(c.session, report.yardId);
      return report.csv;
    }
  }
};

// features/keystone/commands/nonprofits.ts
init_command();
init_domain();
async function updateNonprofitProfileTx(ctx, input) {
  await requireAccountRole(ctx.tx, ctx.session, input.accountId, ["admin"], "canManageAccounts");
  const account = await ctx.tx.account.findUnique({ where: { id: input.accountId } });
  if (!account?.isNonprofit) refuse("This account is not a nonprofit.");
  const site = String(input.nonprofitWebsite || "").trim();
  if (site && !/^https:\/\/[^\s]+$/i.test(site)) refuse("The website must start with https://");
  const data = {};
  if (input.nonprofitSummary !== void 0) data.nonprofitSummary = String(input.nonprofitSummary || "").slice(0, 4e3);
  if (input.nonprofitWebsite !== void 0) data.nonprofitWebsite = site;
  if (input.isPublicNonprofit !== void 0 && input.isPublicNonprofit !== null) data.isPublicNonprofit = input.isPublicNonprofit;
  await ctx.tx.account.update({ where: { id: account.id }, data });
  await ctx.audit({ eventType: "nonprofit.updated", aggregateType: "Account", aggregateId: account.id, after: data });
  return ctx.tx.account.findUnique({ where: { id: account.id } });
}
async function upsertCampaignTx(ctx, input) {
  await requireAccountRole(ctx.tx, ctx.session, input.accountId, ["admin", "member"], "canManageAccounts");
  const account = await ctx.tx.account.findUnique({ where: { id: input.accountId } });
  if (!account?.isNonprofit) refuse("Only a nonprofit runs campaigns.");
  const name = String(input.name || "").trim();
  if (name.length < 3) refuse("Name the campaign.");
  const starts = input.startsOn ? new Date(input.startsOn) : null;
  const ends = input.endsOn ? new Date(input.endsOn) : null;
  if (starts && ends && ends <= starts) refuse("The end date must be after the start.");
  const status2 = input.status || "active";
  if (!["draft", "active", "ended"].includes(status2)) refuse("Choose draft, active or ended.");
  const data = {
    name,
    description: String(input.description || ""),
    goalWeight: input.goalWeight ? String(input.goalWeight) : null,
    goalCents: input.goalCents ?? null,
    startsOn: starts,
    endsOn: ends,
    isPublic: input.isPublic ?? true,
    status: status2
  };
  if (input.campaignId) {
    const existing = await ctx.tx.donationCampaign.findUnique({ where: { id: input.campaignId } });
    if (!existing || existing.accountId !== account.id) throw new CommandError("Campaign not found.", "NOT_FOUND");
    return ctx.tx.donationCampaign.update({ where: { id: existing.id }, data });
  }
  let slug = slugify(`${account.slug}-${name}`);
  if (await ctx.tx.donationCampaign.findFirst({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
  const campaign = await ctx.tx.donationCampaign.create({ data: { ...data, slug, accountId: account.id } });
  await ctx.audit({ eventType: "campaign.created", aggregateType: "DonationCampaign", aggregateId: campaign.id, after: { name } });
  return campaign;
}
async function endCampaignTx(ctx, input) {
  const campaign = await ctx.tx.donationCampaign.findUnique({ where: { id: input.campaignId } });
  if (!campaign) refuse("Campaign not found.");
  await requireAccountRole(ctx.tx, ctx.session, campaign.accountId, ["admin", "member"], "canManageAccounts");
  await compareAndSet(ctx.tx, "donationCampaign", campaign.id, ["draft", "active"], { status: "ended", endsOn: campaign.endsOn || ctx.now });
  return ctx.tx.donationCampaign.findUnique({ where: { id: campaign.id } });
}
async function donationReceipt(tx, donationId) {
  const d = await tx.donation.findUnique({
    where: { id: donationId },
    include: { seller: true, account: true, campaign: true, ticket: { include: { yard: true, lines: { orderBy: { sortOrder: "asc" } } } } }
  });
  if (!d || !d.receiptNumber) return null;
  const settings = await businessSettings(tx);
  const goods = d.kind === "goods_donation";
  const nonprofit2 = goods ? { legalName: settings.legalName || settings.name, ein: settings.ein || "" } : { legalName: d.account?.legalName || d.account?.name || "", ein: d.account?.ein || "" };
  const items = (d.ticket?.lines || []).map((l) => ({ material: l.materialName, weight: String(l.payWeight), unit: l.unit, quantity: l.quantity }));
  return {
    id: d.id,
    receiptNumber: d.receiptNumber,
    issuedAt: d.receiptIssuedAt,
    status: d.status,
    kind: d.kind,
    donorName: d.seller ? `${d.seller.firstName} ${d.seller.lastName}`.trim() : "",
    date: d.ticket?.completedAt || d.createdAt,
    yardName: d.ticket?.yard?.name || "",
    nonprofitLegalName: nonprofit2.legalName,
    nonprofitEin: nonprofit2.ein,
    campaignName: d.campaign?.name || null,
    items,
    amountCreditedCents: goods ? null : d.amountCents,
    goodsOrServicesProvided: d.goodsOrServicesProvided,
    statement: d.goodsOrServicesProvided ? "Goods or services were provided in return for this donation." : goods ? `No goods or services were provided in return for this donation. ${nonprofit2.legalName} does not state a value for donated goods; the donor determines the value of their gift.` : "No goods or services were provided in return for this donation."
  };
}
var nonprofitTypeDefs = `
  type DonationReceiptItem { material: String, weight: String, unit: String, quantity: Int }
  type DonationReceipt {
    id: ID!, receiptNumber: String!, issuedAt: DateTime, status: String!, kind: String!, donorName: String, date: DateTime, yardName: String,
    nonprofitLegalName: String, nonprofitEin: String, campaignName: String, items: [DonationReceiptItem!]!, amountCreditedCents: Int,
    goodsOrServicesProvided: Boolean!, statement: String!
  }
`;
var nonprofitMutationDefs = `
  updateNonprofitProfile(accountId: ID!, nonprofitSummary: String, nonprofitWebsite: String, isPublicNonprofit: Boolean): Account
  upsertCampaign(accountId: ID!, campaignId: ID, name: String!, description: String, goalWeight: String, goalCents: Int, startsOn: String, endsOn: String, isPublic: Boolean, status: String): DonationCampaign
  endCampaign(campaignId: ID!): DonationCampaign
`;
var sudoOne3 = (c, list12) => (r) => r?.id ? c.sudo().db[list12].findOne({ where: { id: r.id } }) : null;
var nonprofitResolvers = {
  Mutation: {
    updateNonprofitProfile: (_, a, c) => runCommand(c, { name: "updateNonprofitProfile", input: a, requireSignIn: true }, (ctx) => updateNonprofitProfileTx(ctx, a)).then(sudoOne3(c, "Account")),
    upsertCampaign: (_, a, c) => runCommand(c, { name: "upsertCampaign", input: a, requireSignIn: true }, (ctx) => upsertCampaignTx(ctx, a)).then(sudoOne3(c, "DonationCampaign")),
    endCampaign: (_, a, c) => runCommand(c, { name: "endCampaign", input: a, requireSignIn: true }, (ctx) => endCampaignTx(ctx, a)).then(sudoOne3(c, "DonationCampaign"))
  }
};

// features/keystone/commands/sales.ts
var import_decimal9 = require("decimal.js");
init_access();
init_command();
init_inventory();
init_sales();
init_domain();
init_staff_boards();
init_ticketMath();
var TRADER = "canManageSales";
async function buyerAccountFor(tx, session, accountId) {
  const account = await tx.account.findUnique({ where: { id: accountId } });
  if (!account || !account.isBuyer) refuse("This is not an approved buyer account.");
  if (hasFlag(session, TRADER)) return account;
  if (!session?.itemId) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
  const contact = await tx.accountContact.findFirst({ where: { accountId, userId: session.itemId, status: "active" } });
  if (!contact) throw new CommandError("Account not found.", "NOT_FOUND");
  if (account.status !== "active") refuse("This account is suspended and cannot make offers.");
  return account;
}
function closedByDate(listing, now) {
  return listing.closesAt && new Date(listing.closesAt) <= now;
}
var LISTING_FORMS = ["bale", "loose", "box", "gaylord", "drum", "pallet", "bundle"];
var LISTING_UNITS = ["lb", "cwt", "net_ton", "gross_ton", "kg", "metric_tonne", "each"];
async function draftListingTx(ctx, input) {
  const { tx } = ctx;
  const yard = await tx.yard.findUnique({ where: { id: input.yardId } });
  if (!yard) refuse("Yard not found.");
  requireYard(ctx.session, yard.id);
  const material = await tx.material.findUnique({ where: { id: input.materialId } });
  if (!material || !material.isActive) refuse("Material not found.");
  const title = String(input.title || "").trim().slice(0, 160);
  if (title.length < 3) refuse("Give the listing a title.");
  const form2 = input.form || "loose";
  if (!LISTING_FORMS.includes(form2)) refuse("Choose the form the material is in.");
  const unit = input.unit || material.defaultUnit || "lb";
  if (!LISTING_UNITS.includes(unit)) refuse("Choose the price unit.");
  const estimated = dec(input.estimatedWeight);
  if (!estimated.gt(0)) refuse("Enter the estimated weight.");
  const ask = input.askUnitPrice === void 0 || input.askUnitPrice === null || input.askUnitPrice === "" ? null : dec(input.askUnitPrice);
  if (ask && !ask.gt(0)) refuse("Enter an asking price above zero.");
  if (input.buyNow && !ask) refuse("A buy-now listing needs an asking price.");
  if (!input.buyNow && input.allowOffers === false) refuse("Allow offers or set a buy-now price.");
  const minimum = input.minimumWeight ? dec(input.minimumWeight) : null;
  if (minimum && (minimum.isNegative() || minimum.gt(estimated))) refuse("The minimum cannot be more than the estimated weight.");
  const terms = input.terms || "fob_yard";
  if (!["fob_yard", "delivered"].includes(terms)) refuse("Choose FOB yard or delivered.");
  let closesAt = input.closesAt ? new Date(input.closesAt) : null;
  if (closesAt && !Number.isNaN(closesAt.getTime()) && /^\d{4}-\d{2}-\d{2}$/.test(String(input.closesAt))) {
    const zone = yard.timezone || "America/New_York";
    closesAt = new Date(startOfLocalDay(new Date(closesAt.getTime() + 38 * 36e5), zone).getTime() - 1e3);
  }
  if (closesAt && (Number.isNaN(closesAt.getTime()) || closesAt <= ctx.now)) refuse("The closing date must be in the future.");
  const unitIds = Array.from(new Set(input.unitIds || []));
  if (unitIds.length) {
    const units = await tx.inventoryUnit.findMany({ where: { id: { in: unitIds } } });
    if (units.length !== unitIds.length || units.some((u) => u.yardId !== yard.id || u.materialId !== material.id || u.status !== "available" || u.listingId)) refuse("Every unit must be an available, unlisted tag of this material at this yard.");
  }
  const listing = await tx.listing.create({
    data: {
      yardId: yard.id,
      materialId: material.id,
      title,
      description: String(input.description || "").slice(0, 4e3),
      form: form2,
      estimatedWeight: estimated.toFixed(2),
      availableWeight: "0",
      askUnitPrice: ask ? ask.toFixed(5) : null,
      unit,
      allowOffers: input.allowOffers ?? true,
      buyNow: Boolean(input.buyNow),
      minimumWeight: minimum ? minimum.toFixed(2) : null,
      terms,
      closesAt,
      status: "draft",
      ...unitIds.length ? { units: { connect: unitIds.map((id) => ({ id })) } } : {}
    }
  });
  await ctx.audit({ eventType: "listing.drafted", aggregateType: "Listing", aggregateId: listing.id, yardId: yard.id, after: { title, materialId: material.id, estimatedWeight: estimated.toFixed(2), askUnitPrice: listing.askUnitPrice } });
  return listing;
}
async function setListingStatusTx(ctx, input) {
  const listing = await lockRow(ctx.tx, "Listing", input.listingId);
  if (!listing) refuse("Listing not found.");
  const from = { open: ["draft", "paused"], paused: ["open"], closed: ["open", "paused", "draft", "sold_out"] };
  if (!from[input.status]) refuse("Choose open, paused or closed.");
  const data = { status: input.status };
  if (input.status === "open" && listing.status === "draft") {
    const est = listing.estimatedWeight === null ? null : new import_decimal9.Decimal(String(listing.estimatedWeight));
    const units = await ctx.tx.inventoryUnit.aggregate({ where: { listingId: listing.id, status: "available" }, _sum: { weight: true } });
    const weight2 = units._sum.weight ? new import_decimal9.Decimal(String(units._sum.weight)) : est;
    if (!weight2 || !weight2.gt(0)) refuse("Give the listing an estimated weight or attach tagged units.");
    data.availableWeight = weight2.toFixed(2);
  }
  await compareAndSet(ctx.tx, "listing", listing.id, from[input.status], data, `A ${listing.status} listing cannot become ${input.status}.`);
  await ctx.audit({ eventType: `listing.${input.status}`, aggregateType: "Listing", aggregateId: listing.id, before: { status: listing.status } });
  return ctx.tx.listing.findUnique({ where: { id: listing.id } });
}
async function submitOfferTx(ctx, input) {
  const { tx, now } = ctx;
  const account = await buyerAccountFor(tx, ctx.session, input.accountId);
  const listing = await lockRow(tx, "Listing", input.listingId);
  if (!listing || listing.status !== "open" || closedByDate(listing, now)) refuse("This listing is not open.");
  const weight2 = dec(input.weight);
  if (!weight2.gt(0)) refuse("Enter the weight you want.");
  if (listing.minimumWeight !== null && weight2.lt(String(listing.minimumWeight))) refuse(`The minimum is ${listing.minimumWeight}.`);
  if (weight2.gt(String(listing.availableWeight))) refuse(`Only ${listing.availableWeight} is available.`);
  let price2;
  if (input.buyNow) {
    if (!listing.buyNow || listing.askUnitPrice === null) refuse("This listing has no buy-now price.");
    price2 = new import_decimal9.Decimal(String(listing.askUnitPrice));
  } else {
    if (!listing.allowOffers) refuse("This listing does not take offers.");
    if (input.unitPrice === void 0 || input.unitPrice === null || input.unitPrice === "") refuse("Enter your price.");
    price2 = dec(input.unitPrice);
    if (!price2.gt(0)) refuse("Enter a price above zero.");
  }
  const offer = await tx.offer.create({
    data: {
      listingId: listing.id,
      accountId: account.id,
      contactId: ctx.actorId,
      weight: weight2.toFixed(2),
      unitPrice: price2.toFixed(5),
      unit: listing.unit,
      pickupFrom: input.pickupFrom ? new Date(input.pickupFrom) : null,
      pickupTo: input.pickupTo ? new Date(input.pickupTo) : null,
      message: input.message || "",
      status: "submitted",
      expiresAt: new Date(now.getTime() + 7 * 864e5)
    }
  });
  await ctx.audit({ eventType: "offer.submitted", aggregateType: "Offer", aggregateId: offer.id, after: { weight: weight2.toFixed(2), unitPrice: price2.toFixed(5), buyNow: Boolean(input.buyNow) } });
  if (input.buyNow) return acceptOfferInner(ctx, offer.id, null);
  return offer;
}
async function acceptOfferInner(ctx, offerId, expected) {
  const { tx, now } = ctx;
  const offer = await lockRow(tx, "Offer", offerId);
  if (!offer) refuse("Offer not found.");
  if (offer.expiresAt && new Date(offer.expiresAt) <= now && ["submitted", "countered"].includes(offer.status)) {
    await tx.offer.updateMany({ where: { id: offer.id, status: offer.status }, data: { status: "expired" } });
    refuse("This offer has expired.");
  }
  const fromStatus = expected || offer.status;
  if (!["submitted", "countered"].includes(fromStatus) || offer.status !== fromStatus) refuse(`This offer is ${offer.status}.`);
  const listing = await lockRow(tx, "Listing", offer.listing);
  if (!listing || listing.status !== "open") refuse("The listing is no longer open.");
  const useCounter = offer.status === "countered";
  const weight2 = new import_decimal9.Decimal(String(useCounter && offer.counterWeight !== null ? offer.counterWeight : offer.weight));
  const price2 = new import_decimal9.Decimal(String(useCounter && offer.counterUnitPrice !== null ? offer.counterUnitPrice : offer.unitPrice));
  const availableWeight = new import_decimal9.Decimal(String(listing.availableWeight));
  if (weight2.gt(availableWeight)) refuse(`Only ${availableWeight.toFixed(2)} is left on this listing.`);
  const remaining = availableWeight.minus(weight2);
  await tx.listing.update({ where: { id: listing.id }, data: { availableWeight: remaining.toFixed(2), ...remaining.isZero() ? { status: "sold_out" } : {} } });
  const account = await tx.account.findUnique({ where: { id: offer.account } });
  const material = await tx.material.findUnique({ where: { id: listing.material } });
  const number = await ctx.sequence("business", "sales_order");
  const order = await tx.salesOrder.create({
    data: {
      number,
      yardId: listing.yard,
      accountId: account.id,
      status: "draft",
      terms: listing.terms,
      paymentTerms: account.paymentTerms === "prepay" ? "prepay" : "net",
      netDays: account.netDays,
      weightBasis: account.weightBasis,
      shipWindowStart: offer.pickupFrom,
      shipWindowEnd: offer.pickupTo,
      notes: offer.message || "",
      lines: { create: [{ materialId: listing.material, materialName: material?.name || listing.title, weight: weight2.toFixed(2), unit: listing.unit, unitPrice: price2.toFixed(5), listingId: listing.id }] }
    }
  });
  await compareAndSet(tx, "offer", offer.id, fromStatus, { status: "accepted", decidedById: ctx.actorId, salesOrderId: order.id });
  await confirmOrderInner(ctx, order.id);
  await ctx.audit({ eventType: "offer.accepted", aggregateType: "Offer", aggregateId: offer.id, after: { salesOrderId: order.id, weight: weight2.toFixed(2), unitPrice: price2.toFixed(5) } });
  return tx.offer.findUnique({ where: { id: offer.id } });
}
async function decideOfferTx(ctx, input) {
  const offer = await ctx.tx.offer.findUnique({ where: { id: input.offerId } });
  if (!offer) refuse("Offer not found.");
  if (input.decision === "accept") return acceptOfferInner(ctx, offer.id, "submitted");
  if (input.decision === "decline") {
    const reason = String(input.reason || "").trim();
    if (reason.length < 3) refuse("Give the buyer a reason.");
    await compareAndSet(ctx.tx, "offer", offer.id, "submitted", { status: "declined", decisionReason: reason, decidedById: ctx.actorId });
  } else if (input.decision === "counter") {
    if (!input.counterUnitPrice && !input.counterWeight) refuse("Counter with a price or a weight.");
    await compareAndSet(ctx.tx, "offer", offer.id, "submitted", {
      status: "countered",
      decidedById: ctx.actorId,
      counterMessage: input.counterMessage || "",
      counterUnitPrice: input.counterUnitPrice ? dec(input.counterUnitPrice).toFixed(5) : offer.unitPrice,
      counterWeight: input.counterWeight ? dec(input.counterWeight).toFixed(2) : offer.weight,
      expiresAt: new Date(ctx.now.getTime() + 7 * 864e5)
    });
  } else refuse("Choose accept, counter or decline.");
  await ctx.audit({ eventType: `offer.${input.decision}`, aggregateType: "Offer", aggregateId: offer.id, reason: input.reason || void 0 });
  return ctx.tx.offer.findUnique({ where: { id: offer.id } });
}
async function respondToOfferTx(ctx, input) {
  const offer = await ctx.tx.offer.findUnique({ where: { id: input.offerId } });
  if (!offer) refuse("Offer not found.");
  await buyerAccountFor(ctx.tx, ctx.session, offer.accountId);
  if (input.response === "accept") {
    if (offer.status !== "countered") refuse("Only a counter offer can be accepted by the buyer.");
    return acceptOfferInner(ctx, offer.id, "countered");
  }
  if (input.response === "decline") await compareAndSet(ctx.tx, "offer", offer.id, "countered", { status: "declined", decisionReason: "Buyer declined the counter" });
  else if (input.response === "withdraw") await compareAndSet(ctx.tx, "offer", offer.id, ["submitted", "countered"], { status: "withdrawn" }, "This offer can no longer be withdrawn.");
  else refuse("Choose accept, decline or withdraw.");
  await ctx.audit({ eventType: `offer.buyer_${input.response}`, aggregateType: "Offer", aggregateId: offer.id });
  return ctx.tx.offer.findUnique({ where: { id: offer.id } });
}
async function createSalesOrderTx(ctx, input) {
  const account = await ctx.tx.account.findUnique({ where: { id: input.accountId } });
  if (!account?.isBuyer) refuse("Choose a buyer account.");
  if (!input.lines?.length) refuse("Add at least one material.");
  const lines = [];
  for (const l of input.lines) {
    const material = await ctx.tx.material.findUnique({ where: { id: l.materialId } });
    if (!material) refuse("Material not found.");
    const w = dec(l.weight);
    if (!w.gt(0)) refuse("Each weight must be above zero.");
    lines.push({ materialId: material.id, materialName: material.name, weight: w.toFixed(2), unit: l.unit || material.defaultUnit, unitPrice: dec(l.unitPrice).toFixed(5), tolerancePercent: l.tolerancePercent ? dec(l.tolerancePercent).toFixed(2) : "5" });
  }
  const number = await ctx.sequence("business", "sales_order");
  const order = await ctx.tx.salesOrder.create({
    data: {
      number,
      yardId: input.yardId,
      accountId: account.id,
      status: "draft",
      paymentTerms: account.paymentTerms === "prepay" ? "prepay" : "net",
      netDays: account.netDays,
      weightBasis: account.weightBasis,
      shipTo: input.shipTo || "",
      buyerReference: input.buyerReference || "",
      shipWindowStart: input.shipWindowStart ? new Date(input.shipWindowStart) : null,
      shipWindowEnd: input.shipWindowEnd ? new Date(input.shipWindowEnd) : null,
      lines: { create: lines }
    }
  });
  await ctx.audit({ eventType: "order.created", aggregateType: "SalesOrder", aggregateId: order.id, after: { number, lines: lines.length } });
  if (input.confirm) await confirmOrderInner(ctx, order.id);
  return order;
}
async function confirmOrderInner(ctx, orderId) {
  const order = await lockRow(ctx.tx, "SalesOrder", orderId);
  if (!order || order.status !== "draft") refuse("Only a draft order can be confirmed.");
  const lines = await ctx.tx.salesOrderLine.findMany({ where: { orderId } });
  for (const line of lines) {
    const weight2 = new import_decimal9.Decimal(String(line.weight));
    await postMovement(ctx.tx, { yardId: order.yard, materialId: line.materialId, kind: "hold", weightDelta: weight2, bucket: "reserved", referenceKey: `order:${orderId}:line:${line.id}:reserve`, actorId: ctx.actorId, reason: `Order ${order.number}` });
    await ctx.tx.salesOrderLine.update({ where: { id: line.id }, data: { reservedWeight: weight2.toFixed(2) } });
  }
  await compareAndSet(ctx.tx, "salesOrder", orderId, "draft", { status: "confirmed" });
  await ctx.audit({ eventType: "order.confirmed", aggregateType: "SalesOrder", aggregateId: orderId });
}
async function confirmSalesOrderTx(ctx, input) {
  await confirmOrderInner(ctx, input.orderId);
  return ctx.tx.salesOrder.findUnique({ where: { id: input.orderId } });
}
async function cancelSalesOrderTx(ctx, input) {
  const reason = String(input.reason || "").trim();
  if (reason.length < 3) refuse("Give a reason.");
  const order = await lockRow(ctx.tx, "SalesOrder", input.orderId);
  if (!order) refuse("Order not found.");
  const lines = await ctx.tx.salesOrderLine.findMany({ where: { orderId: order.id } });
  for (const line of lines) {
    const reserved = new import_decimal9.Decimal(String(line.reservedWeight));
    if (reserved.gt(0)) await postMovement(ctx.tx, { yardId: order.yard, materialId: line.materialId, kind: "release", weightDelta: reserved.negated(), bucket: "reserved", referenceKey: `order:${order.id}:line:${line.id}:cancel`, actorId: ctx.actorId, reason });
    await ctx.tx.salesOrderLine.update({ where: { id: line.id }, data: { reservedWeight: "0" } });
    if (line.listingId) await ctx.tx.$executeRawUnsafe(`UPDATE "Listing" SET "availableWeight" = "availableWeight" + $1::numeric, "status" = CASE WHEN "status" = 'sold_out' THEN 'open' ELSE "status" END WHERE "id" = $2`, String(line.weight), line.listingId);
  }
  await ctx.tx.shipment.updateMany({ where: { orderId: order.id, status: "scheduled" }, data: { status: "cancelled" } });
  await ctx.tx.inventoryUnit.updateMany({ where: { shipment: { orderId: order.id }, status: "allocated" }, data: { status: "available", shipmentId: null } });
  await compareAndSet(ctx.tx, "salesOrder", order.id, ["draft", "confirmed"], { status: "cancelled", cancelReason: reason }, "An order with a loaded shipment cannot be cancelled.");
  await ctx.audit({ eventType: "order.cancelled", aggregateType: "SalesOrder", aggregateId: order.id, reason });
  return ctx.tx.salesOrder.findUnique({ where: { id: order.id } });
}
async function markOrderFulfilledTx(ctx, input) {
  const won = await ctx.tx.salesOrder.updateMany({ where: { id: input.orderId, status: "in_fulfilment" }, data: { status: "fulfilled" } });
  if (won.count !== 1) refuse("Only an order in fulfilment can be marked fulfilled.");
  await maybeCloseOrder(ctx.tx, input.orderId);
  await ctx.audit({ eventType: "order.fulfilled", aggregateType: "SalesOrder", aggregateId: input.orderId });
  return ctx.tx.salesOrder.findUnique({ where: { id: input.orderId } });
}
async function scheduleShipmentTx(ctx, input) {
  const order = await ctx.tx.salesOrder.findUnique({ where: { id: input.orderId } });
  if (!order || !["confirmed", "in_fulfilment"].includes(order.status)) refuse("Confirm the order first.");
  const number = await ctx.sequence("business", "shipment");
  const shipment = await ctx.tx.shipment.create({
    data: {
      orderId: order.id,
      number,
      status: "scheduled",
      carrier: input.carrier || "",
      driverName: input.driverName || "",
      truckPlate: input.truckPlate || "",
      trailerNumber: input.trailerNumber || "",
      sealNumber: input.sealNumber || "",
      bolNumber: `BOL-${String(number).padStart(6, "0")}`,
      scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
      freightCents: Math.max(0, Math.trunc(Number(input.freightCents || 0))),
      shippedWeight: "0"
    }
  });
  for (const unitId of input.unitIds || []) {
    const won = await ctx.tx.inventoryUnit.updateMany({ where: { id: unitId, status: "available", yardId: order.yardId }, data: { status: "allocated", shipmentId: shipment.id } });
    if (won.count !== 1) refuse("A unit is no longer available.");
  }
  await ctx.audit({ eventType: "shipment.scheduled", aggregateType: "Shipment", aggregateId: shipment.id, after: { number, units: input.unitIds?.length || 0 } });
  return shipment;
}
async function cancelShipmentTx(ctx, input) {
  const shipment = await lockRow(ctx.tx, "Shipment", input.shipmentId);
  if (!shipment) refuse("Shipment not found.");
  if (shipment.status === "loading") {
    const open = await ctx.tx.scaleTicket.findFirst({ where: { shipmentId: shipment.id, status: "open" } });
    if (open) refuse("Void the open outbound ticket first.");
  }
  await compareAndSet(ctx.tx, "shipment", shipment.id, ["scheduled", "loading"], { status: "cancelled" }, "A loaded shipment cannot be cancelled.");
  await ctx.tx.inventoryUnit.updateMany({ where: { shipmentId: shipment.id, status: "allocated" }, data: { status: "available", shipmentId: null } });
  await ctx.audit({ eventType: "shipment.cancelled", aggregateType: "Shipment", aggregateId: shipment.id, reason: input.reason });
  return ctx.tx.shipment.findUnique({ where: { id: shipment.id } });
}
async function recordDeliveryTx(ctx, input) {
  const { tx } = ctx;
  const shipment = await lockRow(tx, "Shipment", input.shipmentId);
  if (!shipment) refuse("Shipment not found.");
  if (!["released", "loaded"].includes(shipment.status)) refuse("Only a released shipment can be delivered.");
  const order = await tx.salesOrder.findUnique({ where: { id: shipment.order }, include: { lines: true } });
  const received = input.receivedWeight ? dec(input.receivedWeight) : new import_decimal9.Decimal(String(shipment.shippedWeight));
  await compareAndSet(tx, "shipment", shipment.id, ["released", "loaded"], { status: "delivered", receivedWeight: received.toFixed(2), receivedGradeNote: input.gradeNote || "", deliveredAt: ctx.now });
  const diff = received.minus(String(shipment.shippedWeight));
  let adjustmentCents = 0;
  if (order.weightBasis === "received" && !diff.isZero() && shipment.invoice) {
    const settings = await businessSettings(tx);
    const base = settings.weightUnit === "kg" ? "kg" : "lb";
    const shipped = Array.isArray(shipment.lines) ? shipment.lines : [];
    const total = new import_decimal9.Decimal(String(shipment.shippedWeight));
    const invoice = await lockRow(tx, "Invoice", shipment.invoice);
    for (const s of shipped) {
      const line = order.lines.find((l) => l.materialId === s.materialId);
      if (!line || total.isZero()) continue;
      const share = diff.times(s.weight).div(total);
      const cents = roundCents(share.times(String(line.unitPrice ?? 0)).div(unitFactor(line.unit, base)).times(100));
      if (cents === 0) continue;
      adjustmentCents += cents;
      await tx.invoiceLine.create({ data: { invoiceId: invoice.id, description: `Received weight adjustment, ${line.materialName}`, materialId: line.materialId, weight: share.toFixed(2), unit: line.unit, unitPrice: String(line.unitPrice ?? 0), amountCents: cents, kind: "adjustment" } });
    }
    if (adjustmentCents) {
      const total2 = invoice.totalCents + adjustmentCents;
      if (total2 < invoice.paidCents) refuse("The adjustment is more than the unpaid balance; record a claim and refund instead.");
      await tx.invoice.update({ where: { id: invoice.id }, data: { subtotalCents: invoice.subtotalCents + adjustmentCents, totalCents: total2, status: total2 === invoice.paidCents ? "paid" : invoice.paidCents > 0 ? "partially_paid" : invoice.status === "paid" ? "partially_paid" : invoice.status } });
    }
  }
  await compareAndSet(tx, "shipment", shipment.id, "delivered", { status: "reconciled" });
  await maybeFulfilOrder(tx, order.id);
  await maybeCloseOrder(tx, order.id);
  await ctx.audit({ eventType: "shipment.delivered", aggregateType: "Shipment", aggregateId: shipment.id, after: { receivedWeight: received.toFixed(2), adjustmentCents } });
  return tx.shipment.findUnique({ where: { id: shipment.id } });
}
async function fileClaimTx(ctx, input) {
  const shipment = await ctx.tx.shipment.findUnique({ where: { id: input.shipmentId }, include: { order: true } });
  if (!shipment?.order) refuse("Shipment not found.");
  await buyerAccountFor(ctx.tx, ctx.session, shipment.order.accountId);
  if (!["released", "delivered", "reconciled"].includes(shipment.status)) refuse("A claim is filed on a shipped load.");
  const amount = Math.trunc(Number(input.claimedCents));
  if (!Number.isSafeInteger(amount) || amount <= 0) refuse("Enter the amount claimed.");
  const claim = await ctx.tx.claim.create({ data: { shipmentId: shipment.id, accountId: shipment.order.accountId, openedById: ctx.actorId, kind: input.kind || "other", description: String(input.description || ""), photos: input.photos || [], claimedCents: amount, status: "open" } });
  await ctx.audit({ eventType: "claim.filed", aggregateType: "Claim", aggregateId: claim.id, after: { amount } });
  return claim;
}
async function decideClaimTx(ctx, input) {
  const { tx } = ctx;
  const claim = await lockRow(tx, "Claim", input.claimId);
  if (!claim) refuse("Claim not found.");
  if (claim.status !== "open") refuse(`This claim is ${claim.status}.`);
  const reason = String(input.reason || "").trim();
  if (input.decision === "reject") {
    if (reason.length < 3) refuse("Give the buyer a reason.");
    await compareAndSet(tx, "claim", claim.id, "open", { status: "rejected", decisionReason: reason, decidedById: ctx.actorId, decidedAt: ctx.now });
    await ctx.audit({ eventType: "claim.rejected", aggregateType: "Claim", aggregateId: claim.id, reason });
    return { claim: await tx.claim.findUnique({ where: { id: claim.id } }), refund: null };
  }
  const credit = Math.trunc(Number(input.creditCents ?? claim.claimedCents));
  if (!Number.isSafeInteger(credit) || credit <= 0) refuse("Enter the credit amount.");
  const shipment = await tx.shipment.findUnique({ where: { id: claim.shipment } });
  const invoice = shipment?.invoiceId ? await lockRow(tx, "Invoice", shipment.invoiceId) : null;
  if (!invoice) refuse("This shipment has no invoice to credit.");
  const unpaid = invoice.totalCents - invoice.paidCents;
  const creditOnInvoice = Math.min(credit, Math.max(0, unpaid));
  const refundCents = credit - creditOnInvoice;
  if (creditOnInvoice > 0) {
    await tx.invoiceLine.create({ data: { invoiceId: invoice.id, description: `Claim credit (${claim.kind})`, amountCents: -creditOnInvoice, kind: "credit", claimId: claim.id } });
    const total = invoice.totalCents - creditOnInvoice;
    await tx.invoice.update({ where: { id: invoice.id }, data: { subtotalCents: invoice.subtotalCents - creditOnInvoice, totalCents: total, status: invoice.paidCents >= total ? "paid" : invoice.status } });
  }
  let refund = null;
  if (refundCents > 0) {
    const payment = await tx.payment.findFirst({ where: { invoiceId: invoice.id, status: "succeeded" }, orderBy: { amountCents: "desc" } });
    if (!payment) refuse("Nothing was paid on this invoice to refund.");
    refund = { paymentId: payment.id, amountCents: refundCents };
  }
  await compareAndSet(tx, "claim", claim.id, "open", { status: "accepted", creditCents: credit, decisionReason: reason, decidedById: ctx.actorId, decidedAt: ctx.now });
  await ctx.audit({ eventType: "claim.accepted", aggregateType: "Claim", aggregateId: claim.id, after: { creditOnInvoice, refundCents } });
  if (shipment?.orderId) await maybeCloseOrder(tx, shipment.orderId);
  return { claim: await tx.claim.findUnique({ where: { id: claim.id } }), refund };
}
async function withdrawClaimTx(ctx, input) {
  const claim = await ctx.tx.claim.findUnique({ where: { id: input.claimId } });
  if (!claim) refuse("Claim not found.");
  await buyerAccountFor(ctx.tx, ctx.session, claim.accountId);
  await compareAndSet(ctx.tx, "claim", claim.id, "open", { status: "withdrawn" });
  return ctx.tx.claim.findUnique({ where: { id: claim.id } });
}
var salesTypeDefs = `
  input SalesOrderLineInput { materialId: ID!, weight: String!, unitPrice: String!, unit: String, tolerancePercent: String }
`;
var salesMutationDefs = `
  draftListing(yardId: ID!, materialId: ID!, title: String!, description: String, form: String, estimatedWeight: String!, askUnitPrice: String, unit: String, allowOffers: Boolean, buyNow: Boolean, minimumWeight: String, terms: String, closesAt: String, unitIds: [ID!], idempotencyKey: String): Listing
  setListingStatus(listingId: ID!, status: String!, idempotencyKey: String): Listing
  submitOffer(listingId: ID!, accountId: ID!, weight: String!, unitPrice: String, pickupFrom: String, pickupTo: String, message: String, buyNow: Boolean, idempotencyKey: String): Offer
  decideOffer(offerId: ID!, decision: String!, reason: String, counterUnitPrice: String, counterWeight: String, counterMessage: String, idempotencyKey: String): Offer
  respondToOffer(offerId: ID!, response: String!, idempotencyKey: String): Offer
  createSalesOrder(yardId: ID!, accountId: ID!, lines: [SalesOrderLineInput!]!, shipTo: String, buyerReference: String, shipWindowStart: String, shipWindowEnd: String, confirm: Boolean, idempotencyKey: String): SalesOrder
  confirmSalesOrder(orderId: ID!, idempotencyKey: String): SalesOrder
  cancelSalesOrder(orderId: ID!, reason: String!, idempotencyKey: String): SalesOrder
  markSalesOrderFulfilled(orderId: ID!, idempotencyKey: String): SalesOrder
  scheduleShipment(orderId: ID!, carrier: String, driverName: String, truckPlate: String, trailerNumber: String, sealNumber: String, scheduledFor: String, freightCents: Int, unitIds: [ID!], idempotencyKey: String): Shipment
  cancelShipment(shipmentId: ID!, reason: String!, idempotencyKey: String): Shipment
  recordShipmentDelivery(shipmentId: ID!, receivedWeight: String, gradeNote: String, idempotencyKey: String): Shipment
  fileClaim(shipmentId: ID!, kind: String!, description: String!, claimedCents: Int!, photos: [String!], idempotencyKey: String): Claim
  decideClaim(claimId: ID!, decision: String!, creditCents: Int, reason: String, idempotencyKey: String): Claim
  withdrawClaim(claimId: ID!, idempotencyKey: String): Claim
`;
var one2 = (c, list12) => (r) => r?.id ? c.sudo().db[list12].findOne({ where: { id: r.id } }) : null;
var staffOne2 = (c, list12) => (r) => r?.id ? c.db[list12].findOne({ where: { id: r.id } }) : null;
var salesResolvers = {
  Mutation: {
    draftListing: (_, a, c) => runCommand(c, { name: "draftListing", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => draftListingTx(ctx, a)).then(staffOne2(c, "Listing")),
    setListingStatus: (_, a, c) => runCommand(c, { name: "setListingStatus", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => setListingStatusTx(ctx, a)).then(staffOne2(c, "Listing")),
    // Buyer commands prove account membership inside the command, then return through sudo.
    submitOffer: (_, a, c) => runCommand(c, { name: "submitOffer", input: a, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => submitOfferTx(ctx, a)).then(one2(c, "Offer")),
    decideOffer: (_, a, c) => runCommand(c, { name: "decideOffer", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => decideOfferTx(ctx, a)).then(staffOne2(c, "Offer")),
    respondToOffer: (_, a, c) => runCommand(c, { name: "respondToOffer", input: a, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => respondToOfferTx(ctx, a)).then(one2(c, "Offer")),
    createSalesOrder: (_, a, c) => runCommand(c, { name: "createSalesOrder", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => createSalesOrderTx(ctx, a)).then(staffOne2(c, "SalesOrder")),
    confirmSalesOrder: (_, a, c) => runCommand(c, { name: "confirmSalesOrder", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => confirmSalesOrderTx(ctx, a)).then(staffOne2(c, "SalesOrder")),
    cancelSalesOrder: (_, a, c) => runCommand(c, { name: "cancelSalesOrder", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => cancelSalesOrderTx(ctx, a)).then(staffOne2(c, "SalesOrder")),
    markSalesOrderFulfilled: (_, a, c) => runCommand(c, { name: "markSalesOrderFulfilled", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => markOrderFulfilledTx(ctx, a)).then(staffOne2(c, "SalesOrder")),
    scheduleShipment: (_, a, c) => runCommand(c, { name: "scheduleShipment", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: [TRADER, "canManageDispatch"] }, (ctx) => scheduleShipmentTx(ctx, a)).then(staffOne2(c, "Shipment")),
    cancelShipment: (_, a, c) => runCommand(c, { name: "cancelShipment", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => cancelShipmentTx(ctx, a)).then(staffOne2(c, "Shipment")),
    recordShipmentDelivery: (_, a, c) => runCommand(c, { name: "recordShipmentDelivery", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => recordDeliveryTx(ctx, a)).then(staffOne2(c, "Shipment")),
    fileClaim: (_, a, c) => runCommand(c, { name: "fileClaim", input: a, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => fileClaimTx(ctx, a)).then(one2(c, "Claim")),
    decideClaim: async (_, a, c) => {
      const r = await runCommand(c, { name: "decideClaim", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: TRADER }, (ctx) => decideClaimTx(ctx, a));
      if (r.refund) {
        const { reserveRefundTx: reserveRefundTx2, runProviderRefund: runProviderRefund2 } = await Promise.resolve().then(() => (init_money(), money_exports));
        const refund = await runCommand(c.sudo(), { name: "claimRefund", input: { claimId: r.claim.id }, idempotencyKey: `claim:${r.claim.id}` }, (ctx) => reserveRefundTx2(ctx, { paymentId: r.refund.paymentId, amountCents: r.refund.amountCents, reason: `Claim ${r.claim.id}`, claimId: r.claim.id }, `claim:${r.claim.id}`));
        if (refund.status === "pending") await runProviderRefund2(c, refund.id);
      }
      return c.db.Claim.findOne({ where: { id: r.claim.id } });
    },
    withdrawClaim: (_, a, c) => runCommand(c, { name: "withdrawClaim", input: a, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true }, (ctx) => withdrawClaimTx(ctx, a)).then(one2(c, "Claim"))
  }
};

// features/keystone/commands/storefront-public.ts
init_access();
init_command();
init_domain();
init_pricing();
var db2 = (c) => c.sudo().prisma;
async function yardBySlugOrId(prisma, yard) {
  if (yard) {
    const y = await prisma.yard.findFirst({ where: { OR: [{ slug: yard }, { id: yard }], status: "active" } });
    if (!y) throw new CommandError("Yard not found.", "NOT_FOUND");
    return y;
  }
  const first = await prisma.yard.findFirst({ where: { status: "active", acceptsPublic: true }, orderBy: { name: "asc" } });
  if (!first) throw new CommandError("No yard is open to the public yet.", "NOT_FOUND");
  return first;
}
async function publicPriceBoard(prisma, yardKey, now = /* @__PURE__ */ new Date()) {
  const yard = await yardBySlugOrId(prisma, yardKey);
  const settings = await businessSettings(prisma);
  const base = { currencyCode: settings.currencyCode || "USD", weightUnit: settings.weightUnit || "lb" };
  if (!yard.boardPriceListId) return { yard, publishedAt: null, items: [], entries: [], ...base };
  const entries = await prisma.priceEntry.findMany({
    where: { priceListId: yard.boardPriceListId, isPublic: true, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }], material: { isActive: true, isPublic: true } },
    include: { material: { include: { category: true } } },
    orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }]
  });
  const seen = /* @__PURE__ */ new Set();
  const items = [];
  let publishedAt = null;
  for (const e of entries) {
    if (seen.has(e.materialId)) continue;
    seen.add(e.materialId);
    if (!publishedAt || e.effectiveFrom > publishedAt) publishedAt = e.effectiveFrom;
    items.push({
      materialId: e.materialId,
      materialName: e.material.name,
      materialSlug: e.material.slug,
      specName: e.material.specName,
      categoryName: e.material.category?.name || "",
      categorySlug: e.material.category?.slug || "",
      categorySortOrder: e.material.category?.sortOrder ?? 0,
      sortOrder: e.material.sortOrder ?? 0,
      imageUrl: null,
      direction: e.material.direction,
      unit: e.unit,
      unitPrice: String(e.unitPrice),
      unitPriceHigh: e.unitPriceHigh === null ? null : String(e.unitPriceHigh),
      effectiveFrom: e.effectiveFrom,
      minimumWeight: e.material.minimumWeight === null ? null : String(e.material.minimumWeight)
    });
  }
  items.sort((a, b) => a.categorySortOrder - b.categorySortOrder || a.sortOrder - b.sortOrder || a.materialName.localeCompare(b.materialName));
  return { yard, publishedAt, items, entries: items, ...base };
}
async function publicYardRules(prisma, yardKey) {
  const yard = await yardBySlugOrId(prisma, yardKey);
  const { profile, restrictions } = await yardRules(prisma, yard.id);
  const p = profile;
  const materials = /* @__PURE__ */ new Map();
  const categories = /* @__PURE__ */ new Map();
  const ids = restrictions.map((r) => r.materialId).filter(Boolean);
  const catIds = restrictions.map((r) => r.categoryId).filter(Boolean);
  if (ids.length) for (const m of await prisma.material.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, slug: true } })) materials.set(m.id, m);
  if (catIds.length) for (const c of await prisma.materialCategory.findMany({ where: { id: { in: catIds } }, select: { id: true, name: true } })) categories.set(c.id, c.name);
  return {
    yardId: yard.id,
    yardName: yard.name,
    payoutMethods: Array.isArray(yard.payoutMethods) ? yard.payoutMethods : [],
    requireGovernmentId: p.requireGovernmentId,
    requireIdPhoto: p.requireIdPhoto,
    requireSellerPhoto: p.requireSellerPhoto,
    requireMaterialPhoto: p.requireMaterialPhoto,
    requireVehiclePlate: p.requireVehiclePlate,
    requireSignature: p.requireSignature,
    requireThumbprint: p.requireThumbprint,
    minimumSellerAge: p.minimumSellerAge,
    cashLimitPerTicketCents: p.cashLimitPerTicketCents ?? null,
    cashLimitPerDayCents: p.cashLimitPerDayCents ?? null,
    cashRounding: p.cashRounding || "none",
    defaultPaymentHoldDays: p.defaultPaymentHoldDays || 0,
    defaultMaterialHoldDays: p.defaultMaterialHoldDays || 0,
    ownershipStatement: p.ownershipStatement || "",
    restrictions: restrictions.map((r) => ({
      label: r.label,
      kind: r.kind,
      materialName: r.materialId ? materials.get(r.materialId)?.name || null : null,
      materialSlug: r.materialId ? materials.get(r.materialId)?.slug || null : null,
      categoryName: r.categoryId ? categories.get(r.categoryId) || null : null,
      allowedMethods: r.allowedMethods || null,
      requiredDocuments: r.requiredDocuments || [],
      forbidCash: Boolean(r.forbidCash),
      paymentHoldDays: r.paymentHoldDays ?? null,
      materialHoldDays: r.materialHoldDays ?? null,
      mailCheckOnly: Boolean(r.mailCheckOnly),
      publicNote: r.publicNote || ""
    }))
  };
}
async function publicMaterial(prisma, slug, now = /* @__PURE__ */ new Date()) {
  const material = await prisma.material.findFirst({ where: { slug, isActive: true, isPublic: true }, include: { category: true } });
  if (!material) throw new CommandError("Material not found.", "NOT_FOUND");
  const yards = await prisma.yard.findMany({ where: { status: "active", acceptsPublic: true }, include: { rulesProfile: { include: { restrictions: true } } }, orderBy: { name: "asc" } });
  const prices = [];
  const notes = [];
  for (const y of yards) {
    const e = await currentEntry(prisma, y.boardPriceListId, material.id, now);
    if (e?.isPublic) prices.push({ yardId: y.id, yardName: y.name, yardSlug: y.slug, unit: e.unit, unitPrice: String(e.unitPrice), unitPriceHigh: e.unitPriceHigh === null ? null : String(e.unitPriceHigh), effectiveFrom: e.effectiveFrom });
    for (const r of y.rulesProfile?.restrictions || []) {
      if (r.materialId === material.id || r.categoryId && r.categoryId === material.categoryId) notes.push({ yardName: y.name, label: r.label, kind: r.kind, requiredDocuments: Array.isArray(r.requiredDocuments) ? r.requiredDocuments : [], forbidCash: r.forbidCash, publicNote: r.publicNote });
    }
  }
  return {
    id: material.id,
    name: material.name,
    slug: material.slug,
    specName: material.specName,
    description: material.description,
    preparationTips: material.preparationTips,
    categoryName: material.category?.name || "",
    defaultUnit: material.defaultUnit,
    direction: material.direction,
    minimumWeight: material.minimumWeight === null ? null : String(material.minimumWeight),
    imageId: material.image_id,
    prices,
    restrictions: notes
  };
}
async function publicPriceHistory(prisma, input, now = /* @__PURE__ */ new Date()) {
  const yard = await yardBySlugOrId(prisma, input.yard);
  const material = await prisma.material.findFirst({ where: { slug: input.materialSlug, isActive: true, isPublic: true } });
  if (!material || !yard.boardPriceListId) return [];
  const days = Math.min(365, Math.max(7, Math.trunc(Number(input.days || 90))));
  const since = new Date(now.getTime() - days * 864e5);
  const entries = await prisma.priceEntry.findMany({ where: { priceListId: yard.boardPriceListId, materialId: material.id, isPublic: true, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: since } }] }, orderBy: { effectiveFrom: "asc" } });
  return entries.map((e) => ({ effectiveFrom: e.effectiveFrom, effectiveTo: e.effectiveTo, unit: e.unit, unitPrice: String(e.unitPrice), unitPriceHigh: e.unitPriceHigh === null ? null : String(e.unitPriceHigh) }));
}
async function viewerIsBuyer(prisma, session) {
  if (hasFlag(session, "canManageSales")) return true;
  if (!session?.itemId) return false;
  return Boolean(await prisma.accountContact.findFirst({ where: { userId: session.itemId, status: "active", account: { isBuyer: true, status: "active" } } }));
}
function shapeListing(l, showPrice) {
  return {
    id: l.id,
    title: l.title,
    description: l.description,
    form: l.form,
    materialName: l.material?.name || "",
    materialSlug: l.material?.slug || "",
    yardName: l.yard?.name || "",
    photos: Array.isArray(l.photos) ? l.photos : [],
    availableWeight: String(l.availableWeight),
    minimumWeight: l.minimumWeight === null ? null : String(l.minimumWeight),
    unit: l.unit,
    terms: l.terms,
    closesAt: l.closesAt,
    allowOffers: l.allowOffers,
    buyNow: l.buyNow,
    askUnitPrice: showPrice && l.askUnitPrice !== null ? String(l.askUnitPrice) : null,
    unitCount: (l.units || []).length,
    units: showPrice ? (l.units || []).map((u) => ({ tagNumber: u.tagNumber, form: u.form, weight: String(u.weight) })) : []
  };
}
async function marketListings(prisma, session, now = /* @__PURE__ */ new Date()) {
  const settings = await businessSettings(prisma);
  const buyer2 = await viewerIsBuyer(prisma, session);
  if (!buyer2 && settings.marketVisibility === "buyers_only") return { canSeePrices: false, visible: false, listings: [] };
  const showPrice = buyer2 || settings.marketVisibility === "public";
  const listings = await prisma.listing.findMany({ where: { status: "open", OR: [{ closesAt: null }, { closesAt: { gt: now } }] }, include: { material: true, yard: true, units: { where: { status: "available" } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return { canSeePrices: showPrice, visible: true, listings: listings.map((l) => shapeListing(l, showPrice)) };
}
async function marketListing(prisma, session, id, now = /* @__PURE__ */ new Date()) {
  const settings = await businessSettings(prisma);
  const buyer2 = await viewerIsBuyer(prisma, session);
  if (!buyer2 && settings.marketVisibility === "buyers_only") throw new CommandError("Listing not found.", "NOT_FOUND");
  const l = await prisma.listing.findUnique({ where: { id }, include: { material: true, yard: true, units: { where: { status: "available" } } } });
  if (!l || l.status === "draft" || l.closesAt && l.closesAt <= now && l.status === "open") throw new CommandError("Listing not found.", "NOT_FOUND");
  return { ...shapeListing(l, buyer2 || settings.marketVisibility === "public"), status: l.status, canOffer: buyer2 && l.status === "open" };
}
async function publicNonprofits(prisma, now = /* @__PURE__ */ new Date()) {
  const accounts = await prisma.account.findMany({ where: { isNonprofit: true, isPublicNonprofit: true, status: "active" }, orderBy: { name: "asc" } });
  const campaigns = await prisma.donationCampaign.findMany({ where: { accountId: { in: accounts.map((a) => a.id) }, isPublic: true, status: "active", OR: [{ endsOn: null }, { endsOn: { gt: now } }] } });
  return accounts.map((a) => ({ id: a.id, name: a.name, slug: a.slug, legalName: a.legalName, ein: a.ein, summary: a.nonprofitSummary, website: a.nonprofitWebsite, logoId: a.nonprofitLogo_id, campaigns: campaigns.filter((c) => c.accountId === a.id).map((c) => ({ id: c.id, name: c.name, slug: c.slug })) }));
}
async function publicCampaign(prisma, slug) {
  const c = await prisma.donationCampaign.findFirst({ where: { slug, isPublic: true, status: { in: ["active", "ended"] } }, include: { account: true } });
  if (!c || !c.account?.isNonprofit) throw new CommandError("Campaign not found.", "NOT_FOUND");
  const sums = await prisma.donation.aggregate({ where: { campaignId: c.id, status: { in: ["credited", "disbursed"] } }, _sum: { amountCents: true, weight: true } });
  const donors = await prisma.donation.groupBy({ by: ["sellerId"], where: { campaignId: c.id, status: { in: ["credited", "disbursed"] } } });
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    imageId: c.image_id,
    status: c.status,
    startsOn: c.startsOn,
    endsOn: c.endsOn,
    goalWeight: c.goalWeight === null ? null : String(c.goalWeight),
    goalCents: c.goalCents,
    raisedCents: sums._sum.amountCents || 0,
    raisedWeight: String(sums._sum.weight || "0"),
    donorCount: donors.length,
    nonprofitName: c.account.name,
    nonprofitSlug: c.account.slug,
    nonprofitEin: c.account.ein
  };
}
async function lookupTicketReceipt(prisma, input) {
  const match = String(input.displayNumber || input.ticketNumber || "").trim().toUpperCase().match(/^([A-Z0-9]+)-(I|O)-0*(\d+)$/);
  const code = String(input.lookupCode || input.code || "").trim().toUpperCase();
  if (!match || code.length < 6) throw new CommandError("Ticket not found.", "NOT_FOUND");
  const yard = await prisma.yard.findFirst({ where: { code: match[1] } });
  if (!yard) throw new CommandError("Ticket not found.", "NOT_FOUND");
  const ticket = await prisma.scaleTicket.findFirst({ where: { yardId: yard.id, direction: match[2] === "I" ? "inbound" : "outbound", number: Number(match[3]), lookupCode: code } });
  if (!ticket) throw new CommandError("Ticket not found.", "NOT_FOUND");
  return ticketReceipt(prisma, ticket.id);
}
async function ticketReceipt(prisma, ticketId) {
  const t = await prisma.scaleTicket.findUnique({
    where: { id: ticketId },
    include: { yard: true, seller: true, account: true, lines: { orderBy: { sortOrder: "asc" } }, payouts: { orderBy: { createdAt: "asc" } }, holdTags: true, adjustments: { select: { id: true, number: true, status: true, totalCents: true } }, adjusts: { select: { id: true, number: true } }, attachments: { where: { kind: { in: ["material_photo"] } } } }
  });
  if (!t) return null;
  const now = /* @__PURE__ */ new Date();
  const settings = await businessSettings(prisma);
  const num = (n, dir) => `${t.yard.code}-${dir === "outbound" ? "O" : "I"}-${String(n).padStart(6, "0")}`;
  return {
    id: t.id,
    displayNumber: num(t.number, t.direction),
    direction: t.direction,
    status: t.status,
    yardName: t.yard.name,
    yardAddress: [t.yard.addressLine1, t.yard.city, t.yard.region].filter(Boolean).join(", "),
    sellerName: t.seller ? `${t.seller.firstName} ${t.seller.lastName}` : null,
    accountName: t.account?.name || null,
    vehiclePlate: t.vehiclePlate,
    completedAt: t.completedAt,
    createdAt: t.createdAt,
    businessName: settings.name || "",
    weightUnit: settings.weightUnit || "lb",
    paymentMode: t.paymentMode,
    donatePercent: t.donatePercent,
    lines: t.lines.map((l) => ({ id: l.id, materialName: l.materialName, grossWeight: String(l.grossWeight), tareWeight: String(l.tareWeight), netWeight: String(l.netWeight), deductionWeight: String(l.deductionWeight), deductionPercent: String(l.deductionPercent), deductionReason: l.deductionReason, payWeight: String(l.payWeight), quantity: l.quantity, unit: l.unit, unitPrice: String(l.unitPrice), amountCents: l.amountCents, direction: l.direction })),
    fees: (Array.isArray(t.fees) ? t.fees : []).map((f2) => ({ label: f2.label, amountCents: f2.amountCents })),
    materialTotalCents: t.materialTotalCents,
    feeTotalCents: t.feeTotalCents,
    taxCents: t.taxCents,
    totalCents: t.totalCents,
    payouts: t.payouts.map((p) => ({ id: p.id, amountCents: p.amountCents, status: p.status === "held" && p.releaseAt && new Date(p.releaseAt) <= now ? "ready" : p.status, method: p.method, allowedMethods: p.allowedMethods || [], releaseAt: p.releaseAt, checkNumber: p.checkNumber, paidAt: p.paidAt, returnReason: p.returnReason })),
    holds: t.holdTags.filter((h) => h.status !== "cancelled").map((h) => ({ id: h.id, status: h.status === "police_hold" ? "held" : h.status, releaseAt: h.status === "police_hold" ? null : h.releaseAt, weight: String(h.weight) })),
    adjustments: t.adjustments.map((a) => ({ id: a.id, displayNumber: num(a.number, "inbound"), status: a.status, totalCents: a.totalCents })),
    adjustsDisplayNumber: t.adjusts ? num(t.adjusts.number, "inbound") : null,
    photoIds: t.attachments.map((a) => a.image_id).filter(Boolean)
  };
}
var publicTypeDefs = `
  type PublicYardSummary { id: ID!, name: String!, slug: String!, code: String!, addressLine1: String, city: String, region: String, timezone: String }
  type PublicPriceItem { materialId: ID!, materialName: String!, materialSlug: String!, specName: String, categoryName: String, categorySlug: String, categorySortOrder: Int, imageUrl: String, direction: String!, unit: String!, unitPrice: String!, unitPriceHigh: String, effectiveFrom: DateTime, minimumWeight: String }
  type PublicPriceBoard { yard: PublicYardSummary!, publishedAt: DateTime, currencyCode: String!, weightUnit: String!, items: [PublicPriceItem!]!, entries: [PublicPriceItem!]! }
  type PublicRestriction { label: String, kind: String!, materialName: String, materialSlug: String, categoryName: String, allowedMethods: [String!], requiredDocuments: [String!]!, forbidCash: Boolean!, paymentHoldDays: Int, materialHoldDays: Int, mailCheckOnly: Boolean!, publicNote: String }
  type PublicYardRules {
    yardId: ID!, yardName: String!, payoutMethods: [String!]!, requireGovernmentId: Boolean!, requireIdPhoto: Boolean!, requireSellerPhoto: Boolean!, requireMaterialPhoto: Boolean!,
    requireVehiclePlate: Boolean!, requireSignature: Boolean!, requireThumbprint: Boolean!, minimumSellerAge: Int!, cashLimitPerTicketCents: Int, cashLimitPerDayCents: Int, cashRounding: String!,
    defaultPaymentHoldDays: Int!, defaultMaterialHoldDays: Int!, ownershipStatement: String, restrictions: [PublicRestriction!]!
  }
  type PublicMaterialPrice { yardId: ID!, yardName: String!, yardSlug: String!, unit: String!, unitPrice: String!, unitPriceHigh: String, effectiveFrom: DateTime }
  type PublicMaterialRestriction { yardName: String!, label: String, kind: String!, requiredDocuments: [String!]!, forbidCash: Boolean!, publicNote: String }
  type PublicMaterial { id: ID!, name: String!, slug: String!, specName: String, description: String, preparationTips: String, categoryName: String, defaultUnit: String!, direction: String!, minimumWeight: String, imageId: String, prices: [PublicMaterialPrice!]!, restrictions: [PublicMaterialRestriction!]! }
  type PublicPricePoint { effectiveFrom: DateTime!, effectiveTo: DateTime, unit: String!, unitPrice: String!, unitPriceHigh: String }
  type MarketUnit { tagNumber: String!, form: String!, weight: String! }
  type MarketListing { id: ID!, title: String!, description: String, form: String!, materialName: String!, materialSlug: String, yardName: String, photos: JSON, availableWeight: String!, minimumWeight: String, unit: String!, terms: String!, closesAt: DateTime, allowOffers: Boolean!, buyNow: Boolean!, askUnitPrice: String, unitCount: Int!, units: [MarketUnit!]!, status: String, canOffer: Boolean }
  type MarketListingsResult { visible: Boolean!, canSeePrices: Boolean!, listings: [MarketListing!]! }
  type PublicCampaignRef { id: ID!, name: String!, slug: String! }
  type PublicNonprofit { id: ID!, name: String!, slug: String!, legalName: String, ein: String, summary: String, website: String, logoId: String, campaigns: [PublicCampaignRef!]! }
  type PublicCampaign { id: ID!, name: String!, slug: String!, description: String, imageId: String, status: String!, startsOn: DateTime, endsOn: DateTime, goalWeight: String, goalCents: Int, raisedCents: Int!, raisedWeight: String!, donorCount: Int!, nonprofitName: String!, nonprofitSlug: String!, nonprofitEin: String }
  type ReceiptLine { id: ID!, materialName: String!, grossWeight: String!, tareWeight: String!, netWeight: String!, deductionWeight: String!, deductionPercent: String!, deductionReason: String, payWeight: String!, quantity: Int, unit: String!, unitPrice: String!, amountCents: Int!, direction: String! }
  type ReceiptFee { label: String!, amountCents: Int! }
  type ReceiptPayout { id: ID!, amountCents: Int!, status: String!, method: String, allowedMethods: [String!]!, releaseAt: DateTime, checkNumber: String, paidAt: DateTime, returnReason: String }
  type ReceiptHold { id: ID!, status: String!, releaseAt: DateTime, weight: String! }
  type ReceiptAdjustment { id: ID!, displayNumber: String!, status: String!, totalCents: Int! }
  type TicketReceipt {
    id: ID!, displayNumber: String!, direction: String!, status: String!, yardName: String!, yardAddress: String, sellerName: String, accountName: String, vehiclePlate: String, completedAt: DateTime, createdAt: DateTime,
    businessName: String, weightUnit: String!, paymentMode: String!, donatePercent: Int, lines: [ReceiptLine!]!, fees: [ReceiptFee!]!, materialTotalCents: Int!, feeTotalCents: Int!, taxCents: Int!, totalCents: Int!,
    payouts: [ReceiptPayout!]!, holds: [ReceiptHold!]!, adjustments: [ReceiptAdjustment!]!, adjustsDisplayNumber: String, photoIds: [String!]!
    "Only on myTicket (the signed-in seller's own ticket)."
    lookupCode: String, adjustsId: ID, invoiceId: ID, amountDueCents: Int
  }
  type PublicBusiness { logoUrl: String, timezone: String!, name: String!, legalName: String, about: String, supportEmail: String, supportPhone: String, isNonprofit: Boolean!, ein: String, weightUnit: String!, currencyCode: String!, marketVisibility: String! }
`;
var publicQueryDefs = `
  publicPriceBoard(yardSlug: String, yard: String): PublicPriceBoard
  publicYardRules(yardSlug: String, yard: String): PublicYardRules
  publicMaterial(slug: String!): PublicMaterial
  publicPriceHistory(materialSlug: String!, yardSlug: String, yard: String, days: Int): [PublicPricePoint!]!
  marketListings: MarketListingsResult!
  marketListing(id: ID!): MarketListing
  publicNonprofits: [PublicNonprofit!]!
  publicCampaign(slug: String!): PublicCampaign
  lookupTicketReceipt(displayNumber: String, lookupCode: String, ticketNumber: String, code: String): TicketReceipt
  publicBusiness: PublicBusiness!
  myDonationReceipt(donationId: ID!): DonationReceipt
`;
var publicResolvers = {
  Query: {
    publicPriceBoard: async (_, a, c) => {
      const board = await publicPriceBoard(db2(c), a.yardSlug ?? a.yard);
      const ids = board.items.map((i) => i.materialId);
      if (ids.length) {
        const rows = await c.sudo().query.Material.findMany({ where: { id: { in: ids } }, query: "id image { url }" });
        const urls = new Map(rows.map((r) => [r.id, r.image?.url || null]));
        for (const i of board.items) i.imageUrl = urls.get(i.materialId) || null;
      }
      return board;
    },
    publicYardRules: (_, a, c) => publicYardRules(db2(c), a.yardSlug ?? a.yard),
    publicMaterial: (_, a, c) => publicMaterial(db2(c), a.slug),
    publicPriceHistory: (_, a, c) => publicPriceHistory(db2(c), { ...a, yard: a.yardSlug ?? a.yard }),
    marketListings: (_, _a, c) => marketListings(db2(c), c.session),
    marketListing: (_, a, c) => marketListing(db2(c), c.session, a.id),
    publicNonprofits: (_, _a, c) => publicNonprofits(db2(c)),
    publicCampaign: (_, a, c) => publicCampaign(db2(c), a.slug),
    lookupTicketReceipt: (_, a, c) => lookupTicketReceipt(db2(c), a),
    publicBusiness: async (_, _a, c) => {
      const s = await businessSettings(db2(c));
      const withLogo = s.id ? await c.sudo().query.BusinessSettings.findOne({ where: { id: s.id }, query: "logo { url }" }).catch(() => null) : null;
      return { logoUrl: withLogo?.logo?.url || null, timezone: s.timezone || "America/New_York", name: s.name || "", legalName: s.legalName || "", about: s.about || "", supportEmail: s.supportEmail || "", supportPhone: s.supportPhone || "", isNonprofit: Boolean(s.isNonprofit), ein: s.isNonprofit ? s.ein || "" : "", weightUnit: s.weightUnit || "lb", currencyCode: s.currencyCode || "USD", marketVisibility: s.marketVisibility || "public_without_prices" };
    },
    myDonationReceipt: async (_, a, c) => {
      if (!c.session?.itemId) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
      const prisma = db2(c);
      const d = await prisma.donation.findUnique({ where: { id: a.donationId }, include: { seller: true } });
      const staff = isStaff(c.session) && (hasFlag(c.session, "canManageAccounts") || hasFlag(c.session, "canManageFinance"));
      if (!d || !staff && d.seller?.userId !== c.session.itemId) throw new CommandError("Donation not found.", "NOT_FOUND");
      return donationReceipt(prisma, d.id);
    }
  }
};

// features/keystone/commands/onboarding.ts
var import_decimal11 = require("decimal.js");
init_access();
init_command();

// features/recycling/templates.ts
var SCRAP_CATEGORIES = [
  { slug: "copper", name: "Copper", kind: "non_ferrous", sortOrder: 10 },
  { slug: "brass", name: "Brass", kind: "non_ferrous", sortOrder: 20 },
  { slug: "aluminum", name: "Aluminum", kind: "non_ferrous", sortOrder: 30 },
  { slug: "stainless", name: "Stainless Steel", kind: "non_ferrous", sortOrder: 40 },
  { slug: "other-non-ferrous", name: "Other Non-Ferrous", kind: "non_ferrous", sortOrder: 50 },
  { slug: "ferrous", name: "Ferrous (Steel and Iron)", kind: "ferrous", sortOrder: 60 },
  { slug: "electronics", name: "Electronics", kind: "electronics", sortOrder: 70 },
  { slug: "fees", name: "Disposal Fees", kind: "other", sortOrder: 90 }
];
var SCRAP_MATERIALS = [
  { code: "CU-BB", name: "Bare Bright Copper", category: "copper", unit: "lb", price: "4.10", spec: "ISRI Barley", description: "Clean, unalloyed, uncoated copper wire, 16 gauge or thicker, stripped of all insulation.", tips: "Strip all insulation. No tarnish, solder, paint or plating." },
  { code: "CU-1", name: "#1 Copper Tubing", category: "copper", unit: "lb", price: "3.85", spec: "ISRI Berry / Clove", description: "Clean copper pipe and bus bar with no fittings, solder or paint.", tips: "Cut off brass fittings and solder joints." },
  { code: "CU-2", name: "#2 Copper", category: "copper", unit: "lb", price: "3.55", spec: "ISRI Birch / Cliff", description: "Copper pipe and wire with solder, paint, coating or light corrosion." },
  { code: "CU-ICW-H", name: "Insulated Copper Wire (High Recovery)", category: "copper", unit: "lb", price: "2.20", description: "THHN and building wire, about 70 percent copper or more.", tips: "No plugs or attachments." },
  { code: "CU-ICW-M", name: "Insulated Copper Wire (Medium Recovery)", category: "copper", unit: "lb", price: "1.40", description: "Romex and heavy cable, about 50 to 70 percent copper." },
  { code: "CU-ICW-L", name: "Insulated Copper Wire (Low Recovery)", category: "copper", unit: "lb", price: "0.60", description: "Extension cords, Christmas lights and data cable." },
  { code: "CU-RAD", name: "Copper Radiators", category: "copper", unit: "lb", price: "2.45", description: "Copper-brass automotive radiators, drained.", tips: "Drain all fluid. Remove plastic tanks and steel brackets for the best price." },
  { code: "BR-Y", name: "Yellow Brass", category: "brass", unit: "lb", price: "2.55", spec: "ISRI Honey", description: "Plumbing fittings, valves, keys and shell casings with no iron." },
  { code: "BR-R", name: "Red Brass", category: "brass", unit: "lb", price: "2.95", spec: "ISRI Ebony", description: "Water meters, gate valves and bronze castings." },
  { code: "BR-RAD", name: "Brass Radiators", category: "brass", unit: "lb", price: "2.40", spec: "ISRI Ocean", description: "Clean brass-tank radiators, drained." },
  { code: "AL-UBC", name: "Aluminum Cans (UBC)", category: "aluminum", unit: "lb", price: "0.55", spec: "ISRI Talap", description: "Used beverage cans, empty and dry.", tips: "Empty and dry. Bagged loose is fine; no food or trash in the bag." },
  { code: "AL-SHT", name: "Aluminum Sheet", category: "aluminum", unit: "lb", price: "0.50", spec: "ISRI Taint/Tabor", description: "Siding, gutters and clean sheet with no attachments." },
  { code: "AL-CST", name: "Cast Aluminum", category: "aluminum", unit: "lb", price: "0.45", spec: "ISRI Tense", description: "Clean cast parts: transmission cases, lawnmower decks, intake manifolds." },
  { code: "AL-6063", name: "Aluminum Extrusion 6063", category: "aluminum", unit: "lb", price: "0.80", spec: "ISRI Tread", description: "Clean window and door frames, no glass, rubber or steel screws." },
  { code: "AL-RIM", name: "Aluminum Rims", category: "aluminum", unit: "lb", price: "0.95", spec: "ISRI Troma", description: "Clean car and truck wheels, tires and weights removed.", tips: "Remove tires, valve stems and wheel weights." },
  { code: "AL-ACR", name: "Aluminum-Copper Radiators", category: "aluminum", unit: "lb", price: "1.75", spec: "ISRI Talk", description: "AC coils with aluminum fins on copper tube, no steel frame." },
  { code: "AL-TRN", name: "Aluminum Turnings", category: "aluminum", unit: "lb", price: "0.25", spec: "ISRI Teens", description: "Clean, dry machining turnings." },
  { code: "AL-EC", name: "Aluminum Wire (EC)", category: "aluminum", unit: "lb", price: "1.05", description: "Bare electrical conductor aluminum wire." },
  { code: "SS-304", name: "Stainless Steel 304", category: "stainless", unit: "lb", price: "0.55", description: "Non-magnetic 18-8 stainless: sinks, food equipment, clean solids.", tips: "A magnet should not stick." },
  { code: "SS-316", name: "Stainless Steel 316", category: "stainless", unit: "lb", price: "0.80", description: "Molybdenum stainless, tested at the scale." },
  { code: "PB", name: "Lead", category: "other-non-ferrous", unit: "lb", price: "0.65", description: "Soft lead, wheel weights and lead sheet." },
  { code: "PB-BAT", name: "Lead-acid Batteries", category: "other-non-ferrous", unit: "lb", price: "0.18", description: "Car, truck and industrial batteries, whole and not leaking.", tips: "Keep upright. Cracked or leaking batteries must be in a sealed tub." },
  { code: "MTR", name: "Electric Motors", category: "other-non-ferrous", unit: "lb", price: "0.32", description: "Copper-wound motors, starters and alternators." },
  { code: "SEAL", name: "Sealed Units", category: "other-non-ferrous", unit: "lb", price: "0.22", description: "Refrigeration compressors, refrigerant recovered." },
  { code: "XFMR", name: "Transformers", category: "other-non-ferrous", unit: "lb", price: "0.15", description: "Small dry transformers and ballasts (no oil-filled units)." },
  { code: "CAT", name: "Catalytic Converters", category: "other-non-ferrous", unit: "each", price: "45.00", high: "350.00", isPublic: false, description: "Priced one by one by make and model. Proof of ownership required.", tips: "Bring the vehicle title or a repair invoice." },
  { code: "CARB", name: "Carbide", category: "other-non-ferrous", unit: "lb", price: "4.50", description: "Tungsten carbide inserts, drills and end mills." },
  { code: "ZN", name: "Zinc Die Cast", category: "other-non-ferrous", unit: "lb", price: "0.45", spec: "ISRI Saves", description: "Faucets, door handles and carburetors." },
  { code: "FE-HMS1", name: "HMS #1", category: "ferrous", unit: "net_ton", price: "210.00", description: "Heavy melting steel 1/4 inch and thicker, cut to 5 ft by 2 ft." },
  { code: "FE-HMS2", name: "HMS #2", category: "ferrous", unit: "net_ton", price: "190.00", description: "Heavy melting steel under 1/4 inch, some coating allowed." },
  { code: "FE-PS", name: "Plate and Structural", category: "ferrous", unit: "net_ton", price: "230.00", description: "Plate, beams and channel, cut to size." },
  { code: "FE-CI", name: "Cast Iron", category: "ferrous", unit: "net_ton", price: "220.00", description: "Engine blocks (drained), radiators, bathtubs and pipe." },
  { code: "FE-SHR", name: "Light Iron (Shred)", category: "ferrous", unit: "net_ton", price: "165.00", description: "Sheet steel, grills, bikes and mixed light steel." },
  { code: "FE-UNP", name: "Unprepared Steel", category: "ferrous", unit: "net_ton", price: "150.00", description: "Oversize steel that needs cutting." },
  { code: "FE-APP", name: "Appliances", category: "ferrous", unit: "net_ton", price: "140.00", description: "Washers, dryers, water heaters and stoves. Freon units carry a fee." },
  { code: "FE-AUTO", name: "Auto Bodies", category: "ferrous", unit: "net_ton", price: "160.00", description: "Complete cars with title. Fluids drained, tires and battery may be removed.", tips: "Bring the title in your name." },
  { code: "FE-ROT", name: "Rotors and Drums", category: "ferrous", unit: "net_ton", price: "240.00", description: "Brake rotors and drums, no hubs." },
  { code: "EL-PC", name: "Computers", category: "electronics", unit: "lb", price: "0.20", description: "Desktop towers and servers, whole." },
  { code: "EL-PCB", name: "Circuit Boards", category: "electronics", unit: "lb", price: "1.50", description: "Motherboards and low-grade boards, sorted." },
  { code: "EL-WIRE", name: "Mixed Wire", category: "electronics", unit: "lb", price: "0.85", description: "Mixed power cords and harness wire with plugs." },
  { code: "FEE-TIRE", name: "Tires", category: "fees", unit: "each", price: "5.00", direction: "charge_customer", description: "Passenger and light truck tires, on or off the rim." },
  { code: "FEE-FRN", name: "Freon Appliances", category: "fees", unit: "each", price: "25.00", direction: "charge_customer", description: "Refrigerators, freezers, dehumidifiers and AC units with refrigerant." },
  { code: "FEE-CRT", name: "CRT Televisions", category: "fees", unit: "each", price: "20.00", direction: "charge_customer", description: "Tube televisions and monitors." },
  { code: "FEE-PROP", name: "Propane Tanks", category: "fees", unit: "each", price: "5.00", direction: "charge_customer", description: "Empty propane cylinders, valve open." }
];
var COMMUNITY_CATEGORIES = [
  { slug: "paper", name: "Paper and Cardboard", kind: "paper", sortOrder: 80 },
  { slug: "plastic", name: "Plastics", kind: "plastic", sortOrder: 82 },
  { slug: "glass", name: "Glass", kind: "glass", sortOrder: 84 }
];
var COMMUNITY_MATERIALS = [
  { code: "OCC", name: "Cardboard (OCC)", category: "paper", unit: "lb", price: "0.02", description: "Flattened corrugated boxes, dry." },
  { code: "MXP", name: "Mixed Paper", category: "paper", unit: "lb", price: "0.00", description: "Office paper, mail and magazines." },
  { code: "PET", name: "PET Bottles (#1)", category: "plastic", unit: "lb", price: "0.05", description: "Clear water and soda bottles, caps on." },
  { code: "HDPE", name: "HDPE (#2)", category: "plastic", unit: "lb", price: "0.08", description: "Milk jugs and detergent bottles." },
  { code: "GLS", name: "Glass Containers", category: "glass", unit: "lb", price: "0.00", description: "Clear, brown and green bottles and jars." },
  { code: "FEE-MAT", name: "Mattresses", category: "fees", unit: "each", price: "15.00", direction: "charge_customer", description: "Mattresses and box springs, dry." },
  { code: "FE-MIX", name: "Scrap Metal (Mixed)", category: "ferrous", unit: "lb", price: "0.03", description: "Household metal, sorted at the centre." }
];
var OWNERSHIP = "I am the owner of the material I am selling, or I have the owner's permission to sell it, and it is not stolen.";
var CAT_RULE = { material: "CAT", label: "Catalytic converters", kind: "proof_of_ownership", requiredDocuments: ["vehicle_title"], forbidCash: true, allowedMethods: ["check", "transfer"], paymentHoldDays: 3, publicNote: "Bring the title of the vehicle it came from, or a repair shop invoice. Paid by check." };
var AUTO_RULE = { material: "FE-AUTO", label: "Vehicles", kind: "proof_of_ownership", requiredDocuments: ["vehicle_title"], publicNote: "Bring the title in your name." };
var RULES_TEMPLATES = {
  general: {
    template: "general",
    name: "Standard rules",
    region: "",
    profile: { requireGovernmentId: true, requireIdPhoto: true, requireSellerPhoto: false, requireMaterialPhoto: false, requireVehiclePlate: true, requireSignature: true, requireThumbprint: false, minimumSellerAge: 18, cashRounding: "none", defaultPaymentHoldDays: 0, defaultMaterialHoldDays: 0, allowEarlyRelease: false, retentionDays: 730, dailyReport: false, ownershipStatement: OWNERSHIP },
    restrictions: [CAT_RULE, AUTO_RULE]
  },
  ohio: {
    template: "ohio",
    name: "Ohio rules",
    region: "OH",
    profile: { requireGovernmentId: true, requireIdPhoto: true, requireSellerPhoto: true, requireMaterialPhoto: true, requireVehiclePlate: true, requireSignature: true, requireThumbprint: false, minimumSellerAge: 18, cashRounding: "none", defaultPaymentHoldDays: 0, defaultMaterialHoldDays: 0, allowEarlyRelease: false, retentionDays: 1095, dailyReport: true, reportDueTime: "17:00", ownershipStatement: OWNERSHIP },
    restrictions: [CAT_RULE, AUTO_RULE, { material: "PB-BAT", label: "Batteries", kind: "payment_rule", publicNote: "Whole batteries only." }]
  },
  florida: {
    template: "florida",
    name: "Florida rules",
    region: "FL",
    profile: { requireGovernmentId: true, requireIdPhoto: true, requireSellerPhoto: true, requireMaterialPhoto: true, requireVehiclePlate: true, requireSignature: true, requireThumbprint: true, minimumSellerAge: 18, cashRounding: "none", defaultPaymentHoldDays: 0, defaultMaterialHoldDays: 0, allowEarlyRelease: false, retentionDays: 1095, dailyReport: true, reportDueTime: "17:00", ownershipStatement: OWNERSHIP },
    restrictions: [
      CAT_RULE,
      AUTO_RULE,
      { category: "copper", label: "Restricted regulated metals (copper)", kind: "payment_rule", forbidCash: true, allowedMethods: ["check", "transfer"], paymentHoldDays: 3, publicNote: "Copper is paid by check or bank transfer, three days after the sale." },
      { category: "brass", label: "Restricted regulated metals (brass)", kind: "payment_rule", forbidCash: true, allowedMethods: ["check", "transfer"], paymentHoldDays: 3, publicNote: "Brass is paid by check or bank transfer, three days after the sale." }
    ]
  },
  custom: {
    template: "custom",
    name: "Our rules",
    region: "",
    profile: { requireGovernmentId: true, requireIdPhoto: true, requireSellerPhoto: false, requireMaterialPhoto: false, requireVehiclePlate: true, requireSignature: true, requireThumbprint: false, minimumSellerAge: 18, cashRounding: "none", defaultPaymentHoldDays: 0, defaultMaterialHoldDays: 0, allowEarlyRelease: false, retentionDays: 730, dailyReport: false, ownershipStatement: OWNERSHIP },
    restrictions: [CAT_RULE]
  }
};
var CONTAINER_TYPES = [
  { slug: "roll-off-20", name: "20 Yard Roll-off", kind: "roll_off", capacityLabel: "20 yd", dimensions: "22 ft x 8 ft x 4 ft", suitableFor: "Heavy scrap, demolition steel, cleanouts", deliveryFeeCents: 17500, haulFeeCents: 17500, rentalFeePerDayCents: 500, freeRentalDays: 14, dryRunFeeCents: 9500 },
  { slug: "roll-off-30", name: "30 Yard Roll-off", kind: "roll_off", capacityLabel: "30 yd", dimensions: "22 ft x 8 ft x 6 ft", suitableFor: "Light iron, mixed metal from fabrication shops", deliveryFeeCents: 17500, haulFeeCents: 19500, rentalFeePerDayCents: 500, freeRentalDays: 14, dryRunFeeCents: 9500 },
  { slug: "roll-off-40", name: "40 Yard Roll-off", kind: "roll_off", capacityLabel: "40 yd", dimensions: "22 ft x 8 ft x 8 ft", suitableFor: "Bulky light scrap and appliances", deliveryFeeCents: 17500, haulFeeCents: 21500, rentalFeePerDayCents: 600, freeRentalDays: 14, dryRunFeeCents: 9500 },
  { slug: "lugger-box", name: "Lugger Box", kind: "lugger", capacityLabel: "10 yd", dimensions: "12 ft x 6 ft x 4 ft", suitableFor: "Turnings, punchings and dense shop scrap", deliveryFeeCents: 12500, haulFeeCents: 12500, rentalFeePerDayCents: 300, freeRentalDays: 30, dryRunFeeCents: 7500 },
  { slug: "gaylord", name: "Gaylord Box", kind: "gaylord", capacityLabel: "48 x 40 in", dimensions: "48 in x 40 in x 36 in", suitableFor: "Non-ferrous sorting: copper, brass, wire, boards", deliveryFeeCents: 0, haulFeeCents: 4500, rentalFeePerDayCents: 0, freeRentalDays: 90, dryRunFeeCents: 0 }
];
var CONTAINER_FLEET = [
  { type: "roll-off-20", prefix: "R20", count: 4, tare: "5200" },
  { type: "roll-off-30", prefix: "R30", count: 4, tare: "6400" },
  { type: "roll-off-40", prefix: "R40", count: 2, tare: "7600" },
  { type: "lugger-box", prefix: "LG", count: 2, tare: "2100" }
];
var f = (...names) => Object.fromEntries(["canAccessDashboard", ...names].map((n) => [n, true]));
var STAFF_ROLES = [
  { name: "Owner", flags: "all" },
  { name: "Yard manager", flags: f("canManageTickets", "canGradeTickets", "canOverridePrices", "canVoidTickets", "canPaySellers", "canManageCashDrawers", "canApproveVariances", "canManagePricing", "canManageMaterials", "canManageSellers", "canManageAccounts", "canManageInventory", "canManageSales", "canManageDispatch", "canManageCompliance", "canViewReports", "canSeeOtherPeople", "canManagePeople") },
  { name: "Scale operator", flags: f("canManageTickets", "canManageSellers", "canSeeOtherPeople") },
  { name: "Grader", flags: f("canGradeTickets", "canManageInventory") },
  { name: "Cashier", flags: f("canPaySellers", "canManageCashDrawers") },
  { name: "Buyer / trader", flags: f("canManageAccounts", "canManagePricing", "canManageSales", "canViewReports") },
  { name: "Dispatcher", flags: f("canManageDispatch") },
  { name: "Driver", flags: f("canDriveJobs") },
  { name: "Compliance officer", flags: f("canManageCompliance", "canManageSellers", "canViewReports", "canSeeOtherPeople") },
  { name: "Accountant", flags: f("canManageFinance", "canViewReports") }
];
var WEEKDAY_HOURS = {
  mon: { open: "07:00", close: "16:30" },
  tue: { open: "07:00", close: "16:30" },
  wed: { open: "07:00", close: "16:30" },
  thu: { open: "07:00", close: "16:30" },
  fri: { open: "07:00", close: "16:30" },
  sat: { open: "08:00", close: "12:00" },
  sun: { closed: true }
};
var TIER_LISTS = [
  { name: "Standard Commercial", premiumPercent: 3 },
  { name: "Wholesale Tier A", premiumPercent: 6 }
];

// features/keystone/commands/pricing.ts
var import_decimal10 = require("decimal.js");
init_command();
init_catalog();
var price = (v, label) => {
  let d;
  try {
    d = new import_decimal10.Decimal(String(v ?? "").trim());
  } catch {
    refuse(`Enter a price for ${label}.`);
  }
  if (!d.isFinite() || d.lt(0) || d.gt(1e6)) refuse(`Enter a price for ${label} from 0 up.`);
  return d.toDecimalPlaces(5);
};
async function publishPricesTx(ctx, input) {
  const { tx } = ctx;
  const list12 = await tx.priceList.findUnique({ where: { id: input.priceListId } });
  if (!list12) refuse("Price list not found.");
  if (!list12.isActive) refuse("This price list is switched off.");
  const entries = Array.isArray(input.entries) ? input.entries : [];
  if (!entries.length) refuse("Add at least one price.");
  if (entries.length > 500) refuse("Publish at most 500 prices at a time.");
  const effectiveFrom = input.effectiveFrom ? new Date(input.effectiveFrom) : ctx.now;
  if (Number.isNaN(effectiveFrom.getTime())) refuse("Enter when the prices take effect.");
  if (effectiveFrom.getTime() < ctx.now.getTime() - 6e4) refuse("Prices take effect now or later; past prices stay as they were.");
  const ids = [...new Set(entries.map((e) => String(e.materialId || "")))];
  if (ids.length !== entries.length) refuse("Each material appears once.");
  const materials = await tx.material.findMany({ where: { id: { in: ids } } });
  const byId = new Map(materials.map((m) => [m.id, m]));
  const rows = [];
  for (const e of entries) {
    const m = byId.get(String(e.materialId));
    if (!m) refuse("One of the materials was not found.");
    const unit = e.unit || m.defaultUnit;
    if (!UNITS.includes(unit)) refuse(`Choose a unit for ${m.name}.`);
    const low = price(e.unitPrice, m.name);
    const high = e.unitPriceHigh === null || e.unitPriceHigh === void 0 || String(e.unitPriceHigh).trim() === "" ? null : price(e.unitPriceHigh, m.name);
    if (high && high.lt(low)) refuse(`The high price for ${m.name} is below the low price.`);
    rows.push({ priceListId: list12.id, materialId: m.id, unit, unitPrice: low.toFixed(5), unitPriceHigh: high ? high.toFixed(5) : null, isPublic: e.isPublic ?? true, effectiveFrom, publishedById: ctx.actorId });
  }
  await tx.priceEntry.updateMany({ where: { priceListId: list12.id, materialId: { in: ids }, effectiveFrom: { lt: effectiveFrom }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: effectiveFrom } }] }, data: { effectiveTo: effectiveFrom } });
  await tx.priceEntry.createMany({ data: rows });
  const created = rows.map((r) => r.materialId);
  await ctx.audit({ eventType: "prices.published", aggregateType: "PriceList", aggregateId: list12.id, yardId: list12.yardId, after: { count: created.length, effectiveFrom } });
  return { id: list12.id, count: created.length, effectiveFrom };
}
var pricingTypeDefs = `
  input PublishPriceInput { materialId: ID!, unit: String, unitPrice: String!, unitPriceHigh: String, isPublic: Boolean }
  type PublishPricesResult { id: ID!, count: Int!, effectiveFrom: DateTime! }
`;
var pricingMutationDefs = `
  publishPrices(priceListId: ID!, entries: [PublishPriceInput!]!, effectiveFrom: String, idempotencyKey: String): PublishPricesResult
`;
var pricingResolvers = {
  Mutation: {
    publishPrices: (_, a, c) => runCommand(c, { name: "publishPrices", input: a, idempotencyKey: cleanKey(a.idempotencyKey), permission: "canManagePricing", aggregateType: "PriceList" }, (ctx) => publishPricesTx(ctx, a))
  }
};

// features/keystone/commands/onboarding.ts
var text5 = (v, max = 200) => typeof v === "string" ? v.trim().slice(0, max) : "";
async function onboardBusinessTx(ctx, input) {
  const { tx } = ctx;
  const template = input.template === "community_centre" ? "community_centre" : "scrap_yard";
  const b = input.business || {};
  const name = text5(b.name, 120);
  if (name.length < 2) refuse("Enter the business name.");
  const weightUnit = b.weightUnit === "kg" ? "kg" : "lb";
  const currencyCode = (text5(b.currencyCode, 3) || "USD").toUpperCase();
  if (!/^[A-Z]{3}$/.test(currencyCode)) refuse("Enter a three-letter currency code.");
  const timezone = text5(b.timezone, 60) || "America/New_York";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    refuse("Choose a real time zone.");
  }
  const isNonprofit = template === "community_centre" ? true : Boolean(b.isNonprofit);
  const business = {
    name,
    legalName: text5(b.legalName, 160),
    weightUnit,
    currencyCode,
    timezone,
    isNonprofit,
    ein: text5(b.ein, 20),
    supportEmail: text5(b.supportEmail, 254),
    supportPhone: text5(b.supportPhone, 40),
    about: text5(b.about, 2e3),
    onboardingStatus: "in_progress"
  };
  const existingSettings = await tx.businessSettings.findFirst();
  if (existingSettings) await tx.businessSettings.update({ where: { id: existingSettings.id }, data: business });
  else await tx.businessSettings.create({ data: { id: 1, ...business } });
  const roleIds = {};
  for (const r of STAFF_ROLES) {
    const flags = r.flags === "all" ? Object.fromEntries(ROLE_FLAGS.map((f2) => [f2, true])) : Object.fromEntries(ROLE_FLAGS.map((f2) => [f2, Boolean(r.flags[f2])]));
    const role = await tx.role.upsert({ where: { name: r.name }, create: { name: r.name, ...flags }, update: {} });
    roleIds[r.name] = role.id;
  }
  const rt = RULES_TEMPLATES[input.rulesTemplate || "general"] || RULES_TEMPLATES.general;
  let profile = await tx.rulesProfile.findFirst({ where: { template: rt.template, name: rt.name } });
  if (!profile) profile = await tx.rulesProfile.create({ data: { name: rt.name, region: rt.region, template: rt.template, ...rt.profile } });
  const yardInputs = [input.yard, ...Array.isArray(input.additionalYards) ? input.additionalYards : []].filter(Boolean).slice(0, 10);
  if (!yardInputs.length) refuse("Enter the yard name.");
  const codes = /* @__PURE__ */ new Set();
  const yardIds = [];
  for (const [i, y] of yardInputs.entries()) {
    const yardName = text5(y.name, 120);
    if (yardName.length < 2) refuse("Enter the yard name.");
    const code = (text5(y.code, 8) || (i === 0 ? "MAIN" : "")).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!code) refuse(`Enter a short code for ${yardName}, for example EAST.`);
    if (codes.has(code)) refuse(`Two yards use the code ${code}.`);
    codes.add(code);
    const payoutMethods = (Array.isArray(y.payoutMethods) && y.payoutMethods.length ? y.payoutMethods : ["cash", "check"]).filter((m) => ["cash", "check", "transfer"].includes(m));
    if (!payoutMethods.length) refuse(`Choose how ${yardName} pays sellers.`);
    const yardData = {
      name: yardName,
      addressLine1: text5(y.addressLine1),
      city: text5(y.city, 100),
      region: text5(y.region, 100),
      postalCode: text5(y.postalCode, 20),
      country: text5(y.country, 2) || "US",
      phone: text5(y.phone, 40),
      email: text5(y.email, 254),
      timezone,
      hours: y.hours || WEEKDAY_HOURS,
      payoutMethods,
      acceptsPublic: y.acceptsPublic ?? true,
      status: "active",
      scaleTypes: (Array.isArray(y.scaleTypes) && y.scaleTypes.length ? y.scaleTypes : ["truck", "floor"]).filter((k) => ["truck", "floor", "bench"].includes(k)),
      publicNotes: text5(y.publicNotes, 1e3),
      rulesProfileId: profile.id
    };
    let yard = await tx.yard.findUnique({ where: { code } });
    if (yard) yard = await tx.yard.update({ where: { id: yard.id }, data: yardData });
    else {
      let slug = slugify(yardName) || `yard-${code.toLowerCase()}`;
      if (await tx.yard.findUnique({ where: { slug } })) slug = `${slug}-${code.toLowerCase()}`;
      yard = await tx.yard.create({ data: { ...yardData, code, slug } });
    }
    yardIds.push(yard.id);
  }
  if (ctx.actorId) {
    const actor = await tx.user.findUnique({ where: { id: ctx.actorId }, include: { yards: { select: { id: true } } } });
    const missing = yardIds.filter((id) => !actor?.yards.some((x) => x.id === id));
    if (actor && missing.length) await tx.user.update({ where: { id: actor.id }, data: { yards: { connect: missing.map((id) => ({ id })) } } });
  }
  return { yardId: yardIds[0], yardIds, profileId: profile.id, template, weightUnit, rules: rt.template };
}
var templateMaterials = (t) => t === "community_centre" ? [...SCRAP_MATERIALS, ...COMMUNITY_MATERIALS] : SCRAP_MATERIALS;
async function onboardMaterialsTx(ctx, s1) {
  const { tx } = ctx;
  const { template, weightUnit } = s1;
  const rt = RULES_TEMPLATES[s1.rules];
  const profile = { id: s1.profileId };
  const categories = template === "community_centre" ? [...SCRAP_CATEGORIES, ...COMMUNITY_CATEGORIES] : SCRAP_CATEGORIES;
  const materials = templateMaterials(template);
  const catIds = {};
  for (const c of categories) {
    const row = await tx.materialCategory.upsert({ where: { slug: c.slug }, create: c, update: {} });
    catIds[c.slug] = row.id;
  }
  const matIds = {};
  let sort = 0;
  for (const m of materials) {
    sort += 10;
    const unit = weightUnit === "kg" && m.unit === "lb" ? "kg" : weightUnit === "kg" && m.unit === "net_ton" ? "metric_tonne" : m.unit;
    const row = await tx.material.upsert({
      where: { code: m.code },
      create: {
        code: m.code,
        name: m.name,
        slug: slugify(m.name),
        categoryId: catIds[m.category],
        specName: m.spec || "",
        description: m.description || "",
        preparationTips: m.tips || "",
        defaultUnit: unit,
        direction: m.direction || "pay_seller",
        isPublic: m.isPublic ?? true,
        isActive: true,
        acceptsFromPublic: m.acceptsFromPublic ?? true,
        sortOrder: sort
      },
      update: {}
    });
    matIds[m.code] = row.id;
  }
  for (const r of rt.restrictions) {
    const materialId = r.material ? matIds[r.material] : null;
    const categoryId = r.category ? catIds[r.category] : null;
    if (!materialId && !categoryId) continue;
    const exists = await tx.materialRestriction.findFirst({ where: { profileId: profile.id, materialId, categoryId, kind: r.kind } });
    if (exists) continue;
    await tx.materialRestriction.create({
      data: { profileId: profile.id, materialId, categoryId, label: r.label, kind: r.kind, requiredDocuments: r.requiredDocuments || [], forbidCash: Boolean(r.forbidCash), allowedMethods: r.allowedMethods || null, paymentHoldDays: r.paymentHoldDays ?? null, materialHoldDays: r.materialHoldDays ?? null, mailCheckOnly: Boolean(r.mailCheckOnly), publicNote: r.publicNote || "" }
    });
  }
  return { count: materials.length };
}
async function onboardPricesTx(ctx, s1) {
  const { tx } = ctx;
  const { weightUnit } = s1;
  const materials = templateMaterials(s1.template);
  const yard = await tx.yard.findUnique({ where: { id: s1.yardId } });
  const matIds = Object.fromEntries((await tx.material.findMany({ where: { code: { in: materials.map((m) => m.code) } }, select: { id: true, code: true } })).map((m) => [m.code, m.id]));
  const toUnitPrice = (m, factor = 1) => {
    let p = new import_decimal11.Decimal(m.price);
    if (weightUnit === "kg" && m.unit === "lb") p = p.times("2.20462");
    if (weightUnit === "kg" && m.unit === "net_ton") p = p.times("1.10231");
    return p.times(factor).toDecimalPlaces(m.unit === "each" || m.unit === "net_ton" ? 2 : 3).toFixed();
  };
  let published = 0;
  for (const yardId of s1.yardIds) {
    const y = await tx.yard.findUnique({ where: { id: yardId } });
    let board = y.boardPriceListId ? await tx.priceList.findUnique({ where: { id: y.boardPriceListId } }) : null;
    if (!board) {
      board = await tx.priceList.create({ data: { name: `${y.name} board`, kind: "board", yardId: y.id, isActive: true } });
      await tx.yard.update({ where: { id: y.id }, data: { boardPriceListId: board.id } });
    }
    if (await tx.priceEntry.count({ where: { priceListId: board.id } })) continue;
    const r = await publishPricesTx(ctx, {
      priceListId: board.id,
      entries: materials.map((m) => ({ materialId: matIds[m.code], unitPrice: toUnitPrice(m), unitPriceHigh: m.high ? toUnitPrice({ ...m, price: m.high }) : null, isPublic: m.isPublic ?? true }))
    });
    published += r.count;
  }
  for (const t of TIER_LISTS) {
    let list12 = await tx.priceList.findFirst({ where: { name: t.name, kind: "tier" } });
    if (!list12) list12 = await tx.priceList.create({ data: { name: t.name, kind: "tier", yardId: yard.id, isActive: true } });
    if (await tx.priceEntry.count({ where: { priceListId: list12.id } })) continue;
    const r = await publishPricesTx(ctx, {
      priceListId: list12.id,
      entries: materials.filter((m) => (m.direction || "pay_seller") === "pay_seller" && m.unit !== "each").map((m) => ({ materialId: matIds[m.code], unitPrice: toUnitPrice(m, 1 + t.premiumPercent / 100), isPublic: false }))
    });
    published += r.count;
  }
  return { published };
}
async function onboardEquipmentTx(ctx, s1, input) {
  const { tx } = ctx;
  const { weightUnit, template } = s1;
  const yard = { id: s1.yardId };
  const typeIds = {};
  for (const c of CONTAINER_TYPES) {
    const row = await tx.containerType.upsert({ where: { slug: c.slug }, create: { ...c, description: c.suitableFor, isPublic: true }, update: {} });
    typeIds[c.slug] = row.id;
  }
  for (const f2 of CONTAINER_FLEET) {
    for (let i = 1; i <= f2.count; i++) {
      const number = `${f2.prefix}-${String(i).padStart(3, "0")}`;
      await tx.container.upsert({ where: { number }, create: { number, typeId: typeIds[f2.type], homeYardId: yard.id, status: "in_yard", tareWeight: weightUnit === "kg" ? new import_decimal11.Decimal(f2.tare).div("2.20462").toFixed(0) : f2.tare }, update: {} });
    }
  }
  const trucks = [{ name: "Roll-off 1", plate: "", kind: "roll_off" }, { name: "Flatbed 1", plate: "", kind: "flatbed" }];
  for (const t of trucks) if (!await tx.truck.findFirst({ where: { yardId: yard.id, name: t.name } })) await tx.truck.create({ data: { ...t, yardId: yard.id, isActive: true } });
  for (const yardId of s1.yardIds) {
    const y = await tx.yard.findUnique({ where: { id: yardId } });
    const kinds = Array.isArray(y.scaleTypes) && y.scaleTypes.length ? y.scaleTypes : ["truck", "floor"];
    for (const kind of kinds) {
      const scaleName = kind === "truck" ? "Truck scale" : kind === "floor" ? "Floor scale" : "Bench scale";
      if (!await tx.scale.findFirst({ where: { yardId, name: scaleName } })) await tx.scale.create({ data: { name: scaleName, kind, yardId, isActive: true } });
    }
    if (!await tx.cashDrawer.findFirst({ where: { yardId } })) await tx.cashDrawer.create({ data: { name: "Front counter", yardId, isActive: true } });
  }
  if (input.cardProvider !== "none") {
    await tx.paymentProvider.upsert({ where: { code: "pp_stripe" }, create: { code: "pp_stripe", name: "Stripe", isInstalled: true }, update: { isInstalled: true } });
  }
  await tx.businessSettings.updateMany({ data: { onboardingStatus: "completed" } });
  await ctx.audit({ eventType: "onboarding.completed", aggregateType: "BusinessSettings", aggregateId: "1", yardId: yard.id, after: { template, rules: s1.rules } });
  return { containers: CONTAINER_FLEET.reduce((s, f2) => s + f2.count, 0) };
}
async function runOnboarding(c, input, idempotencyKey) {
  const key = cleanKey(idempotencyKey);
  const opts2 = (step) => ({ name: `runOnboarding.${step}`, input, idempotencyKey: key ? `${key}:${step}` : null, permission: "canManageOnboarding" });
  const s1 = await runCommand(c, opts2("business"), (ctx) => onboardBusinessTx(ctx, input));
  const s2 = await runCommand(c, opts2("materials"), (ctx) => onboardMaterialsTx(ctx, s1));
  const s32 = await runCommand(c, opts2("prices"), (ctx) => onboardPricesTx(ctx, s1));
  const s4 = await runCommand(c, opts2("equipment"), (ctx) => onboardEquipmentTx(ctx, s1, input));
  const yard = await c.sudo().prisma.yard.findUnique({ where: { id: s1.yardId } });
  return { id: yard.id, yardSlug: yard.slug, yards: s1.yardIds.length, template: s1.template, materials: s2.count, pricesPublished: s32.published, roles: STAFF_ROLES.length, containers: s4.containers };
}
var onboardingTypeDefs = `
  input OnboardingBusinessInput { name: String!, legalName: String, weightUnit: String, currencyCode: String, timezone: String, isNonprofit: Boolean, ein: String, supportEmail: String, supportPhone: String, about: String }
  input OnboardingYardInput { name: String!, code: String, acceptsPublic: Boolean, scaleTypes: [String!], publicNotes: String, addressLine1: String, city: String, region: String, postalCode: String, country: String, phone: String, email: String, payoutMethods: [String!], hours: JSON }
  input RunOnboardingInput { template: String!, business: OnboardingBusinessInput!, yard: OnboardingYardInput!, additionalYards: [OnboardingYardInput!], rulesTemplate: String, cardProvider: String }
  type OnboardingResult { id: ID!, yardSlug: String!, yards: Int!, template: String!, materials: Int!, pricesPublished: Int!, roles: Int!, containers: Int! }
`;
var onboardingMutationDefs = `
  runOnboarding(data: RunOnboardingInput!, idempotencyKey: String): OnboardingResult
`;
var onboardingResolvers = {
  Mutation: {
    runOnboarding: (_, a, c) => runOnboarding(c, a.data, a.idempotencyKey)
  }
};

// features/keystone/commands/index.ts
init_staff_boards();

// features/keystone/commands/staff-desks.ts
init_access();
init_command();
init_staff_boards();
var db3 = (c) => c.sudo().prisma;
var DAY3 = 864e5;
var staffOnly2 = (c, ...flags) => {
  if (!isStaff(c.session)) throw new CommandError("Staff only.", "FORBIDDEN");
  if (flags.length && !flags.some((f2) => hasFlag(c.session, f2))) throw new CommandError("Your role cannot see this.", "FORBIDDEN");
};
async function settlementPayouts(prisma) {
  const rows = await prisma.payout.findMany({
    where: { settlementId: { not: null }, status: "ready" },
    include: { account: { select: { id: true, name: true } }, settlement: { select: { id: true, number: true } } },
    orderBy: { createdAt: "asc" },
    take: 200
  });
  return rows.map((p) => ({ payoutId: p.id, settlementId: p.settlementId, settlementNumber: p.settlement?.number ?? null, accountId: p.accountId, accountName: p.account?.name || null, amountCents: p.amountCents, createdAt: p.createdAt }));
}
async function shipmentsToLoad(prisma, yardId) {
  const rows = await prisma.shipment.findMany({
    where: { status: "scheduled", order: { yardId, status: { in: ["confirmed", "in_fulfilment"] } } },
    include: { order: { include: { account: { select: { name: true } }, lines: { select: { materialName: true, weight: true, shippedWeight: true } } } } },
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    take: 100
  });
  return rows.map((s) => ({
    shipmentId: s.id,
    number: s.number,
    orderNumber: s.order?.number ?? null,
    buyerName: s.order?.account?.name || null,
    carrier: s.carrier || "",
    truckPlate: s.truckPlate || "",
    scheduledFor: s.scheduledFor,
    materials: (s.order?.lines || []).map((l) => `${l.materialName} ${String(l.weight)}`)
  }));
}
async function dispatchDrivers(prisma, yardId) {
  const rows = await prisma.user.findMany({ where: { role: { canDriveJobs: true }, OR: [{ yards: { some: { id: yardId } } }, { role: { canManageSettings: true } }] }, select: { id: true, name: true }, orderBy: { name: "asc" }, take: 200 });
  return rows.map((u) => ({ id: u.id, name: u.name }));
}
async function inventoryReviewQueue(prisma, yardId) {
  const rows = await prisma.inventoryMovement.findMany({ where: { yardId, needsReview: true }, include: { material: { select: { name: true } } }, orderBy: { occurredAt: "desc" }, take: 200 });
  if (!rows.length) return [];
  const seen = new Set((await prisma.auditEvent.findMany({ where: { eventType: "inventory.reviewed", aggregateId: { in: rows.map((r) => r.id) } }, select: { aggregateId: true } })).map((e) => e.aggregateId));
  return rows.filter((r) => !seen.has(r.id)).map((r) => ({ movementId: r.id, materialName: r.material?.name || "", kind: r.kind, weightDelta: String(r.weightDelta), weightAfter: String(r.weightAfter), reason: r.reason || "", occurredAt: r.occurredAt }));
}
var person = (s) => s ? `${s.firstName} ${s.lastName}`.trim() : null;
async function jobCards(prisma, scope, now = /* @__PURE__ */ new Date()) {
  const rows = await prisma.dispatchJob.findMany({
    where: { ...scope.yardId ? { yardId: scope.yardId } : {}, ...scope.driverId ? { driverId: scope.driverId } : {}, OR: [{ status: { in: ["planned", "assigned", "en_route", "on_site"] } }, { completedAt: { gte: new Date(now.getTime() - 7 * DAY3) } }, { status: "cancelled", updatedAt: { gte: new Date(now.getTime() - 7 * DAY3) } }] },
    include: {
      yard: { select: { name: true, timezone: true } },
      driver: { select: { id: true, name: true } },
      truck: { select: { id: true, name: true, plate: true } },
      dropContainer: { select: { number: true } },
      pickContainer: { select: { number: true } },
      site: true,
      request: { include: { account: { select: { name: true } }, seller: { select: { firstName: true, lastName: true, phone: true } }, containerType: { select: { id: true, name: true } }, site: true } },
      shipment: { include: { order: { include: { account: { select: { name: true } } } } } }
    },
    orderBy: [{ scheduledDate: "asc" }, { sequence: "asc" }, { number: "asc" }],
    take: 300
  });
  return rows.map((j) => {
    const site = j.site || j.request?.site;
    return {
      jobId: j.id,
      number: j.number,
      kind: j.kind,
      status: j.status,
      scheduledDate: j.scheduledDate,
      sequence: j.sequence || 0,
      yardName: j.yard?.name || "",
      timezone: j.yard?.timezone || null,
      driverId: j.driver?.id || null,
      driverName: j.driver?.name || null,
      truckId: j.truck?.id || null,
      truckName: j.truck ? `${j.truck.name}${j.truck.plate ? ` (${j.truck.plate})` : ""}` : null,
      dropContainerNumber: j.dropContainer?.number || null,
      pickContainerNumber: j.pickContainer?.number || null,
      containerTypeId: j.request?.containerType?.id || null,
      containerTypeName: j.request?.containerType?.name || null,
      customerName: j.request?.account?.name || person(j.request?.seller) || j.shipment?.order?.account?.name || null,
      requestNumber: j.request?.number ?? null,
      address: site ? [site.addressLine1, site.addressLine2, site.city, site.region, site.postalCode].filter(Boolean).join(", ") : j.shipment?.order?.shipTo || "",
      contact: site ? [site.contactName, site.contactPhone].filter(Boolean).join(" \xB7 ") : j.request?.seller?.phone || "",
      notes: [j.request?.itemsDescription, j.request?.accessNotes || site?.accessNotes].filter(Boolean).join(" \xB7 "),
      startedAt: j.startedAt,
      arrivedAt: j.arrivedAt,
      completedAt: j.completedAt,
      failureReason: j.failureReason || "",
      driverNotes: j.driverNotes || "",
      signedName: j.signedName || ""
    };
  });
}
var day = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? /* @__PURE__ */ new Date(`${value}T12:00:00Z`) : null;
async function yardNumbers(prisma, yardId, from, to) {
  const yard = await prisma.yard.findUnique({ where: { id: yardId } });
  if (!yard) throw new CommandError("Yard not found.", "NOT_FOUND");
  const a = day(from);
  const b = day(to);
  if (!a || !b || b < a || b.getTime() - a.getTime() > 400 * DAY3) throw new CommandError("Choose a range of up to 400 days.", "COMMAND_REFUSED");
  const tz = yard.timezone || "America/New_York";
  const gte = startOfLocalDay(a, tz);
  const lt = new Date(startOfLocalDay(b, tz).getTime() + DAY3);
  const range = { gte, lt };
  const done = { in: ["completed", "settled"] };
  const lines = (direction) => prisma.ticketLine.groupBy({ by: ["materialName"], where: { ticket: { yardId, direction, status: done, completedAt: range } }, _sum: { payWeight: true, amountCents: true }, _count: { _all: true } });
  const [bought, shipped, tickets, voided, paid, collected, drawers] = await Promise.all([
    lines("inbound"),
    lines("outbound"),
    prisma.scaleTicket.groupBy({ by: ["direction"], where: { yardId, status: done, completedAt: range }, _count: { _all: true }, _sum: { totalCents: true } }),
    prisma.scaleTicket.count({ where: { yardId, status: "voided", updatedAt: range } }),
    prisma.payout.groupBy({ by: ["method"], where: { status: "paid", paidAt: range, ticket: { yardId } }, _count: { _all: true }, _sum: { amountCents: true } }),
    prisma.payment.groupBy({ by: ["method"], where: { status: "succeeded", receivedAt: range, invoice: { OR: [{ ticket: { yardId } }, { shipment: { order: { yardId } } }, { serviceRequest: { yardId } }] } }, _count: { _all: true }, _sum: { amountCents: true } }),
    prisma.cashDrawerSession.aggregate({ where: { status: "closed", closedAt: range, drawer: { yardId } }, _count: { _all: true }, _sum: { varianceCents: true } })
  ]);
  const material = (rows) => rows.map((r) => ({ label: r.materialName || "Other", count: r._count._all, weight: String(r._sum.payWeight ?? 0), cents: r._sum.amountCents || 0 })).sort((x, y) => y.cents - x.cents);
  const method = (rows) => rows.map((r) => ({ label: r.method || "other", count: r._count._all, weight: null, cents: r._sum.amountCents || 0 })).sort((x, y) => y.cents - x.cents);
  const of = (direction) => tickets.find((t) => t.direction === direction);
  return {
    from,
    to,
    bought: material(bought),
    shipped: material(shipped),
    paidOut: method(paid),
    collected: method(collected),
    inboundTickets: of("inbound")?._count._all || 0,
    inboundCents: of("inbound")?._sum.totalCents || 0,
    outboundTickets: of("outbound")?._count._all || 0,
    outboundCents: of("outbound")?._sum.totalCents || 0,
    voidedTickets: voided,
    drawersClosed: drawers._count._all,
    drawerVarianceCents: drawers._sum.varianceCents || 0
  };
}
var staffDeskTypeDefs = `
  type SettlementPayoutCard { payoutId: ID!, settlementId: ID, settlementNumber: Int, accountId: ID, accountName: String, amountCents: Int!, createdAt: DateTime }
  type ShipmentToLoad { shipmentId: ID!, number: Int, orderNumber: Int, buyerName: String, carrier: String!, truckPlate: String!, scheduledFor: DateTime, materials: [String!]! }
  type DispatchDriver { id: ID!, name: String! }
  type ReviewMovement { movementId: ID!, materialName: String!, kind: String!, weightDelta: String!, weightAfter: String!, reason: String!, occurredAt: DateTime }
  type JobCard { jobId: ID!, number: Int, kind: String!, status: String!, scheduledDate: DateTime, sequence: Int!, yardName: String!, timezone: String, driverId: ID, driverName: String, truckId: ID, truckName: String, dropContainerNumber: String, pickContainerNumber: String, containerTypeId: ID, containerTypeName: String, customerName: String, requestNumber: Int, address: String!, contact: String!, notes: String!, startedAt: DateTime, arrivedAt: DateTime, completedAt: DateTime, failureReason: String!, driverNotes: String!, signedName: String! }
  type NumberRow { label: String!, count: Int!, weight: String, cents: Int! }
  type YardNumbers { from: String!, to: String!, bought: [NumberRow!]!, shipped: [NumberRow!]!, paidOut: [NumberRow!]!, collected: [NumberRow!]!, inboundTickets: Int!, inboundCents: Int!, outboundTickets: Int!, outboundCents: Int!, voidedTickets: Int!, drawersClosed: Int!, drawerVarianceCents: Int! }
`;
var staffDeskQueryDefs = `
  settlementPayouts: [SettlementPayoutCard!]!
  shipmentsToLoad(yardId: ID!): [ShipmentToLoad!]!
  dispatchDrivers(yardId: ID!): [DispatchDriver!]!
  dispatchJobBoard(yardId: ID!): [JobCard!]!
  myDispatchJobs: [JobCard!]!
  inventoryReviewQueue(yardId: ID!): [ReviewMovement!]!
  yardNumbers(yardId: ID!, from: String!, to: String!): YardNumbers
`;
var staffDeskResolvers = {
  Query: {
    settlementPayouts: async (_, _a, c) => {
      staffOnly2(c, "canManageFinance", "canPaySellers");
      return settlementPayouts(db3(c));
    },
    shipmentsToLoad: async (_, { yardId }, c) => {
      staffOnly2(c, "canManageTickets", "canManageSales");
      requireYard(c.session, yardId);
      return shipmentsToLoad(db3(c), yardId);
    },
    dispatchDrivers: async (_, { yardId }, c) => {
      staffOnly2(c, "canManageDispatch");
      requireYard(c.session, yardId);
      return dispatchDrivers(db3(c), yardId);
    },
    dispatchJobBoard: async (_, { yardId }, c) => {
      staffOnly2(c, "canManageDispatch");
      requireYard(c.session, yardId);
      return jobCards(db3(c), { yardId });
    },
    myDispatchJobs: async (_, _a, c) => {
      staffOnly2(c, "canDriveJobs");
      return jobCards(db3(c), { driverId: c.session.itemId });
    },
    inventoryReviewQueue: async (_, { yardId }, c) => {
      staffOnly2(c, "canApproveVariances", "canManageInventory");
      requireYard(c.session, yardId);
      return inventoryReviewQueue(db3(c), yardId);
    },
    yardNumbers: async (_, { yardId, from, to }, c) => {
      staffOnly2(c, "canViewReports");
      requireYard(c.session, yardId);
      return yardNumbers(db3(c), yardId, from, to);
    }
  }
};

// features/keystone/commands/storefront-buyer.ts
var import_decimal14 = require("decimal.js");
init_command();
init_domain();

// features/keystone/commands/storefront-account.ts
var import_decimal13 = require("decimal.js");
init_command();
init_domain();
init_tickets();

// features/keystone/commands/storefront-seller.ts
var import_decimal12 = require("decimal.js");
init_command();
init_domain();
init_tickets();
init_tickets2();
var db4 = (c) => c.sudo().prisma;
var DAY4 = 864e5;
var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var PAYOUT_METHODS = ["cash", "check", "transfer"];
var VEHICLE_KINDS = ["car", "pickup", "box_truck", "trailer", "roll_off", "semi", "other"];
var ID_KINDS = ["drivers_license", "state_id", "passport", "military_id", "other"];
var notFound = (what) => {
  throw new CommandError(`${what} not found.`, "NOT_FOUND");
};
var text6 = (v, max = 200) => typeof v === "string" ? v.trim().slice(0, max) : "";
function requireUser(c) {
  const id = c.session?.itemId;
  if (!id) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
  return id;
}
async function sellerForUser(tx, userId) {
  return tx.seller.findFirst({ where: { userId } });
}
async function requireSeller(tx, userId) {
  if (!userId) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
  const seller = await sellerForUser(tx, userId);
  if (!seller) refuse("Add your name and date of birth on your profile first.");
  return seller;
}
function dayOf(value) {
  const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) refuse("Enter the date as YYYY-MM-DD.");
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime())) refuse("Enter a real date.");
  return d;
}
function todayIn(timezone, now = /* @__PURE__ */ new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone || "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    return dayOf(parts);
  } catch {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
}
async function registerCustomer(c, input) {
  const name = text6(input.name, 120);
  const email = text6(input.email, 254).toLowerCase();
  const phone = text6(input.phone, 40);
  const password2 = String(input.password || "");
  if (name.length < 2) refuse("Enter your full name.");
  if (!EMAIL.test(email)) refuse("Enter a valid email address.");
  if (password2.length < 10) refuse("Choose a password of at least 10 characters.");
  if (password2.length > 200) refuse("Choose a shorter password.");
  const prisma = db4(c);
  if (await prisma.user.findFirst({ where: { email } })) refuse("An account already uses this email. Sign in, or reset your password.");
  try {
    const user = await c.sudo().db.User.createOne({ data: { name, email, phone, password: password2 } });
    await prisma.auditEvent.create({ data: { eventKey: `registerCustomer:${user.id}`, eventType: "customer.registered", aggregateType: "User", aggregateId: user.id, actorId: user.id, reason: "", occurredAt: /* @__PURE__ */ new Date() } });
    return { id: user.id, name: user.name, email: user.email };
  } catch (error) {
    if (/unique/i.test(String(error?.message || "")) || error?.code === "P2002") refuse("An account already uses this email. Sign in, or reset your password.");
    throw error;
  }
}
async function upsertMySellerProfileTx(ctx, input) {
  const { tx } = ctx;
  const firstName = text6(input.firstName, 80);
  const lastName = text6(input.lastName, 80);
  if (!firstName || !lastName) refuse("Enter your first and last name as they appear on your ID.");
  let dateOfBirth = null;
  if (input.dateOfBirth) {
    dateOfBirth = dayOf(input.dateOfBirth);
    const age = (ctx.now.getTime() - dateOfBirth.getTime()) / (365.25 * DAY4);
    if (age < 0 || age > 120) refuse("Enter your real date of birth.");
  }
  const preferredPayout = input.preferredPayout || "cash";
  if (!PAYOUT_METHODS.includes(preferredPayout)) refuse("Choose cash, check or transfer.");
  const email = text6(input.email, 254).toLowerCase();
  if (email && !EMAIL.test(email)) refuse("Enter a valid email address.");
  let defaultNonprofitId = void 0;
  if (input.defaultNonprofitId !== void 0) {
    defaultNonprofitId = input.defaultNonprofitId || null;
    if (defaultNonprofitId) {
      const np = await tx.account.findUnique({ where: { id: defaultNonprofitId } });
      if (!np?.isNonprofit || !np.isPublicNonprofit || np.status !== "active") refuse("Choose one of the partner nonprofits.");
    }
  }
  const data = {
    firstName,
    lastName,
    searchName: normalizeName(firstName, lastName),
    phone: text6(input.phone, 40),
    email,
    addressLine1: text6(input.addressLine1),
    addressLine2: text6(input.addressLine2),
    city: text6(input.city, 100),
    region: text6(input.region, 100),
    postalCode: text6(input.postalCode, 20),
    preferredPayout
  };
  if (dateOfBirth) data.dateOfBirth = dateOfBirth;
  if (defaultNonprofitId !== void 0) data.defaultNonprofitId = defaultNonprofitId;
  const existing = await sellerForUser(tx, ctx.actorId);
  if (!existing) {
    if (!dateOfBirth) refuse("Enter your date of birth. Yards must check sellers are old enough.");
    const seller = await tx.seller.create({ data: { ...data, userId: ctx.actorId, status: "active", idVerification: "unverified" } });
    await ctx.audit({ eventType: "seller.registered", aggregateType: "Seller", aggregateId: seller.id, after: { firstName, lastName } });
    return seller;
  }
  if (existing.idVerification === "verified") {
    const sameDob = !dateOfBirth || !existing.dateOfBirth || new Date(existing.dateOfBirth).getTime() === dateOfBirth.getTime();
    if (existing.firstName !== firstName || existing.lastName !== lastName || !sameDob) refuse("The yard has checked your ID, so your name and date of birth are locked. Ask the yard to change them.");
  }
  await tx.seller.update({ where: { id: existing.id }, data });
  await ctx.audit({ eventType: "seller.profile_updated", aggregateType: "Seller", aggregateId: existing.id });
  return tx.seller.findUnique({ where: { id: existing.id } });
}
function shapeSeller(s) {
  if (!s) return null;
  return {
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    status: s.status,
    idVerification: s.idVerification,
    preferredPayout: s.preferredPayout,
    phone: s.phone || null,
    email: s.email || null,
    dateOfBirth: s.dateOfBirth ? new Date(s.dateOfBirth).toISOString().slice(0, 10) : null,
    addressLine1: s.addressLine1 || null,
    addressLine2: s.addressLine2 || null,
    city: s.city || null,
    region: s.region || null,
    postalCode: s.postalCode || null,
    defaultNonprofitId: s.defaultNonprofitId || null
  };
}
async function afterIdentitySubmitted(ctx, sellerId, docId) {
  const doc = await ctx.tx.identityDocument.findUnique({ where: { id: docId } });
  if (!doc || doc.sellerId !== sellerId) refuse("ID not found.");
  await ctx.tx.identityDocument.updateMany({ where: { sellerId, id: { not: docId }, isCurrent: true }, data: { isCurrent: false } });
  await ctx.tx.seller.update({ where: { id: sellerId }, data: { idVerification: "unverified" } });
  await ctx.audit({ eventType: "seller.id_submitted", aggregateType: "IdentityDocument", aggregateId: docId, after: { kind: doc.kind, expiresOn: doc.expiresOn } });
  return { id: docId };
}
async function submitMyIdentityDocument(c, input) {
  const userId = requireUser(c);
  const seller = await requireSeller(db4(c), userId);
  const kind = input.kind || "drivers_license";
  if (!ID_KINDS.includes(kind)) refuse("Choose the kind of ID.");
  const number = text6(input.number, 40);
  if (number.replace(/[^a-z0-9]/gi, "").length < 4) refuse("Enter the ID number.");
  if (!input.expiresOn) refuse("Enter the expiry date printed on the ID.");
  const expiresOn = dayOf(input.expiresOn);
  if (expiresOn.getTime() < todayIn(null).getTime()) refuse("This ID has expired. Yards cannot buy from an expired ID; add a current one.");
  const recent = await db4(c).identityDocument.count({ where: { sellerId: seller.id, createdAt: { gt: new Date(Date.now() - DAY4) } } });
  if (recent >= 5) refuse("You have added several IDs today. Ask the yard for help.");
  const data = { seller: { connect: { id: seller.id } }, kind, number, issuer: text6(input.issuer, 80), expiresOn, isCurrent: true };
  if (input.frontImage?.upload) data.frontImage = { upload: input.frontImage.upload };
  if (input.backImage?.upload) data.backImage = { upload: input.backImage.upload };
  const doc = await c.sudo().db.IdentityDocument.createOne({ data });
  await runCommand(c, { name: "submitMyIdentityDocument", input: { docId: doc.id }, requireSignIn: true }, (ctx) => afterIdentitySubmitted(ctx, seller.id, doc.id));
  return { id: doc.id, kind, issuer: data.issuer, last4: number.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase(), expiresOn, isCurrent: true, verified: false };
}
async function myIdentityStatus(prisma, userId, now = /* @__PURE__ */ new Date()) {
  const seller = await sellerForUser(prisma, userId);
  if (!seller) return { status: "missing", documents: [] };
  const docs = await prisma.identityDocument.findMany({ where: { sellerId: seller.id }, orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }], take: 20 });
  const current = docs.find((d) => d.isCurrent);
  const expired = current?.expiresOn && new Date(current.expiresOn) < now;
  const status2 = !current ? "missing" : expired ? "expired" : seller.idVerification === "verified" ? "verified" : "on_file";
  return {
    status: status2,
    documents: docs.map((d) => ({
      id: d.id,
      kind: d.kind,
      issuer: d.issuer || null,
      last4: String(d.numberNormalized || d.number || "").slice(-4) || null,
      expiresOn: d.expiresOn,
      isCurrent: d.isCurrent,
      verified: Boolean(d.verifiedAt),
      expired: Boolean(d.expiresOn && new Date(d.expiresOn) < now),
      hasFrontImage: Boolean(d.frontImage_id),
      hasBackImage: Boolean(d.backImage_id)
    }))
  };
}
async function upsertMyVehicleTx(ctx, id, input) {
  const seller = await requireSeller(ctx.tx, ctx.actorId);
  const plate = text6(input.plate, 16).replace(/\s+/g, "").toUpperCase();
  if (plate.length < 2) refuse("Enter the licence plate.");
  const kind = input.kind || "pickup";
  if (!VEHICLE_KINDS.includes(kind)) refuse("Choose the kind of vehicle.");
  const data = { plate, plateRegion: text6(input.plateRegion, 40).toUpperCase(), make: text6(input.make, 60), model: text6(input.model, 60), color: text6(input.color, 40), kind };
  if (id) {
    const v2 = await ctx.tx.vehicle.findUnique({ where: { id } });
    if (!v2 || v2.sellerId !== seller.id || v2.isRemoved) notFound("Vehicle");
    await ctx.tx.vehicle.update({ where: { id }, data });
    await ctx.audit({ eventType: "vehicle.updated", aggregateType: "Vehicle", aggregateId: id, after: data });
    return ctx.tx.vehicle.findUnique({ where: { id } });
  }
  const dup = await ctx.tx.vehicle.findFirst({ where: { sellerId: seller.id, plate, isRemoved: false } });
  if (dup) refuse("This vehicle is already on your account.");
  const count = await ctx.tx.vehicle.count({ where: { sellerId: seller.id, isRemoved: false } });
  if (count >= 20) refuse("You have 20 vehicles on file. Remove one first.");
  const v = await ctx.tx.vehicle.create({ data: { ...data, sellerId: seller.id } });
  await ctx.audit({ eventType: "vehicle.added", aggregateType: "Vehicle", aggregateId: v.id, after: data });
  return v;
}
async function removeMyVehicleTx(ctx, id) {
  const seller = await requireSeller(ctx.tx, ctx.actorId);
  const v = await ctx.tx.vehicle.findUnique({ where: { id } });
  if (!v || v.sellerId !== seller.id || v.isRemoved) notFound("Vehicle");
  await ctx.tx.vehicle.update({ where: { id }, data: { isRemoved: true } });
  await ctx.tx.visit.updateMany({ where: { vehicleId: id, status: "booked" }, data: { vehicleId: null } });
  await ctx.audit({ eventType: "vehicle.removed", aggregateType: "Vehicle", aggregateId: id });
  return { ...v, isRemoved: true };
}
var shapeVehicle = (v) => v ? { id: v.id, plate: v.plate || null, plateRegion: v.plateRegion || null, make: v.make || null, model: v.model || null, color: v.color || null, kind: v.kind } : null;
async function createMyVisitTx(ctx, input) {
  const { tx } = ctx;
  const seller = await requireSeller(tx, ctx.actorId);
  if (seller.status === "do_not_buy") refuse("The yard cannot book a visit for you online. Please call the yard.");
  const yard = await tx.yard.findFirst({ where: { OR: [{ slug: String(input.yardSlug || "") }, { id: String(input.yardSlug || "") }], status: "active" } });
  if (!yard) refuse("Choose a yard.");
  if (!yard.acceptsPublic) refuse("This yard does not buy from the public.");
  const planned = dayOf(input.plannedDate);
  const today = todayIn(yard.timezone, ctx.now);
  if (planned.getTime() < today.getTime()) refuse("Choose today or a later day.");
  if (planned.getTime() > today.getTime() + 30 * DAY4) refuse("Choose a day within the next 30 days.");
  const closure = await tx.yardClosure.findFirst({ where: { yardId: yard.id, isPartial: false, date: { gte: planned, lt: new Date(planned.getTime() + DAY4) } } });
  if (closure) refuse(`The yard is closed that day${closure.reason ? ` (${closure.reason})` : ""}. Choose another day.`);
  const { profile } = await yardRules(tx, yard.id);
  if (profile.requireGovernmentId) {
    const id = await currentIdentity(tx, seller.id);
    if (!id) refuse("This yard needs a government ID. Add your ID on the Identity page first.");
    if (id.expiresOn && new Date(id.expiresOn) < ctx.now) refuse("Your ID on file has expired. Add a current ID first.");
  }
  let vehicleId = input.vehicleId || null;
  if (vehicleId) {
    const v = await tx.vehicle.findUnique({ where: { id: vehicleId } });
    if (!v || v.sellerId !== seller.id || v.isRemoved) refuse("Choose one of your vehicles.");
  } else if (profile.requireVehiclePlate) {
    const any = await tx.vehicle.count({ where: { sellerId: seller.id, isRemoved: false } });
    if (!any) refuse("This yard records the vehicle plate. Add your vehicle first.");
  }
  const items = Array.isArray(input.expectedItems) ? input.expectedItems.slice(0, 40) : [];
  const expected = [];
  if (items.length) {
    const ids = [...new Set(items.map((i) => String(i.materialId || "")))].filter(Boolean);
    const materials = await tx.material.findMany({ where: { id: { in: ids }, isActive: true, isPublic: true } });
    const byId = new Map(materials.map((m) => [m.id, m]));
    for (const item of items) {
      const m = byId.get(String(item.materialId));
      if (!m) refuse("One of the materials is not bought here.");
      let w = null;
      if (item.estimatedWeight !== null && item.estimatedWeight !== void 0 && String(item.estimatedWeight).trim() !== "") {
        const d = new import_decimal12.Decimal(String(item.estimatedWeight).trim());
        if (!d.isFinite() || d.lte(0) || d.gt(1e6)) refuse("Enter a rough weight above zero.");
        w = d.toDecimalPlaces(2).toString();
      }
      expected.push({ materialId: m.id, materialName: m.name, unit: m.defaultUnit, estimatedWeight: w });
    }
  }
  const donatePercent = Math.trunc(Number(input.donatePercent || 0));
  if (donatePercent < 0 || donatePercent > 100) refuse("Choose a donation share from 0 to 100 percent.");
  let nonprofitId = null;
  let campaignId = null;
  if (donatePercent > 0) {
    if (input.campaignId) {
      const camp = await tx.donationCampaign.findUnique({ where: { id: input.campaignId } });
      if (!camp || !camp.isPublic || camp.status !== "active" || camp.endsOn && new Date(camp.endsOn) <= ctx.now) refuse("That campaign is not running.");
      campaignId = camp.id;
      nonprofitId = camp.accountId;
    } else nonprofitId = input.nonprofitId || seller.defaultNonprofitId || null;
    if (nonprofitId) {
      const np = await tx.account.findUnique({ where: { id: nonprofitId } });
      if (!np?.isNonprofit || !np.isPublicNonprofit || np.status !== "active") refuse("Choose one of the partner nonprofits.");
    } else {
      const settings = await businessSettings(tx);
      if (!settings.isNonprofit) refuse("Choose the nonprofit or campaign that receives your donation.");
    }
  }
  const open = await tx.visit.count({ where: { sellerId: seller.id, status: "booked", plannedDate: { gte: today } } });
  if (open >= 5) refuse("You already have 5 visits booked. Cancel one first.");
  let code = "";
  for (let i = 0; i < 6 && !code; i++) {
    const c = randomCode(6);
    if (!await tx.visit.findUnique({ where: { code: c } })) code = c;
  }
  if (!code) refuse("Please try again.");
  const visit = await tx.visit.create({ data: { sellerId: seller.id, yardId: yard.id, plannedDate: planned, vehicleId, expectedItems: expected, donatePercent, nonprofitId, campaignId, code, status: "booked" } });
  await ctx.audit({ eventType: "visit.booked", aggregateType: "Visit", aggregateId: visit.id, yardId: yard.id, after: { plannedDate: planned, items: expected.length, donatePercent } });
  return visit;
}
async function cancelMyVisitTx(ctx, id) {
  const seller = await requireSeller(ctx.tx, ctx.actorId);
  const v = await ctx.tx.visit.findUnique({ where: { id } });
  if (!v || v.sellerId !== seller.id) notFound("Visit");
  if (v.status === "booked" && visitExpiresAt(v.plannedDate) <= ctx.now) {
    await ctx.tx.visit.updateMany({ where: { id, status: "booked" }, data: { status: "expired" } });
    refuse("This visit has already expired.");
  }
  await compareAndSet(ctx.tx, "visit", id, "booked", { status: "cancelled" }, v.status === "arrived" ? "You have already checked in with this visit." : `This visit is ${v.status}.`);
  await ctx.audit({ eventType: "visit.cancelled", aggregateType: "Visit", aggregateId: id, yardId: v.yardId });
  return ctx.tx.visit.findUnique({ where: { id } });
}
async function shapeVisit(prisma, v, now = /* @__PURE__ */ new Date()) {
  if (!v) return null;
  const expiresAt = visitExpiresAt(new Date(v.plannedDate));
  let status2 = v.status;
  if (status2 === "booked" && expiresAt <= now) {
    await prisma.visit.updateMany({ where: { id: v.id, status: "booked" }, data: { status: "expired" } });
    status2 = "expired";
  }
  const yard = v.yard || (v.yardId ? await prisma.yard.findUnique({ where: { id: v.yardId } }) : null);
  const vehicle = v.vehicle || (v.vehicleId ? await prisma.vehicle.findUnique({ where: { id: v.vehicleId } }) : null);
  const nonprofit2 = v.nonprofitId ? await prisma.account.findUnique({ where: { id: v.nonprofitId }, select: { name: true } }) : null;
  const campaign = v.campaignId ? await prisma.donationCampaign.findUnique({ where: { id: v.campaignId }, select: { name: true } }) : null;
  const ticket = await prisma.scaleTicket.findFirst({ where: { visitId: v.id }, select: { id: true } });
  return {
    id: v.id,
    code: v.code,
    status: status2,
    plannedDate: new Date(v.plannedDate).toISOString().slice(0, 10),
    expiresAt,
    donatePercent: v.donatePercent || 0,
    nonprofitName: nonprofit2?.name || null,
    campaignName: campaign?.name || null,
    ticketId: ticket?.id || null,
    createdAt: v.createdAt,
    yard: yard ? { id: yard.id, name: yard.name, slug: yard.slug, timezone: yard.timezone || null, addressLine1: yard.addressLine1 || null, city: yard.city || null, region: yard.region || null, phone: yard.phone || null } : null,
    vehicle: vehicle ? { id: vehicle.id, plate: vehicle.plate || null, make: vehicle.make || null, model: vehicle.model || null } : null,
    expectedItems: Array.isArray(v.expectedItems) ? v.expectedItems : []
  };
}
async function myVisits(prisma, userId, now = /* @__PURE__ */ new Date()) {
  const seller = await sellerForUser(prisma, userId);
  if (!seller) return [];
  const rows = await prisma.visit.findMany({ where: { sellerId: seller.id }, include: { yard: true, vehicle: true }, orderBy: [{ plannedDate: "desc" }, { createdAt: "desc" }], take: 100 });
  return Promise.all(rows.map((v) => shapeVisit(prisma, v, now)));
}
async function myVisit(prisma, userId, id, now = /* @__PURE__ */ new Date()) {
  const seller = await sellerForUser(prisma, userId);
  const v = seller ? await prisma.visit.findUnique({ where: { id }, include: { yard: true, vehicle: true } }) : null;
  if (!v || v.sellerId !== seller.id) notFound("Visit");
  return shapeVisit(prisma, v, now);
}
function effectivePayoutStatus(p, now) {
  return p.status === "held" && p.releaseAt && new Date(p.releaseAt) <= now ? "ready" : p.status;
}
function payoutSummary(ticket, now) {
  if (ticket.totalCents < 0) {
    const inv = (ticket.invoices || [])[0];
    if (!inv) return null;
    return inv.status === "paid" ? "paid" : "amount_due";
  }
  const live = (ticket.payouts || []).filter((p) => p.status !== "cancelled").map((p) => effectivePayoutStatus(p, now));
  if (!live.length) return ticket.paymentMode === "on_account" ? "on_account" : null;
  for (const s of ["returned", "held", "ready", "pending"]) if (live.includes(s)) return s;
  return "paid";
}
async function myTickets(prisma, userId, args, now = /* @__PURE__ */ new Date()) {
  const settings = await businessSettings(prisma);
  const seller = await sellerForUser(prisma, userId);
  if (!seller) return { count: 0, currencyCode: settings.currencyCode || "USD", items: [] };
  await refreshDuePayouts(prisma, now);
  const where = { sellerId: seller.id, direction: "inbound" };
  if (args.status) {
    if (!["open", "completed", "settled", "voided"].includes(args.status)) refuse("Choose open, completed, settled or voided.");
    where.status = args.status;
  }
  if (args.from || args.to) {
    where.createdAt = {};
    if (args.from) where.createdAt.gte = dayOf(args.from);
    if (args.to) where.createdAt.lt = new Date(dayOf(args.to).getTime() + DAY4);
  }
  const take = Math.min(100, Math.max(1, Math.trunc(Number(args.take ?? 20))));
  const skip = Math.max(0, Math.trunc(Number(args.skip ?? 0)));
  const [count, rows] = await Promise.all([
    prisma.scaleTicket.count({ where }),
    prisma.scaleTicket.findMany({ where, include: { yard: true, payouts: true }, orderBy: [{ createdAt: "desc" }], take, skip })
  ]);
  const invoices = await prisma.invoice.findMany({ where: { ticketId: { in: rows.map((r) => r.id) }, kind: "fee_ticket", status: { not: "void" } } });
  return {
    count,
    currencyCode: settings.currencyCode || "USD",
    items: rows.map((t) => ({
      id: t.id,
      displayNumber: formatTicketNumber(t.yard.code, t.direction, t.number),
      status: t.status,
      completedAt: t.completedAt,
      createdAt: t.createdAt,
      totalCents: t.totalCents,
      isAdjustment: t.isAdjustment,
      payoutStatus: payoutSummary({ ...t, invoices: invoices.filter((i) => i.ticketId === t.id) }, now),
      yard: { name: t.yard.name, timezone: t.yard.timezone || null }
    }))
  };
}
async function myTicket(prisma, userId, id, now = /* @__PURE__ */ new Date()) {
  const seller = await sellerForUser(prisma, userId);
  const t = seller ? await prisma.scaleTicket.findUnique({ where: { id } }) : null;
  if (!t || t.sellerId !== seller.id) notFound("Ticket");
  await refreshDuePayouts(prisma, now, { ticketId: t.id });
  const receipt = await ticketReceipt(prisma, t.id);
  const invoice = t.totalCents < 0 ? await prisma.invoice.findFirst({ where: { ticketId: t.id, kind: "fee_ticket", status: { not: "void" } } }) : null;
  return {
    ...receipt,
    lookupCode: t.lookupCode,
    adjustsId: t.adjustsId || null,
    invoiceId: invoice?.id || null,
    amountDueCents: invoice ? Math.max(0, invoice.totalCents - invoice.paidCents) : null
  };
}
async function myPayouts(prisma, userId, now = /* @__PURE__ */ new Date()) {
  const settings = await businessSettings(prisma);
  const seller = await sellerForUser(prisma, userId);
  if (!seller) return { currencyCode: settings.currencyCode || "USD", items: [] };
  await refreshDuePayouts(prisma, now);
  const rows = await prisma.payout.findMany({ where: { sellerId: seller.id }, include: { ticket: { include: { yard: true } } }, orderBy: [{ createdAt: "desc" }], take: 200 });
  return {
    currencyCode: settings.currencyCode || "USD",
    items: rows.map((p) => ({
      id: p.id,
      amountCents: p.amountCents,
      status: p.status,
      method: p.method || null,
      allowedMethods: Array.isArray(p.allowedMethods) ? p.allowedMethods : [],
      checkNumber: p.checkNumber || null,
      releaseAt: p.releaseAt,
      paidAt: p.paidAt,
      returnReason: p.returnReason || null,
      replacesId: p.replacesId || null,
      createdAt: p.createdAt,
      ticket: p.ticket ? { id: p.ticket.id, displayNumber: formatTicketNumber(p.ticket.yard.code, p.ticket.direction, p.ticket.number) } : null,
      yard: p.ticket?.yard ? { name: p.ticket.yard.name, timezone: p.ticket.yard.timezone || null } : null
    }))
  };
}
async function mySellerOverview(prisma, userId, now = /* @__PURE__ */ new Date()) {
  const settings = await businessSettings(prisma);
  const base = { currencyCode: settings.currencyCode || "USD", weightUnit: settings.weightUnit || "lb" };
  const seller = await sellerForUser(prisma, userId);
  if (!seller) return { seller: null, lifetimeWeight: "0", lifetimePaidCents: 0, pendingCents: 0, heldCents: 0, identityOnFile: false, vehicleCount: 0, nextVisit: null, ticketCount: 0, ...base };
  await refreshDuePayouts(prisma, now);
  const [weight2, paid, ready, held, id, vehicles, tickets] = await Promise.all([
    prisma.ticketLine.aggregate({ where: { direction: "pay_seller", ticket: { sellerId: seller.id, direction: "inbound", status: { in: ["completed", "settled"] } } }, _sum: { payWeight: true } }),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: "paid" }, _sum: { amountCents: true } }),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: { in: ["ready", "pending"] } }, _sum: { amountCents: true } }),
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: "held" }, _sum: { amountCents: true } }),
    currentIdentity(prisma, seller.id),
    prisma.vehicle.count({ where: { sellerId: seller.id, isRemoved: false } }),
    prisma.scaleTicket.count({ where: { sellerId: seller.id, direction: "inbound", status: { not: "voided" } } })
  ]);
  const upcoming = await prisma.visit.findMany({ where: { sellerId: seller.id, status: "booked" }, include: { yard: true, vehicle: true }, orderBy: [{ plannedDate: "asc" }], take: 10 });
  let nextVisit = null;
  for (const v of upcoming) {
    const shaped = await shapeVisit(prisma, v, now);
    if (shaped.status === "booked") {
      nextVisit = shaped;
      break;
    }
  }
  return {
    seller: shapeSeller(seller),
    lifetimeWeight: String(weight2._sum.payWeight || "0"),
    lifetimePaidCents: paid._sum.amountCents || 0,
    pendingCents: ready._sum.amountCents || 0,
    heldCents: held._sum.amountCents || 0,
    identityOnFile: Boolean(id && (!id.expiresOn || new Date(id.expiresOn) >= now)),
    vehicleCount: vehicles,
    ticketCount: tickets,
    nextVisit,
    ...base
  };
}
async function myDonations(prisma, userId, year) {
  const seller = await sellerForUser(prisma, userId);
  if (!seller) return [];
  const where = { sellerId: seller.id };
  if (year) where.createdAt = { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) };
  const rows = await prisma.donation.findMany({ where, include: { account: true, campaign: true, ticket: { include: { yard: true } } }, orderBy: [{ createdAt: "desc" }], take: 500 });
  return rows.map((d) => ({
    id: d.id,
    receiptNumber: d.receiptNumber || null,
    status: d.status,
    kind: d.kind,
    amountCents: d.kind === "goods_donation" ? null : d.amountCents,
    weight: String(d.weight || "0"),
    nonprofitName: d.account?.name || null,
    campaignName: d.campaign?.name || null,
    date: d.ticket?.completedAt || d.createdAt,
    ticket: d.ticket ? { id: d.ticket.id, displayNumber: formatTicketNumber(d.ticket.yard.code, d.ticket.direction, d.ticket.number) } : null
  }));
}
async function mySellerYearSummary(prisma, userId, year) {
  if (!Number.isInteger(year) || year < 2e3 || year > 2100) refuse("Choose a year.");
  const settings = await businessSettings(prisma);
  const seller = await sellerForUser(prisma, userId);
  const empty = { year, currencyCode: settings.currencyCode || "USD", weightUnit: settings.weightUnit || "lb", ticketCount: 0, totalWeight: "0", totalCents: 0, paidCents: 0, donatedCents: 0, materials: [], csv: "" };
  if (!seller) return { ...empty, csv: toCsv(["Material", "Weight", "Unit", "Amount"], []) };
  const start = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1));
  const tickets = await prisma.scaleTicket.findMany({ where: { sellerId: seller.id, direction: "inbound", status: { in: ["completed", "settled"] }, completedAt: { gte: start, lt: end } }, include: { lines: true } });
  const byMaterial = /* @__PURE__ */ new Map();
  let totalWeight = new import_decimal12.Decimal(0);
  let totalCents = 0;
  for (const t of tickets) {
    totalCents += t.totalCents;
    for (const l of t.lines) {
      const key = `${l.materialName}|${l.unit}`;
      const row = byMaterial.get(key) || { materialName: l.materialName, unit: l.unit, weight: new import_decimal12.Decimal(0), quantity: 0, amountCents: 0 };
      row.weight = row.weight.plus(String(l.payWeight || "0"));
      row.quantity += l.quantity || 0;
      row.amountCents += l.amountCents;
      byMaterial.set(key, row);
      totalWeight = totalWeight.plus(String(l.payWeight || "0"));
    }
  }
  const [paid, donated] = await Promise.all([
    prisma.payout.aggregate({ where: { sellerId: seller.id, status: "paid", paidAt: { gte: start, lt: end } }, _sum: { amountCents: true } }),
    prisma.donation.aggregate({ where: { sellerId: seller.id, status: { in: ["credited", "disbursed"] }, createdAt: { gte: start, lt: end } }, _sum: { amountCents: true } })
  ]);
  const materials = [...byMaterial.values()].sort((a, b) => a.materialName.localeCompare(b.materialName)).map((m) => ({ materialName: m.materialName, unit: m.unit, weight: m.weight.toFixed(2), quantity: m.quantity, amountCents: m.amountCents }));
  const csv = toCsv(["Material", "Unit", "Weight", "Quantity", `Amount (${settings.currencyCode || "USD"})`], materials.map((m) => [m.materialName, m.unit, m.weight, m.quantity, (m.amountCents / 100).toFixed(2)]));
  return { ...empty, ticketCount: tickets.length, totalWeight: totalWeight.toFixed(2), totalCents, paidCents: paid._sum.amountCents || 0, donatedCents: donated._sum.amountCents || 0, materials, csv };
}
async function myApplications(prisma, userId) {
  const rows = await prisma.accountApplication.findMany({ where: { applicantId: userId }, include: { account: true }, orderBy: [{ createdAt: "desc" }], take: 100 });
  return rows.map((a) => ({ id: a.id, kind: a.kind, businessName: a.businessName, status: a.status, decisionReason: a.decisionReason || null, decidedAt: a.decidedAt, createdAt: a.createdAt, accountSlug: a.status === "approved" ? a.account?.slug || null : null }));
}
function shapeRequest(r) {
  return {
    id: r.id,
    number: r.number,
    kind: r.kind,
    status: r.status,
    feeCents: r.feeCents,
    quoteNote: r.quoteNote || null,
    quoteAcceptedAt: r.quoteAcceptedAt,
    decisionReason: r.decisionReason || null,
    preferredDate: r.preferredDate,
    preferredWindow: r.preferredWindow,
    itemsDescription: r.itemsDescription || null,
    accessNotes: r.accessNotes || null,
    photos: Array.isArray(r.photos) ? r.photos : [],
    createdAt: r.createdAt,
    chargeToAccount: Boolean(r.chargeToAccount),
    canPay: r.status === "awaiting_payment" && r.feeCents > 0,
    canAcceptQuote: r.kind === "public_pickup" && r.status === "requested" && !r.quoteAcceptedAt && r.quoteNote !== null && r.updatedAt > r.createdAt,
    canCancel: ["requested", "awaiting_payment", "approved", "scheduled"].includes(r.status) && !["en_route", "on_site", "completed", "failed"].includes(r.job?.status),
    yard: r.yard ? { id: r.yard.id, name: r.yard.name, phone: r.yard.phone || null } : null,
    site: r.site ? { id: r.site.id, name: r.site.name, addressLine1: r.site.addressLine1, addressLine2: r.site.addressLine2 || null, city: r.site.city, region: r.site.region || null, postalCode: r.site.postalCode || null } : null,
    containerTypeName: r.containerType?.name || null,
    containerNumber: r.container?.number || null,
    job: r.job ? { scheduledDate: r.job.scheduledDate, status: r.job.status, driverNotes: r.job.driverNotes || null, completedAt: r.job.completedAt, failureReason: r.job.failureReason || null, photos: Array.isArray(r.job.photos) ? r.job.photos : [] } : null
  };
}
var REQUEST_INCLUDE = { yard: true, site: true, job: true, containerType: true, container: true };
async function myServiceRequests(prisma, userId) {
  const rows = await prisma.serviceRequest.findMany({ where: { requestedById: userId, accountId: null }, include: REQUEST_INCLUDE, orderBy: [{ createdAt: "desc" }], take: 100 });
  return rows.map(shapeRequest);
}
async function myServiceRequest(prisma, userId, id) {
  const r = await prisma.serviceRequest.findUnique({ where: { id }, include: REQUEST_INCLUDE });
  if (!r || r.requestedById !== userId || r.accountId) notFound("Request");
  return shapeRequest(r);
}
async function myAccounts(prisma, userId) {
  const rows = await prisma.accountContact.findMany({ where: { userId, status: "active", account: { status: { in: ["active", "suspended"] } } }, include: { account: true }, orderBy: [{ createdAt: "asc" }] });
  return rows.map((c) => ({ id: c.account.id, slug: c.account.slug, name: c.account.name, status: c.account.status, role: c.role, isSupplier: c.account.isSupplier, isBuyer: c.account.isBuyer, isNonprofit: c.account.isNonprofit }));
}
var sellerTypeDefs = `
  type RegisteredCustomer { id: ID!, name: String!, email: String! }
  type MySeller { id: ID!, firstName: String!, lastName: String!, status: String!, idVerification: String!, preferredPayout: String, phone: String, email: String, dateOfBirth: String, addressLine1: String, addressLine2: String, city: String, region: String, postalCode: String, defaultNonprofitId: ID }
  input MySellerProfileInput { firstName: String!, lastName: String!, dateOfBirth: String, phone: String, email: String, addressLine1: String, addressLine2: String, city: String, region: String, postalCode: String, preferredPayout: String, defaultNonprofitId: ID }
  input MyIdentityDocumentInput { kind: String!, number: String!, issuer: String, expiresOn: String!, frontImage: ImageFieldInput, backImage: ImageFieldInput }
  type MyIdentityDocument { id: ID!, kind: String!, issuer: String, last4: String, expiresOn: DateTime, isCurrent: Boolean!, verified: Boolean!, expired: Boolean, hasFrontImage: Boolean, hasBackImage: Boolean }
  type MyIdentityStatus { status: String!, documents: [MyIdentityDocument!]! }
  input MyVehicleInput { plate: String!, plateRegion: String, make: String, model: String, color: String, kind: String }
  type MyVehicle { id: ID!, plate: String, plateRegion: String, make: String, model: String, color: String, kind: String! }
  input ExpectedItemInput { materialId: ID!, estimatedWeight: String }
  input CreateMyVisitInput { yardSlug: String!, plannedDate: String!, vehicleId: ID, expectedItems: [ExpectedItemInput!], donatePercent: Int, nonprofitId: ID, campaignId: ID }
  type MyVisitYard { id: ID!, name: String!, slug: String!, timezone: String, addressLine1: String, city: String, region: String, phone: String }
  type MyVisitVehicle { id: ID!, plate: String, make: String, model: String }
  type MyVisit { id: ID!, code: String!, status: String!, plannedDate: String!, expiresAt: DateTime!, donatePercent: Int!, nonprofitName: String, campaignName: String, ticketId: ID, createdAt: DateTime, yard: MyVisitYard, vehicle: MyVisitVehicle, expectedItems: JSON }
  type MyTicketYard { name: String!, timezone: String }
  type MyTicketSummary { id: ID!, displayNumber: String!, status: String!, completedAt: DateTime, createdAt: DateTime, totalCents: Int!, isAdjustment: Boolean!, payoutStatus: String, yard: MyTicketYard }
  type MyTicketPage { count: Int!, currencyCode: String!, items: [MyTicketSummary!]! }
  type TicketRef { id: ID!, displayNumber: String! }
  type MyPayout { id: ID!, amountCents: Int!, status: String!, method: String, allowedMethods: [String!]!, checkNumber: String, releaseAt: DateTime, paidAt: DateTime, returnReason: String, replacesId: ID, createdAt: DateTime, ticket: TicketRef, yard: MyTicketYard }
  type MyPayoutPage { currencyCode: String!, items: [MyPayout!]! }
  type MySellerOverview { seller: MySeller, lifetimeWeight: String!, lifetimePaidCents: Int!, pendingCents: Int!, heldCents: Int!, identityOnFile: Boolean!, vehicleCount: Int!, ticketCount: Int!, nextVisit: MyVisit, currencyCode: String!, weightUnit: String! }
  type MyDonation { id: ID!, receiptNumber: String, status: String!, kind: String!, amountCents: Int, weight: String!, nonprofitName: String, campaignName: String, date: DateTime, ticket: TicketRef }
  type YearMaterialTotal { materialName: String!, unit: String!, weight: String!, quantity: Int!, amountCents: Int! }
  type SellerYearSummary { year: Int!, currencyCode: String!, weightUnit: String!, ticketCount: Int!, totalWeight: String!, totalCents: Int!, paidCents: Int!, donatedCents: Int!, materials: [YearMaterialTotal!]!, csv: String! }
  type MyApplication { id: ID!, kind: String!, businessName: String!, status: String!, decisionReason: String, decidedAt: DateTime, createdAt: DateTime, accountSlug: String }
  type RequestYard { id: ID!, name: String!, phone: String }
  type RequestSite { id: ID!, name: String, addressLine1: String, addressLine2: String, city: String, region: String, postalCode: String }
  type RequestJob { scheduledDate: DateTime, status: String!, driverNotes: String, completedAt: DateTime, failureReason: String, photos: JSON }
  type MyServiceRequest {
    id: ID!, number: Int, kind: String!, status: String!, feeCents: Int!, quoteNote: String, quoteAcceptedAt: DateTime, decisionReason: String, preferredDate: DateTime, preferredWindow: String,
    itemsDescription: String, accessNotes: String, photos: JSON, createdAt: DateTime, chargeToAccount: Boolean!, canPay: Boolean!, canAcceptQuote: Boolean!, canCancel: Boolean!,
    yard: RequestYard, site: RequestSite, containerTypeName: String, containerNumber: String, job: RequestJob
  }
  type MyAccount { id: ID!, slug: String!, name: String!, status: String!, role: String!, isSupplier: Boolean!, isBuyer: Boolean!, isNonprofit: Boolean! }
`;
var sellerQueryDefs = `
  mySellerOverview: MySellerOverview
  myIdentityStatus: MyIdentityStatus
  myVehicles: [MyVehicle!]!
  myVisits: [MyVisit!]!
  myVisit(id: ID!): MyVisit
  myTickets(status: String, from: String, to: String, take: Int, skip: Int): MyTicketPage!
  myTicket(id: ID!): TicketReceipt
  myPayouts: MyPayoutPage!
  myDonations(year: Int): [MyDonation!]!
  mySellerYearSummary(year: Int!): SellerYearSummary!
  myApplications: [MyApplication!]!
  myServiceRequests: [MyServiceRequest!]!
  myServiceRequest(id: ID!): MyServiceRequest
  myAccounts: [MyAccount!]!
`;
var sellerMutationDefs = `
  registerCustomer(name: String!, email: String!, phone: String, password: String!): RegisteredCustomer
  upsertMySellerProfile(data: MySellerProfileInput!): MySeller
  submitMyIdentityDocument(data: MyIdentityDocumentInput!): MyIdentityDocument
  upsertMyVehicle(id: ID, data: MyVehicleInput!): MyVehicle
  removeMyVehicle(id: ID!): MyVehicle
  createMyVisit(data: CreateMyVisitInput!, idempotencyKey: String): MyVisit
  cancelMyVisit(id: ID!): MyVisit
`;
var signedIn = (c) => requireUser(c);
var sellerResolvers = {
  Query: {
    mySellerOverview: (_, _a, c) => mySellerOverview(db4(c), signedIn(c)),
    myIdentityStatus: (_, _a, c) => myIdentityStatus(db4(c), signedIn(c)),
    myVehicles: async (_, _a, c) => {
      const seller = await sellerForUser(db4(c), signedIn(c));
      if (!seller) return [];
      const rows = await db4(c).vehicle.findMany({ where: { sellerId: seller.id, isRemoved: false }, orderBy: [{ createdAt: "asc" }] });
      return rows.map(shapeVehicle);
    },
    myVisits: (_, _a, c) => myVisits(db4(c), signedIn(c)),
    myVisit: (_, a, c) => myVisit(db4(c), signedIn(c), a.id),
    myTickets: (_, a, c) => myTickets(db4(c), signedIn(c), a),
    myTicket: (_, a, c) => myTicket(db4(c), signedIn(c), a.id),
    myPayouts: (_, _a, c) => myPayouts(db4(c), signedIn(c)),
    myDonations: (_, a, c) => myDonations(db4(c), signedIn(c), a.year ?? null),
    mySellerYearSummary: (_, a, c) => mySellerYearSummary(db4(c), signedIn(c), a.year),
    myApplications: (_, _a, c) => myApplications(db4(c), signedIn(c)),
    myServiceRequests: (_, _a, c) => myServiceRequests(db4(c), signedIn(c)),
    myServiceRequest: (_, a, c) => myServiceRequest(db4(c), signedIn(c), a.id),
    myAccounts: (_, _a, c) => myAccounts(db4(c), signedIn(c))
  },
  Mutation: {
    registerCustomer: (_, a, c) => registerCustomer(c, a),
    upsertMySellerProfile: (_, a, c) => runCommand(c, { name: "upsertMySellerProfile", input: a.data, requireSignIn: true }, (ctx) => upsertMySellerProfileTx(ctx, a.data)).then((s) => db4(c).seller.findUnique({ where: { id: s.id } })).then(shapeSeller),
    submitMyIdentityDocument: (_, a, c) => submitMyIdentityDocument(c, a.data),
    upsertMyVehicle: (_, a, c) => runCommand(c, { name: "upsertMyVehicle", input: a, requireSignIn: true }, (ctx) => upsertMyVehicleTx(ctx, a.id, a.data)).then(shapeVehicle),
    removeMyVehicle: (_, a, c) => runCommand(c, { name: "removeMyVehicle", input: a, requireSignIn: true }, (ctx) => removeMyVehicleTx(ctx, a.id)).then(shapeVehicle),
    createMyVisit: async (_, a, c) => {
      const v = await runCommand(c, { name: "createMyVisit", input: a.data, idempotencyKey: cleanKey(a.idempotencyKey), requireSignIn: true, aggregateType: "Visit" }, (ctx) => createMyVisitTx(ctx, a.data));
      return myVisit(db4(c), signedIn(c), v.id);
    },
    cancelMyVisit: async (_, a, c) => {
      await runCommand(c, { name: "cancelMyVisit", input: a, requireSignIn: true }, (ctx) => cancelMyVisitTx(ctx, a.id));
      return myVisit(db4(c), signedIn(c), a.id);
    }
  }
};

// features/keystone/commands/storefront-account.ts
var db5 = (c) => c.sudo().prisma;
var DAY5 = 864e5;
var notFound2 = (what) => {
  throw new CommandError(`${what} not found.`, "NOT_FOUND");
};
async function requireContact(prisma, session, accountSlug, roles = ["admin", "member", "billing", "driver"]) {
  if (!session?.itemId) throw new CommandError("Sign in first.", "UNAUTHENTICATED");
  const account = await prisma.account.findFirst({ where: { slug: String(accountSlug || ""), status: { in: ["active", "suspended"] } } });
  if (!account) notFound2("Account");
  const contact = await prisma.accountContact.findFirst({ where: { accountId: account.id, userId: session.itemId, status: "active" } });
  if (!contact) notFound2("Account");
  if (!roles.includes(contact.role)) throw new CommandError("Your role on this account cannot see this. Ask an account admin.", "FORBIDDEN");
  return { account, contact };
}
var MONEY_ROLES = ["admin", "billing"];
var monthStart = (now) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
var dayOf2 = (v) => {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) refuse("Enter the date as YYYY-MM-DD.");
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
};
function containerRental(c, now) {
  if (!c.placedOn || c.status !== "at_customer") return { daysOnSite: null, rentalAccruingCents: null };
  const days = Math.max(0, Math.floor((now.getTime() - new Date(c.placedOn).getTime()) / DAY5));
  const from = c.rentalChargedThrough ? new Date(c.rentalChargedThrough) : new Date(new Date(c.placedOn).getTime() + (c.type?.freeRentalDays || 0) * DAY5);
  const billable = Math.max(0, Math.floor((now.getTime() - from.getTime()) / DAY5));
  return { daysOnSite: days, rentalAccruingCents: billable * (c.type?.rentalFeePerDayCents || 0) };
}
async function accountOverview(prisma, session, slug, now = /* @__PURE__ */ new Date()) {
  const { account, contact } = await requireContact(prisma, session, slug);
  const settings = await businessSettings(prisma);
  const since = monthStart(now);
  const [tickets, openRequests, containersOnSite, unsettled, invoices] = await Promise.all([
    prisma.scaleTicket.findMany({ where: { accountId: account.id, status: { in: ["completed", "settled"] }, completedAt: { gte: since } }, select: { totalCents: true, lines: { select: { payWeight: true } } } }),
    prisma.serviceRequest.count({ where: { accountId: account.id, status: { in: ["requested", "awaiting_payment", "approved", "scheduled"] } } }),
    prisma.container.count({ where: { accountId: account.id, status: "at_customer" } }),
    prisma.scaleTicket.aggregate({ where: { accountId: account.id, status: "completed", paymentMode: "on_account", settlementId: null }, _sum: { totalCents: true } }),
    prisma.invoice.findMany({ where: { accountId: account.id, status: { in: ["open", "partially_paid"] } }, select: { totalCents: true, paidCents: true } })
  ]);
  const charges = await prisma.accountCharge.aggregate({ where: { accountId: account.id, status: "open" }, _sum: { amountCents: true } });
  const weight2 = tickets.reduce((s, t) => t.lines.reduce((a, l) => a.plus(String(l.payWeight || "0")), s), new import_decimal13.Decimal(0));
  return {
    account: { id: account.id, slug: account.slug, name: account.name, accountNumber: account.accountNumber || null, status: account.status, paymentTerms: account.paymentTerms, hasCredit: account.hasCredit, settlementCycle: account.settlementCycle || null },
    role: contact.role,
    monthWeight: weight2.toFixed(2),
    monthValueCents: tickets.reduce((s, t) => s + t.totalCents, 0),
    openRequests,
    containersOnSite,
    unsettledCents: (unsettled._sum.totalCents || 0) - (charges._sum.amountCents || 0),
    openInvoiceCents: invoices.reduce((s, i) => s + Math.max(0, i.totalCents - i.paidCents), 0),
    currencyCode: settings.currencyCode || "USD",
    weightUnit: settings.weightUnit || "lb"
  };
}
async function accountPrices(prisma, session, slug, now = /* @__PURE__ */ new Date()) {
  const { account } = await requireContact(prisma, session, slug);
  const settings = await businessSettings(prisma);
  const list12 = account.priceListId ? await prisma.priceList.findUnique({ where: { id: account.priceListId } }) : null;
  if (!list12?.isActive) return { priceListName: null, currencyCode: settings.currencyCode || "USD", items: [] };
  const entries = await prisma.priceEntry.findMany({
    where: { priceListId: list12.id, effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] },
    include: { material: { include: { category: true } } },
    orderBy: [{ effectiveFrom: "desc" }]
  });
  const seen = /* @__PURE__ */ new Set();
  const items = [];
  for (const e of entries) {
    if (!e.material || seen.has(e.materialId)) continue;
    seen.add(e.materialId);
    items.push({
      materialId: e.materialId,
      materialName: e.material.name,
      materialSlug: e.material.slug,
      categoryName: e.material.category?.name || null,
      unit: e.unit,
      unitPrice: new import_decimal13.Decimal(String(e.unitPrice)).toString(),
      unitPriceHigh: e.unitPriceHigh === null ? null : new import_decimal13.Decimal(String(e.unitPriceHigh)).toString(),
      effectiveFrom: e.effectiveFrom,
      effectiveTo: e.effectiveTo,
      direction: e.material.direction || "buy"
    });
  }
  items.sort((a, b) => a.materialName.localeCompare(b.materialName));
  return { priceListName: list12.name, currencyCode: settings.currencyCode || "USD", items };
}
async function accountTickets(prisma, session, a) {
  const { account } = await requireContact(prisma, session, a.accountSlug);
  const settings = await businessSettings(prisma);
  const where = { accountId: account.id, status: { not: "open" } };
  if (a.siteId) where.siteId = a.siteId;
  if (a.materialId) where.lines = { some: { materialId: a.materialId } };
  if (a.from || a.to) {
    where.createdAt = {};
    if (a.from) where.createdAt.gte = dayOf2(a.from);
    if (a.to) where.createdAt.lt = new Date(dayOf2(a.to).getTime() + DAY5);
  }
  const take = Math.min(100, Math.max(1, Math.trunc(Number(a.take ?? 25))));
  const skip = Math.max(0, Math.trunc(Number(a.skip ?? 0)));
  const [count, rows] = await Promise.all([
    prisma.scaleTicket.count({ where }),
    prisma.scaleTicket.findMany({ where, include: { yard: true, site: true, lines: { select: { materialName: true, payWeight: true, unit: true } } }, orderBy: [{ createdAt: "desc" }], take, skip })
  ]);
  return {
    count,
    currencyCode: settings.currencyCode || "USD",
    items: rows.map((t) => {
      const byWeight = t.lines.filter((l) => l.unit !== "each");
      return {
        id: t.id,
        displayNumber: formatTicketNumber(t.yard.code, t.direction, t.number),
        status: t.status,
        completedAt: t.completedAt,
        createdAt: t.createdAt,
        totalCents: t.totalCents,
        netWeight: byWeight.length ? byWeight.reduce((s, l) => s.plus(String(l.payWeight || "0")), new import_decimal13.Decimal(0)).toFixed(2) : null,
        siteName: t.site?.name || null,
        materials: [...new Set(t.lines.map((l) => l.materialName))].join(", ") || null,
        yard: { name: t.yard.name, timezone: t.yard.timezone || null }
      };
    })
  };
}
async function accountTicket(prisma, session, slug, id) {
  const { account } = await requireContact(prisma, session, slug);
  const t = await prisma.scaleTicket.findUnique({ where: { id }, select: { id: true, accountId: true, lookupCode: true, adjustsId: true } });
  if (!t || t.accountId !== account.id) notFound2("Ticket");
  const receipt = await ticketReceipt(prisma, t.id);
  return { ...receipt, lookupCode: t.lookupCode, adjustsId: t.adjustsId || null, invoiceId: null, amountDueCents: null };
}
async function accountSites(prisma, session, slug) {
  const { account } = await requireContact(prisma, session, slug);
  const rows = await prisma.serviceSite.findMany({ where: { accountId: account.id }, orderBy: [{ isActive: "desc" }, { name: "asc" }] });
  return rows.map((s) => ({ id: s.id, name: s.name, addressLine1: s.addressLine1 || null, addressLine2: s.addressLine2 || null, city: s.city || null, region: s.region || null, postalCode: s.postalCode || null, contactName: s.contactName || null, contactPhone: s.contactPhone || null, accessNotes: s.accessNotes || null, isActive: s.isActive }));
}
async function accountContainers(prisma, session, slug, now = /* @__PURE__ */ new Date()) {
  const { account } = await requireContact(prisma, session, slug);
  const rows = await prisma.container.findMany({ where: { accountId: account.id, status: { in: ["at_customer", "assigned", "in_transit"] } }, include: { type: true, site: true, currentMaterial: true }, orderBy: [{ number: "asc" }] });
  return rows.map((c) => ({
    id: c.id,
    number: c.number,
    status: c.status,
    placedOn: c.placedOn,
    ...containerRental(c, now),
    type: c.type ? { name: c.type.name, capacityLabel: c.type.capacityLabel || null, freeRentalDays: c.type.freeRentalDays } : null,
    site: c.site ? { id: c.site.id, name: c.site.name } : null,
    currentMaterial: c.currentMaterial ? { name: c.currentMaterial.name } : null
  }));
}
var requestYard = (r) => ({ ...shapeRequest(r), yard: r.yard ? { id: r.yard.id, name: r.yard.name, phone: r.yard.phone || null, timezone: r.yard.timezone || null } : null });
async function accountServiceRequests(prisma, session, slug) {
  const { account } = await requireContact(prisma, session, slug);
  const rows = await prisma.serviceRequest.findMany({ where: { accountId: account.id }, include: REQUEST_INCLUDE, orderBy: [{ createdAt: "desc" }], take: 200 });
  return rows.map(requestYard);
}
async function accountServiceRequest(prisma, session, slug, id) {
  const { account } = await requireContact(prisma, session, slug);
  const r = await prisma.serviceRequest.findUnique({ where: { id }, include: REQUEST_INCLUDE });
  if (!r || r.accountId !== account.id) notFound2("Request");
  return requestYard(r);
}
async function accountSettlements(prisma, session, slug) {
  const { account } = await requireContact(prisma, session, slug, MONEY_ROLES.concat("member"));
  const rows = await prisma.settlement.findMany({ where: { accountId: account.id, status: { not: "draft" } }, include: { payout: true }, orderBy: [{ periodEnd: "desc" }], take: 200 });
  return rows.map((s) => ({
    id: s.id,
    number: s.number,
    status: s.status,
    periodStart: s.periodStart,
    periodEnd: s.periodEnd,
    ticketTotalCents: s.ticketTotalCents,
    chargeTotalCents: s.chargeTotalCents,
    donationTotalCents: s.donationTotalCents,
    netCents: s.netCents,
    paidAt: s.paidAt,
    payoutStatus: s.payout?.status || null
  }));
}
async function accountCharges(prisma, session, slug, unsettledOnly = false) {
  const { account } = await requireContact(prisma, session, slug, MONEY_ROLES.concat("member"));
  const where = { accountId: account.id, status: { not: "waived" } };
  if (unsettledOnly) where.status = "open";
  const rows = await prisma.accountCharge.findMany({ where, include: { container: true }, orderBy: [{ serviceDate: "desc" }, { createdAt: "desc" }], take: 500 });
  return rows.map((c) => ({ id: c.id, kind: c.kind, description: c.description || null, amountCents: c.amountCents, serviceDate: c.serviceDate, status: c.status, containerNumber: c.container?.number || null }));
}
var shapeInvoice = (i, detail = false) => ({
  id: i.id,
  number: i.number,
  kind: i.kind,
  status: i.status,
  subtotalCents: i.subtotalCents,
  taxCents: i.taxCents,
  totalCents: i.totalCents,
  paidCents: i.paidCents,
  refundedCents: i.refundedCents,
  dueOn: i.dueOn,
  createdAt: i.createdAt,
  ...detail ? {
    lines: (i.lines || []).map((l) => ({ description: l.description, quantity: l.weight === null ? null : String(l.weight), amountCents: l.amountCents })),
    payments: (i.payments || []).filter((p) => p.status === "succeeded" || p.status === "reversed").map((p) => ({ id: p.id, amountCents: p.amountCents, method: p.method, status: p.status, createdAt: p.receivedAt || p.createdAt, refundedCents: p.refundedCents }))
  } : {}
});
async function accountInvoices(prisma, session, slug) {
  const { account } = await requireContact(prisma, session, slug, MONEY_ROLES.concat("member"));
  const rows = await prisma.invoice.findMany({ where: { accountId: account.id, status: { not: "void" } }, orderBy: [{ createdAt: "desc" }], take: 200 });
  return rows.map((i) => shapeInvoice(i));
}
async function accountInvoice(prisma, session, slug, id) {
  const { account } = await requireContact(prisma, session, slug, MONEY_ROLES.concat("member"));
  const i = await prisma.invoice.findUnique({ where: { id }, include: { lines: true, payments: { orderBy: { createdAt: "asc" } } } });
  if (!i || i.accountId !== account.id || i.status === "draft") notFound2("Invoice");
  return shapeInvoice(i, true);
}
async function accountDiversionReport(prisma, session, slug, year) {
  if (!Number.isInteger(year) || year < 2e3 || year > 2100) refuse("Choose a year.");
  const { account } = await requireContact(prisma, session, slug);
  const settings = await businessSettings(prisma);
  const lines = await prisma.ticketLine.findMany({
    where: { ticket: { accountId: account.id, status: { in: ["completed", "settled"] }, completedAt: { gte: new Date(Date.UTC(year, 0, 1)), lt: new Date(Date.UTC(year + 1, 0, 1)) } } },
    select: { materialName: true, payWeight: true, amountCents: true, unit: true, material: { select: { category: { select: { name: true } } } }, ticket: { select: { completedAt: true } } }
  });
  const rows = /* @__PURE__ */ new Map();
  for (const l of lines) {
    const month = new Date(l.ticket.completedAt).toISOString().slice(0, 7);
    const key = `${month}|${l.materialName}`;
    const row = rows.get(key) || { month, materialName: l.materialName, categoryName: l.material?.category?.name || null, weight: new import_decimal13.Decimal(0), valueCents: 0 };
    if (l.unit !== "each") row.weight = row.weight.plus(String(l.payWeight || "0"));
    row.valueCents += l.amountCents;
    rows.set(key, row);
  }
  return {
    weightUnit: settings.weightUnit || "lb",
    currencyCode: settings.currencyCode || "USD",
    rows: [...rows.values()].sort((a, b) => a.month.localeCompare(b.month) || a.materialName.localeCompare(b.materialName)).map((r) => ({ ...r, weight: r.weight.toFixed(2) }))
  };
}
var DOC_KINDS = ["w9", "licence", "insurance", "contract", "certificate", "other"];
async function accountDocuments(c, session, slug, kind) {
  const prisma = db5(c);
  const { account } = await requireContact(prisma, session, slug);
  const where = { accountId: account.id, visibleToAccount: true };
  if (kind) {
    if (!DOC_KINDS.includes(kind)) refuse("Choose a document kind.");
    where.kind = kind;
  }
  const rows = await prisma.accountDocument.findMany({ where, include: { ticket: { include: { yard: { select: { code: true } } } } }, orderBy: [{ createdAt: "desc" }], take: 200 });
  const files = rows.some((d) => d.file_filename) ? await c.sudo().query.AccountDocument.findMany({ where: { id: { in: rows.filter((d) => d.file_filename).map((d) => d.id) } }, query: "id file { url filename filesize }" }) : [];
  const fileOf = new Map(files.map((f2) => [f2.id, f2.file]));
  const pending = await prisma.scaleTicket.findMany({ where: { accountId: account.id, certificateRequested: true, status: { in: ["completed", "settled"] } }, include: { yard: { select: { code: true } } }, orderBy: [{ completedAt: "desc" }], take: 100 });
  const issued = new Set(rows.filter((d) => d.kind === "certificate" && d.ticketId).map((d) => d.ticketId));
  return {
    documents: rows.map((d) => {
      const f2 = fileOf.get(d.id);
      return {
        id: d.id,
        kind: d.kind,
        title: d.title,
        body: d.body || null,
        createdAt: d.createdAt,
        fileName: f2?.filename || null,
        fileSize: f2?.filesize ?? null,
        fileUrl: f2?.url || null,
        ticketId: d.ticketId || null,
        ticketNumber: d.ticket ? formatTicketNumber(d.ticket.yard.code, d.ticket.direction, d.ticket.number) : null
      };
    }),
    certificatesRequested: pending.filter((t) => !issued.has(t.id)).map((t) => ({ ticketId: t.id, ticketNumber: formatTicketNumber(t.yard.code, t.direction, t.number), completedAt: t.completedAt }))
  };
}
async function requestTicketCertificateTx(ctx, input) {
  const { account } = await requireContact(ctx.tx, ctx.session, input.accountSlug, ["admin", "member"]);
  const t = await ctx.tx.scaleTicket.findUnique({ where: { id: input.ticketId } });
  if (!t || t.accountId !== account.id) notFound2("Ticket");
  if (!["completed", "settled"].includes(t.status)) refuse("A certificate is issued once the ticket is complete.");
  if (!t.certificateRequested) {
    await ctx.tx.scaleTicket.update({ where: { id: t.id }, data: { certificateRequested: true } });
    await ctx.audit({ eventType: "ticket.certificate_requested", aggregateType: "ScaleTicket", aggregateId: t.id, yardId: t.yardId });
  }
  return { ticketId: t.id, certificateRequested: true };
}
var CONTACT_ROLES = ["admin", "member", "billing", "driver"];
async function accountTeam(prisma, session, slug) {
  const { account, contact: me } = await requireContact(prisma, session, slug, CONTACT_ROLES);
  const isAdmin = me.role === "admin";
  const rows = await prisma.accountContact.findMany({ where: { accountId: account.id, status: { in: isAdmin ? ["active", "invited"] : ["active"] } }, include: { user: { select: { name: true, email: true, phone: true } } }, orderBy: [{ status: "asc" }, { createdAt: "asc" }] });
  return {
    canManage: isAdmin,
    myContactId: me.id,
    members: rows.map((r) => ({
      id: r.id,
      role: r.role,
      status: r.status,
      isMe: r.id === me.id,
      since: r.createdAt,
      name: r.user?.name || null,
      email: r.user?.email || r.inviteEmail || null,
      phone: isAdmin ? r.user?.phone || null : null
    }))
  };
}
async function accountVehicles(prisma, session, slug, now = /* @__PURE__ */ new Date()) {
  const { account } = await requireContact(prisma, session, slug);
  const rows = await prisma.vehicle.findMany({ where: { accountId: account.id, isRemoved: false }, orderBy: [{ plate: "asc" }] });
  const last = rows.length ? await prisma.scaleTicket.groupBy({ by: ["vehicleId"], where: { accountId: account.id, vehicleId: { in: rows.map((v) => v.id) }, status: { in: ["completed", "settled"] } }, _max: { completedAt: true }, _count: true }) : [];
  const byVehicle = new Map(last.map((g) => [g.vehicleId, g]));
  return rows.map((v) => {
    const g = byVehicle.get(v.id);
    const tareExpired = Boolean(v.storedTareExpiresOn && new Date(v.storedTareExpiresOn) < now);
    return {
      id: v.id,
      plate: v.plate,
      plateRegion: v.plateRegion || null,
      make: v.make || null,
      model: v.model || null,
      color: v.color || null,
      kind: v.kind,
      storedTare: v.storedTare === null || v.storedTare === void 0 ? null : String(v.storedTare),
      storedTareExpiresOn: v.storedTareExpiresOn || null,
      tareExpired,
      lastTicketAt: g?._max?.completedAt || null,
      ticketCount: g?._count ?? 0
    };
  });
}
var portalTypeDefs = `
  type AccountDocumentView { id: ID!, kind: String!, title: String!, body: String, createdAt: DateTime, fileName: String, fileSize: Int, fileUrl: String, ticketId: ID, ticketNumber: String }
  type CertificateRequestView { ticketId: ID!, ticketNumber: String!, completedAt: DateTime }
  type AccountDocuments { documents: [AccountDocumentView!]!, certificatesRequested: [CertificateRequestView!]! }
  type CertificateRequestResult { ticketId: ID!, certificateRequested: Boolean! }
  type AccountTeamMember { id: ID!, role: String!, status: String!, isMe: Boolean!, since: DateTime, name: String, email: String, phone: String }
  type AccountTeam { canManage: Boolean!, myContactId: ID!, members: [AccountTeamMember!]! }
  type AccountVehicleView { id: ID!, plate: String!, plateRegion: String, make: String, model: String, color: String, kind: String!, storedTare: String, storedTareExpiresOn: DateTime, tareExpired: Boolean!, lastTicketAt: DateTime, ticketCount: Int! }
  type AccountSummary { id: ID!, slug: String!, name: String!, accountNumber: String, status: String!, paymentTerms: String!, hasCredit: Boolean!, settlementCycle: String }
  type AccountOverview { account: AccountSummary!, role: String!, monthWeight: String!, monthValueCents: Int!, openRequests: Int!, containersOnSite: Int!, unsettledCents: Int!, openInvoiceCents: Int!, currencyCode: String!, weightUnit: String! }
  type AccountPrice { materialId: ID!, materialName: String!, materialSlug: String!, categoryName: String, unit: String!, unitPrice: String!, unitPriceHigh: String, effectiveFrom: DateTime!, effectiveTo: DateTime, direction: String! }
  type AccountPrices { priceListName: String, currencyCode: String!, items: [AccountPrice!]! }
  type AccountTicketRow { id: ID!, displayNumber: String!, status: String!, completedAt: DateTime, createdAt: DateTime, totalCents: Int!, netWeight: String, siteName: String, materials: String, yard: MyTicketYard }
  type AccountTicketPage { count: Int!, currencyCode: String!, items: [AccountTicketRow!]! }
  type AccountSiteView { id: ID!, name: String!, addressLine1: String, addressLine2: String, city: String, region: String, postalCode: String, contactName: String, contactPhone: String, accessNotes: String, isActive: Boolean! }
  type AccountContainerType { name: String!, capacityLabel: String, freeRentalDays: Int! }
  type AccountContainerSite { id: ID!, name: String! }
  type NamedRef { name: String! }
  type AccountContainerView { id: ID!, number: String!, status: String!, placedOn: DateTime, daysOnSite: Int, rentalAccruingCents: Int, type: AccountContainerType, site: AccountContainerSite, currentMaterial: NamedRef }
  type AccountSettlementView { id: ID!, number: Int, status: String!, periodStart: DateTime, periodEnd: DateTime, ticketTotalCents: Int!, chargeTotalCents: Int!, donationTotalCents: Int!, netCents: Int!, paidAt: DateTime, payoutStatus: String }
  type AccountChargeView { id: ID!, kind: String!, description: String, amountCents: Int!, serviceDate: DateTime, status: String!, containerNumber: String }
  type AccountInvoiceLineView { description: String!, quantity: String, amountCents: Int! }
  type AccountPaymentView { id: ID!, amountCents: Int!, method: String!, status: String!, createdAt: DateTime, refundedCents: Int! }
  type AccountInvoiceView { id: ID!, number: Int, kind: String!, status: String!, subtotalCents: Int!, taxCents: Int!, totalCents: Int!, paidCents: Int!, refundedCents: Int!, dueOn: DateTime, createdAt: DateTime, lines: [AccountInvoiceLineView!], payments: [AccountPaymentView!] }
  type DiversionRow { month: String!, materialName: String!, categoryName: String, weight: String!, valueCents: Int! }
  type DiversionReport { weightUnit: String!, currencyCode: String!, rows: [DiversionRow!]! }
  extend type RequestYard { timezone: String }
`;
var portalQueryDefs = `
  accountOverview(accountSlug: String!): AccountOverview
  accountPrices(accountSlug: String!): AccountPrices
  accountTickets(accountSlug: String!, siteId: ID, materialId: ID, from: String, to: String, take: Int, skip: Int): AccountTicketPage
  accountTicket(accountSlug: String!, id: ID!): TicketReceipt
  accountSites(accountSlug: String!): [AccountSiteView!]!
  accountContainers(accountSlug: String!): [AccountContainerView!]!
  accountServiceRequests(accountSlug: String!): [MyServiceRequest!]!
  accountServiceRequest(accountSlug: String!, id: ID!): MyServiceRequest
  accountSettlements(accountSlug: String!): [AccountSettlementView!]!
  accountCharges(accountSlug: String!, unsettledOnly: Boolean): [AccountChargeView!]!
  accountInvoices(accountSlug: String!): [AccountInvoiceView!]!
  accountInvoice(accountSlug: String!, id: ID!): AccountInvoiceView
  accountDiversionReport(accountSlug: String!, year: Int!): DiversionReport
  accountDocuments(accountSlug: String!, kind: String): AccountDocuments
  accountTeam(accountSlug: String!): AccountTeam
  accountVehicles(accountSlug: String!): [AccountVehicleView!]!
`;
var portalMutationDefs = `
  requestTicketCertificate(accountSlug: String!, ticketId: ID!): CertificateRequestResult
`;
var portalResolvers = {
  Query: {
    accountOverview: (_, a, c) => accountOverview(db5(c), c.session, a.accountSlug),
    accountPrices: (_, a, c) => accountPrices(db5(c), c.session, a.accountSlug),
    accountTickets: (_, a, c) => accountTickets(db5(c), c.session, a),
    accountTicket: (_, a, c) => accountTicket(db5(c), c.session, a.accountSlug, a.id),
    accountSites: (_, a, c) => accountSites(db5(c), c.session, a.accountSlug),
    accountContainers: (_, a, c) => accountContainers(db5(c), c.session, a.accountSlug),
    accountServiceRequests: (_, a, c) => accountServiceRequests(db5(c), c.session, a.accountSlug),
    accountServiceRequest: (_, a, c) => accountServiceRequest(db5(c), c.session, a.accountSlug, a.id),
    accountSettlements: (_, a, c) => accountSettlements(db5(c), c.session, a.accountSlug),
    accountCharges: (_, a, c) => accountCharges(db5(c), c.session, a.accountSlug, Boolean(a.unsettledOnly)),
    accountInvoices: (_, a, c) => accountInvoices(db5(c), c.session, a.accountSlug),
    accountInvoice: (_, a, c) => accountInvoice(db5(c), c.session, a.accountSlug, a.id),
    accountDiversionReport: (_, a, c) => accountDiversionReport(db5(c), c.session, a.accountSlug, a.year),
    accountDocuments: (_, a, c) => accountDocuments(c, c.session, a.accountSlug, a.kind),
    accountTeam: (_, a, c) => accountTeam(db5(c), c.session, a.accountSlug),
    accountVehicles: (_, a, c) => accountVehicles(db5(c), c.session, a.accountSlug)
  },
  Mutation: {
    requestTicketCertificate: (_, a, c) => runCommand(c, { name: "requestTicketCertificate", input: a, requireSignIn: true }, (ctx) => requestTicketCertificateTx(ctx, a))
  }
};

// features/keystone/commands/storefront-buyer.ts
init_ticketMath();
var db6 = (c) => c.sudo().prisma;
var notFound3 = (what) => {
  throw new CommandError(`${what} not found.`, "NOT_FOUND");
};
var dec2 = (v) => v === null || v === void 0 ? null : new import_decimal14.Decimal(String(v)).toFixed();
var NON_DRIVER = ["admin", "member", "billing"];
var MONEY_ROLES2 = ["admin", "billing"];
async function buyer(prisma, session, slug, roles) {
  const r = await requireContact(prisma, session, slug, roles);
  if (!r.account.isBuyer) throw new CommandError("This account does not buy material from the yard.", "FORBIDDEN");
  return r;
}
async function nonprofit(prisma, session, slug, roles) {
  const r = await requireContact(prisma, session, slug, roles);
  if (!r.account.isNonprofit) throw new CommandError("This account is not a nonprofit.", "FORBIDDEN");
  return r;
}
async function accountOffers(prisma, session, slug) {
  const { account } = await buyer(prisma, session, slug, NON_DRIVER);
  const rows = await prisma.offer.findMany({ where: { accountId: account.id }, include: { listing: { include: { material: true, yard: true } }, contact: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return rows.map((o) => ({
    id: o.id,
    status: o.status,
    listingId: o.listingId,
    listingTitle: o.listing?.title || null,
    materialName: o.listing?.material?.name || null,
    yardName: o.listing?.yard?.name || null,
    weight: dec2(o.weight),
    unit: o.unit,
    unitPrice: dec2(o.unitPrice),
    pickupFrom: o.pickupFrom,
    pickupTo: o.pickupTo,
    message: o.message || null,
    counterUnitPrice: dec2(o.counterUnitPrice),
    counterWeight: dec2(o.counterWeight),
    counterMessage: o.counterMessage || null,
    decisionReason: o.decisionReason || null,
    expiresAt: o.expiresAt,
    salesOrderId: o.salesOrderId,
    contactName: o.contact?.name || null,
    createdAt: o.createdAt,
    canAcceptCounter: o.status === "countered",
    canWithdraw: o.status === "submitted" || o.status === "countered"
  }));
}
var ORDER_INCLUDE = {
  yard: true,
  lines: { orderBy: { createdAt: "asc" } },
  shipments: { orderBy: { createdAt: "asc" }, include: { units: { select: { tagNumber: true, form: true, weight: true } }, invoice: { select: { id: true, number: true, status: true, totalCents: true, paidCents: true } } } }
};
function shapeOrder(o, base) {
  const ordered = o.lines.reduce((s, l) => s.plus(String(l.weight || 0)), new import_decimal14.Decimal(0));
  const shipped = o.lines.reduce((s, l) => s.plus(String(l.shippedWeight || 0)), new import_decimal14.Decimal(0));
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    yardName: o.yard?.name || null,
    buyerReference: o.buyerReference || null,
    shipTo: o.shipTo || null,
    terms: o.terms || null,
    paymentTerms: o.paymentTerms,
    netDays: o.netDays,
    weightBasis: o.weightBasis,
    shipWindowStart: o.shipWindowStart,
    shipWindowEnd: o.shipWindowEnd,
    cancelReason: o.cancelReason || null,
    createdAt: o.createdAt,
    orderedWeight: ordered.toFixed(),
    shippedWeight: shipped.toFixed(),
    valueCents: o.lines.reduce((s, l) => s + estimateValueCents(String(l.weight), String(l.unitPrice ?? 0), l.unit, base), 0),
    lines: o.lines.map((l) => ({ id: l.id, materialName: l.materialName, weight: dec2(l.weight), unit: l.unit, unitPrice: dec2(l.unitPrice), shippedWeight: dec2(l.shippedWeight), tolerancePercent: dec2(l.tolerancePercent) })),
    shipments: o.shipments.map((s) => {
      const released = Boolean(s.releasedAt) && s.status !== "cancelled";
      return {
        id: s.id,
        number: s.number,
        status: s.status,
        carrier: s.carrier || null,
        driverName: s.driverName || null,
        truckPlate: s.truckPlate || null,
        trailerNumber: s.trailerNumber || null,
        sealNumber: s.sealNumber || null,
        bolNumber: s.bolNumber || null,
        scheduledFor: s.scheduledFor,
        shippedWeight: dec2(s.shippedWeight),
        receivedWeight: dec2(s.receivedWeight),
        receivedGradeNote: s.receivedGradeNote || null,
        freightCents: s.freightCents,
        releasedAt: s.releasedAt,
        deliveredAt: s.deliveredAt,
        units: s.units.map((u) => ({ tagNumber: u.tagNumber, form: u.form, weight: dec2(u.weight) })),
        // The gate pass only exists once the yard has released the load (prepaid or on terms).
        gatePass: released ? { shipmentId: s.id, bolNumber: s.bolNumber || null, sealNumber: s.sealNumber || null, truckPlate: s.truckPlate || null, releasedAt: s.releasedAt } : null,
        invoice: s.invoice ? { id: s.invoice.id, number: s.invoice.number, status: s.invoice.status, totalCents: s.invoice.totalCents, paidCents: s.invoice.paidCents } : null,
        canClaim: ["delivered", "reconciled"].includes(s.status)
      };
    })
  };
}
async function accountSalesOrders(prisma, session, slug) {
  const { account } = await buyer(prisma, session, slug);
  const rows = await prisma.salesOrder.findMany({ where: { accountId: account.id, status: { not: "draft" } }, include: ORDER_INCLUDE, orderBy: { createdAt: "desc" }, take: 200 });
  const settings = await businessSettings(prisma);
  return rows.map((o) => shapeOrder(o, settings.weightUnit === "kg" ? "kg" : "lb"));
}
async function accountSalesOrder(prisma, session, slug, id) {
  const { account } = await buyer(prisma, session, slug);
  const o = await prisma.salesOrder.findFirst({ where: { id: String(id || ""), accountId: account.id, status: { not: "draft" } }, include: ORDER_INCLUDE });
  if (!o) notFound3("Order");
  const settings = await businessSettings(prisma);
  return shapeOrder(o, settings.weightUnit === "kg" ? "kg" : "lb");
}
async function accountClaims(prisma, session, slug) {
  const { account } = await buyer(prisma, session, slug, NON_DRIVER);
  const rows = await prisma.claim.findMany({ where: { accountId: account.id }, include: { shipment: { include: { order: { select: { id: true, number: true } } } }, openedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return rows.map((c) => ({
    id: c.id,
    status: c.status,
    kind: c.kind,
    description: c.description,
    claimedCents: c.claimedCents,
    creditCents: c.creditCents,
    decisionReason: c.decisionReason || null,
    decidedAt: c.decidedAt,
    photoCount: Array.isArray(c.photos) ? c.photos.length : 0,
    shipmentId: c.shipmentId,
    shipmentNumber: c.shipment?.number ?? null,
    orderId: c.shipment?.order?.id || null,
    orderNumber: c.shipment?.order?.number ?? null,
    openedByName: c.openedBy?.name || null,
    createdAt: c.createdAt,
    canWithdraw: c.status === "open"
  }));
}
async function accountPurchaseReport(prisma, session, slug, year) {
  const { account } = await buyer(prisma, session, slug, MONEY_ROLES2);
  const y = Math.trunc(Number(year));
  if (!(y >= 2e3 && y <= 2100)) throw new CommandError("Choose a year.", "BAD_USER_INPUT");
  const from = new Date(Date.UTC(y, 0, 1));
  const to = new Date(Date.UTC(y + 1, 0, 1));
  const settings = await businessSettings(prisma);
  const lines = await prisma.invoiceLine.findMany({
    where: { kind: "material", invoice: { accountId: account.id, kind: "sale", status: { not: "void" }, shipment: { releasedAt: { gte: from, lt: to } } } },
    include: { invoice: { include: { shipment: { select: { releasedAt: true } } } } }
  });
  const rows = /* @__PURE__ */ new Map();
  for (const l of lines) {
    const month = new Date(l.invoice.shipment.releasedAt).toISOString().slice(0, 7);
    const key = `${month}|${l.description}`;
    const r = rows.get(key) || { month, materialName: l.description, weight: new import_decimal14.Decimal(0), valueCents: 0 };
    r.weight = r.weight.plus(String(l.weight ?? 0));
    r.valueCents += l.amountCents;
    rows.set(key, r);
  }
  return {
    year: y,
    weightUnit: settings.weightUnit || "lb",
    currencyCode: settings.currencyCode || "USD",
    rows: [...rows.values()].sort((a, b) => a.month.localeCompare(b.month) || a.materialName.localeCompare(b.materialName)).map((r) => ({ ...r, weight: r.weight.toFixed() }))
  };
}
async function accountNonprofit(prisma, session, slug) {
  const { account, contact } = await nonprofit(prisma, session, slug);
  const campaigns = await prisma.donationCampaign.findMany({ where: { accountId: account.id }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
  const sums = await prisma.donation.groupBy({ by: ["campaignId"], where: { accountId: account.id, status: { in: ["credited", "disbursed"] } }, _sum: { amountCents: true, weight: true }, _count: true });
  const byCampaign = new Map(sums.map((s) => [s.campaignId, s]));
  const total = await prisma.donation.aggregate({ where: { accountId: account.id, status: { in: ["credited", "disbursed"] } }, _sum: { amountCents: true } });
  const undisbursed = await prisma.donation.aggregate({ where: { accountId: account.id, status: "credited" }, _sum: { amountCents: true } });
  return {
    accountId: account.id,
    slug: account.slug,
    name: account.name,
    legalName: account.legalName || null,
    ein: account.ein || null,
    summary: account.nonprofitSummary || null,
    website: account.nonprofitWebsite || null,
    logoId: account.nonprofitLogo_id || null,
    isPublic: account.isPublicNonprofit,
    canEdit: contact.role === "admin",
    raisedCents: total._sum.amountCents || 0,
    awaitingDisbursementCents: undisbursed._sum.amountCents || 0,
    campaigns: campaigns.map((c) => {
      const s = byCampaign.get(c.id);
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description || null,
        status: c.status,
        isPublic: c.isPublic,
        startsOn: c.startsOn,
        endsOn: c.endsOn,
        goalWeight: dec2(c.goalWeight),
        goalCents: c.goalCents,
        raisedCents: s?._sum?.amountCents || 0,
        raisedWeight: dec2(s?._sum?.weight || 0),
        donationCount: s?._count || 0
      };
    })
  };
}
async function accountDonations(prisma, session, slug, input = {}) {
  const { account } = await nonprofit(prisma, session, slug);
  const where = { accountId: account.id, status: { in: ["credited", "disbursed"] }, ...input.campaignId ? { campaignId: input.campaignId } : {} };
  const take = Math.min(Math.max(1, Math.trunc(Number(input.take)) || 50), 200);
  const skip = Math.max(0, Math.trunc(Number(input.skip)) || 0);
  const [count, rows] = await Promise.all([
    prisma.donation.count({ where }),
    prisma.donation.findMany({ where, include: { campaign: { select: { name: true } }, seller: { select: { firstName: true, lastName: true } }, ticket: { select: { completedAt: true } } }, orderBy: { createdAt: "desc" }, take, skip })
  ]);
  return {
    count,
    items: rows.map((d) => ({
      id: d.id,
      date: d.ticket?.completedAt || d.createdAt,
      kind: d.kind,
      status: d.status,
      amountCents: d.amountCents,
      weight: dec2(d.weight),
      campaignName: d.campaign?.name || null,
      receiptNumber: d.receiptNumber || null,
      // Donor names only when the donor agreed (§8.5 N3).
      donorName: d.showDonorName && d.seller ? `${d.seller.firstName} ${d.seller.lastName.slice(0, 1)}.`.trim() : null,
      disbursed: d.status === "disbursed"
    }))
  };
}
var buyerTypeDefs = `
  type AccountOfferView { id: ID!, status: String!, listingId: ID, listingTitle: String, materialName: String, yardName: String, weight: String, unit: String!, unitPrice: String, pickupFrom: DateTime, pickupTo: DateTime, message: String, counterUnitPrice: String, counterWeight: String, counterMessage: String, decisionReason: String, expiresAt: DateTime, salesOrderId: ID, contactName: String, createdAt: DateTime!, canAcceptCounter: Boolean!, canWithdraw: Boolean! }
  type BuyerOrderLine { id: ID!, materialName: String!, weight: String, unit: String!, unitPrice: String, shippedWeight: String, tolerancePercent: String }
  type BuyerShipmentUnit { tagNumber: String!, form: String!, weight: String }
  type BuyerGatePass { shipmentId: ID!, bolNumber: String, sealNumber: String, truckPlate: String, releasedAt: DateTime }
  type BuyerShipmentInvoice { id: ID!, number: Int, status: String!, totalCents: Int!, paidCents: Int! }
  type BuyerShipment { id: ID!, number: Int, status: String!, carrier: String, driverName: String, truckPlate: String, trailerNumber: String, sealNumber: String, bolNumber: String, scheduledFor: DateTime, shippedWeight: String, receivedWeight: String, receivedGradeNote: String, freightCents: Int!, releasedAt: DateTime, deliveredAt: DateTime, units: [BuyerShipmentUnit!]!, gatePass: BuyerGatePass, invoice: BuyerShipmentInvoice, canClaim: Boolean! }
  type BuyerOrder { id: ID!, number: Int, status: String!, yardName: String, buyerReference: String, shipTo: String, terms: String, paymentTerms: String!, netDays: Int, weightBasis: String!, shipWindowStart: DateTime, shipWindowEnd: DateTime, cancelReason: String, createdAt: DateTime!, orderedWeight: String!, shippedWeight: String!, valueCents: Int!, lines: [BuyerOrderLine!]!, shipments: [BuyerShipment!]! }
  type AccountClaimView { id: ID!, status: String!, kind: String!, description: String!, claimedCents: Int!, creditCents: Int!, decisionReason: String, decidedAt: DateTime, photoCount: Int!, shipmentId: ID, shipmentNumber: Int, orderId: ID, orderNumber: Int, openedByName: String, createdAt: DateTime!, canWithdraw: Boolean! }
  type PurchaseReportRow { month: String!, materialName: String!, weight: String!, valueCents: Int! }
  type PurchaseReport { year: Int!, weightUnit: String!, currencyCode: String!, rows: [PurchaseReportRow!]! }
  type NonprofitCampaignView { id: ID!, name: String!, slug: String!, description: String, status: String!, isPublic: Boolean!, startsOn: DateTime, endsOn: DateTime, goalWeight: String, goalCents: Int, raisedCents: Int!, raisedWeight: String, donationCount: Int! }
  type NonprofitAccountView { accountId: ID!, slug: String!, name: String!, legalName: String, ein: String, summary: String, website: String, logoId: String, isPublic: Boolean!, canEdit: Boolean!, raisedCents: Int!, awaitingDisbursementCents: Int!, campaigns: [NonprofitCampaignView!]! }
  type NonprofitDonationRow { id: ID!, date: DateTime, kind: String!, status: String!, amountCents: Int!, weight: String, campaignName: String, receiptNumber: String, donorName: String, disbursed: Boolean! }
  type NonprofitDonationPage { count: Int!, items: [NonprofitDonationRow!]! }
`;
var buyerQueryDefs = `
  accountOffers(accountSlug: String!): [AccountOfferView!]!
  accountSalesOrders(accountSlug: String!): [BuyerOrder!]!
  accountSalesOrder(accountSlug: String!, id: ID!): BuyerOrder
  accountClaims(accountSlug: String!): [AccountClaimView!]!
  accountPurchaseReport(accountSlug: String!, year: Int!): PurchaseReport
  accountNonprofit(accountSlug: String!): NonprofitAccountView
  accountDonations(accountSlug: String!, campaignId: ID, take: Int, skip: Int): NonprofitDonationPage
`;
var buyerResolvers = {
  Query: {
    accountOffers: (_, a, c) => accountOffers(db6(c), c.session, a.accountSlug),
    accountSalesOrders: (_, a, c) => accountSalesOrders(db6(c), c.session, a.accountSlug),
    accountSalesOrder: (_, a, c) => accountSalesOrder(db6(c), c.session, a.accountSlug, a.id),
    accountClaims: (_, a, c) => accountClaims(db6(c), c.session, a.accountSlug),
    accountPurchaseReport: (_, a, c) => accountPurchaseReport(db6(c), c.session, a.accountSlug, a.year),
    accountNonprofit: (_, a, c) => accountNonprofit(db6(c), c.session, a.accountSlug),
    accountDonations: (_, a, c) => accountDonations(db6(c), c.session, a.accountSlug, a)
  }
};

// features/keystone/commands/index.ts
var commandModules = [
  { typeDefs: ticketTypeDefs, mutationDefs: ticketMutationDefs, queryDefs: ticketQueryDefs, resolvers: ticketResolvers },
  { typeDefs: moneyTypeDefs, mutationDefs: moneyMutationDefs, queryDefs: moneyQueryDefs, resolvers: moneyResolvers },
  { typeDefs: inventoryTypeDefs, mutationDefs: inventoryMutationDefs, queryDefs: inventoryQueryDefs, resolvers: inventoryResolvers },
  { typeDefs: accountTypeDefs, mutationDefs: accountMutationDefs, resolvers: accountResolvers },
  { typeDefs: dispatchTypeDefs, mutationDefs: dispatchMutationDefs, resolvers: dispatchResolvers },
  { typeDefs: salesTypeDefs, mutationDefs: salesMutationDefs, resolvers: salesResolvers },
  { typeDefs: complianceTypeDefs, mutationDefs: complianceMutationDefs, queryDefs: complianceQueryDefs, resolvers: complianceResolvers },
  { typeDefs: nonprofitTypeDefs, mutationDefs: nonprofitMutationDefs, resolvers: nonprofitResolvers },
  { typeDefs: publicTypeDefs, queryDefs: publicQueryDefs, resolvers: publicResolvers },
  { typeDefs: pricingTypeDefs, mutationDefs: pricingMutationDefs, resolvers: pricingResolvers },
  { typeDefs: onboardingTypeDefs, mutationDefs: onboardingMutationDefs, resolvers: onboardingResolvers },
  { typeDefs: staffBoardTypeDefs, queryDefs: staffBoardQueryDefs, resolvers: staffBoardResolvers },
  { typeDefs: staffDeskTypeDefs, queryDefs: staffDeskQueryDefs, resolvers: staffDeskResolvers },
  { typeDefs: buyerTypeDefs, queryDefs: buyerQueryDefs, resolvers: buyerResolvers },
  { typeDefs: portalTypeDefs, queryDefs: portalQueryDefs, mutationDefs: portalMutationDefs, resolvers: portalResolvers },
  { typeDefs: sellerTypeDefs, queryDefs: sellerQueryDefs, mutationDefs: sellerMutationDefs, resolvers: sellerResolvers }
];

// features/keystone/mutations/index.ts
var graphql4 = String.raw;
function extendGraphqlSchema(baseSchema) {
  const typeDefs = commandModules.map((m) => m.typeDefs || "").join("\n");
  const mutations = commandModules.map((m) => m.mutationDefs || "").join("\n");
  const queries = commandModules.map((m) => m.queryDefs || "").join("\n");
  const resolvers = { Query: { redirectToInit: redirectToInit_default }, Mutation: {} };
  for (const m of commandModules) {
    Object.assign(resolvers.Query, m.resolvers.Query || {});
    Object.assign(resolvers.Mutation, m.resolvers.Mutation || {});
    for (const [type, fields] of Object.entries(m.resolvers)) {
      if (type === "Query" || type === "Mutation") continue;
      resolvers[type] = { ...resolvers[type] || {}, ...fields };
    }
  }
  const owned = new Set([...mutations.matchAll(/^\s*([A-Za-z0-9_]+)\s*\(/gm)].map((m) => m[1]));
  const base = (0, import_utils.mapSchema)(baseSchema, {
    [import_utils.MapperKind.MUTATION_ROOT_FIELD]: (field, name) => owned.has(name) ? null : field
  });
  return (0, import_schema.mergeSchemas)({
    schemas: [base],
    typeDefs: graphql4`
      ${typeDefs}
      type Query {
        redirectToInit: Boolean
        ${queries}
      }
      type Mutation {
        ${mutations}
      }
    `,
    resolvers
  });
}

// features/keystone/lib/mail.ts
var import_nodemailer = require("nodemailer");
function getBaseUrlForEmails() {
  if (process.env.SMTP_STORE_LINK) {
    return process.env.SMTP_STORE_LINK;
  }
  console.warn("SMTP_STORE_LINK not set. Please add SMTP_STORE_LINK to your environment variables for email links to work properly.");
  return "";
}
var transport = (0, import_nodemailer.createTransport)({
  // @ts-ignore
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
});
function passwordResetEmail({ url }) {
  const backgroundColor = "#f9f9f9";
  const textColor = "#444444";
  const mainBackgroundColor = "#ffffff";
  const buttonBackgroundColor = "#346df1";
  const buttonBorderColor = "#346df1";
  const buttonTextColor = "#ffffff";
  return `
    <body style="background: ${backgroundColor};">
      <table width="100%" border="0" cellspacing="20" cellpadding="0" style="background: ${mainBackgroundColor}; max-width: 600px; margin: auto; border-radius: 10px;">
        <tr>
          <td align="center" style="padding: 10px 0px 0px 0px; font-size: 18px; font-family: Helvetica, Arial, sans-serif; color: ${textColor};">
            Please click below to reset your password
          </td>
        </tr>
        <tr>
          <td align="center" style="padding: 20px 0;">
            <table border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td align="center" style="border-radius: 5px;" bgcolor="${buttonBackgroundColor}"><a href="${url}" target="_blank" style="font-size: 18px; font-family: Helvetica, Arial, sans-serif; color: ${buttonTextColor}; text-decoration: none; border-radius: 5px; padding: 10px 20px; border: 1px solid ${buttonBorderColor}; display: inline-block; font-weight: bold;">Reset Password</a></td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding: 0px 0px 10px 0px; font-size: 16px; line-height: 22px; font-family: Helvetica, Arial, sans-serif; color: ${textColor};">
            If you did not request this email you can safely ignore it.
          </td>
        </tr>
      </table>
    </body>
  `;
}
async function sendPasswordResetEmail(resetToken, to, baseUrl) {
  const frontendUrl = baseUrl || getBaseUrlForEmails();
  const info = await transport.sendMail({
    to,
    from: process.env.SMTP_FROM,
    subject: "Your password reset token!",
    html: passwordResetEmail({
      url: `${frontendUrl}/dashboard/reset?token=${resetToken}`
    })
  });
  if (process.env.MAIL_USER?.includes("ethereal.email")) {
    console.log(`\u{1F4E7} Message Sent!  Preview it at ${(0, import_nodemailer.getTestMessageUrl)(info)}`);
  }
}

// features/keystone/mcp-oauth/session.ts
async function resolveMcpAccessToken(context, token, listKey = "User") {
  try {
    const sudo = context.sudo();
    const record = await sudo.db.OAuthToken.findOne({ where: { token: digestToken(token) } });
    if (!record || record.tokenType !== "access_token" || record.isRevoked !== "false" || !record.userId || !record.expiresAt || new Date(record.expiresAt).getTime() <= Date.now()) {
      return void 0;
    }
    const app = await sudo.db.OAuthApp.findOne({ where: { clientId: record.clientId } });
    if (!app || app.status !== "active") return void 0;
    const mcp = {
      clientId: record.clientId,
      scopes: storedScopes(record.scopes),
      tokenId: String(record.id)
    };
    return { itemId: String(record.userId), listKey, mcp };
  } catch {
    return void 0;
  }
}
function withMcpBearerSessions(strategy, listKey = "User") {
  return {
    ...strategy,
    async get({ context }) {
      const token = bearerToken(context?.req?.headers?.authorization);
      if (isMcpAccessToken(token)) return resolveMcpAccessToken(context, token, listKey);
      return strategy.get({ context });
    }
  };
}

// features/keystone/index.ts
init_access();

// features/keystone/prismaConstraints.ts
var COMPOUND_CONSTRAINTS = {
  Sequence: ['@@unique([scopeKey, kind], map: "Sequence_scope_kind_key")'],
  ScaleTicket: [
    '@@unique([yard, direction, number], map: "ScaleTicket_yard_direction_number_key")',
    '@@index([status, yard], map: "ScaleTicket_status_yard_idx")'
  ],
  AccountContact: ['@@unique([account, user], map: "AccountContact_account_user_key")'],
  PriceEntry: ['@@index([priceList, material, effectiveFrom], map: "PriceEntry_list_material_effective_idx")'],
  InventoryBalance: ['@@unique([yard, material], map: "InventoryBalance_yard_material_key")'],
  InventoryUnit: ['@@unique([yard, tagNumber], map: "InventoryUnit_yard_tag_key")'],
  ComplianceReport: ['@@unique([yard, reportDate], map: "ComplianceReport_yard_date_key")'],
  Payout: [
    '@@unique([bankAccountLabel, checkNumber], map: "Payout_bank_check_key")',
    '@@index([status, releaseAt], map: "Payout_status_release_idx")'
  ],
  Invoice: ['@@unique([number], map: "Invoice_number_key")'],
  Settlement: ['@@unique([number], map: "Settlement_number_key")'],
  SalesOrder: ['@@unique([number], map: "SalesOrder_number_key")'],
  Shipment: ['@@unique([number], map: "Shipment_number_key")'],
  ServiceRequest: ['@@unique([number], map: "ServiceRequest_number_key")'],
  DispatchJob: ['@@unique([number], map: "DispatchJob_number_key")']
};
function addDatabaseConstraints(schema) {
  for (const [modelName, directives] of Object.entries(COMPOUND_CONSTRAINTS)) {
    const pattern = new RegExp(`model ${modelName} \\{[\\s\\S]*?\\n\\}`);
    const model = schema.match(pattern)?.[0];
    if (!model) throw new Error(`Generated Prisma schema is missing ${modelName}`);
    const resolved = directives.map(
      (directive) => directive.replace(
        /\[([^\]]+)\]/,
        (_m, fields) => `[${fields.split(",").map((f2) => f2.trim()).map((f2) => {
          const bare = f2.replace(/\(.*\)$/, "");
          return new RegExp(`\\n\\s*${bare}Id\\s`).test(model) ? f2.replace(bare, `${bare}Id`) : f2;
        }).join(", ")}]`
      )
    );
    const missing = resolved.filter((directive) => !model.includes(directive));
    if (!missing.length) continue;
    schema = schema.replace(model, model.replace(/\n\}$/, `
${missing.map((directive) => `  ${directive}`).join("\n")}
}`));
  }
  return schema;
}

// features/keystone/lib/keystonePrismaErrors.ts
var RAW_METHOD = /^\$(queryRaw|executeRaw|queryRawUnsafe|executeRawUnsafe|queryRawTyped|runCommandRaw)$/;
var clients = /* @__PURE__ */ new WeakMap();
var delegates = /* @__PURE__ */ new WeakMap();
function isKeystonePrismaError(value) {
  return value instanceof Error && value.extensions?.code === "KS_PRISMA_ERROR";
}
function rethrowKeystonePrismaError(value) {
  if (!isKeystonePrismaError(value)) return value;
  const prisma = value.extensions.prisma ?? {};
  throw Object.assign(value, { code: prisma.code, meta: prisma.meta, clientVersion: prisma.clientVersion });
}
function throwing(result) {
  if (!result || typeof result.then !== "function") return rethrowKeystonePrismaError(result);
  const settled = () => result.then(rethrowKeystonePrismaError);
  return new Proxy(result, {
    get(target, key) {
      if (key === "then") return (ok, fail) => settled().then(ok, fail);
      if (key === "catch") return (fail) => settled().catch(fail);
      if (key === "finally") return (done) => settled().finally(done);
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}
function throwingDelegate(delegate) {
  const cached = delegates.get(delegate);
  if (cached) return cached;
  const wrapped = new Proxy(delegate, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? (...args) => throwing(value.apply(target, args)) : value;
    }
  });
  delegates.set(delegate, wrapped);
  return wrapped;
}
function throwKeystonePrismaErrors(client) {
  const cached = clients.get(client);
  if (cached) return cached;
  const wrapped = new Proxy(client, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (key === "$transaction" && typeof value === "function") {
        return (work, ...options) => {
          if (typeof work === "function") return value.call(target, (tx) => work(throwKeystonePrismaErrors(tx)), ...options);
          return Promise.resolve(value.call(target, work, ...options)).then((results) => Array.isArray(results) ? results.map(rethrowKeystonePrismaError) : results);
        };
      }
      if (key === "$extends" && typeof value === "function") return (...args) => throwKeystonePrismaErrors(value.apply(target, args));
      if (typeof key === "string" && RAW_METHOD.test(key) && typeof value === "function") return (...args) => throwing(value.apply(target, args));
      if (typeof value === "function") return value.bind(target);
      if (typeof key === "string" && !key.startsWith("$") && value && typeof value === "object" && typeof value.findFirst === "function") return throwingDelegate(value);
      return value;
    }
  });
  clients.set(client, wrapped);
  return wrapped;
}

// features/keystone/lib/database-url.ts
var POOL_SIZES = { web: 15, worker: 5 };
var OVERRIDE_ENV = {
  web: "DATABASE_CONNECTION_LIMIT",
  worker: "DATABASE_CONNECTION_LIMIT_WORKER"
};
function pooledDatabaseUrl(url, role = "web") {
  if (!url || !/^postgres(ql)?:\/\//.test(url)) return url;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.searchParams.has("connection_limit")) return url;
  const override = Number(process.env[OVERRIDE_ENV[role]]);
  parsed.searchParams.set("connection_limit", String(Number.isInteger(override) && override > 0 ? override : POOL_SIZES[role]));
  return parsed.toString();
}

// features/keystone/lib/storage.ts
var import_node_fs = require("node:fs");
var import_node_path = __toESM(require("node:path"));

// features/keystone/lib/s3-storage.ts
function s3ForcePathStyle(endpoint) {
  let hostname = "";
  try {
    hostname = endpoint ? new URL(endpoint).hostname : "";
  } catch {
  }
  return !(hostname === "storageapi.dev" || hostname.endsWith(".storageapi.dev"));
}

// features/keystone/lib/storage.ts
var LOCAL_UPLOAD_ROOT = process.env.UPLOAD_DIR || import_node_path.default.join(process.cwd(), ".runtime", "uploads");
function s3Configured(env = process.env) {
  return Boolean(env.S3_BUCKET_NAME && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY && env.S3_REGION);
}
function s3(type, prefix, signed) {
  const endpoint = process.env.S3_ENDPOINT || void 0;
  return {
    kind: "s3",
    type,
    bucketName: process.env.S3_BUCKET_NAME,
    region: process.env.S3_REGION,
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    endpoint,
    pathPrefix: prefix,
    ...signed ? { signed: { expiry: 300 } } : { signed: { expiry: 5e3 } },
    forcePathStyle: s3ForcePathStyle(endpoint)
  };
}
function ensureLocalDir(dir) {
  (0, import_node_fs.mkdirSync)(dir, { recursive: true });
  return dir;
}
function local(type, folder, route) {
  const storagePath = import_node_path.default.join(LOCAL_UPLOAD_ROOT, folder);
  ensureLocalDir(storagePath);
  return {
    kind: "local",
    type,
    storagePath,
    serverRoute: null,
    generateUrl: (file2) => `${route}/${folder}${file2}`,
    preserve: true
  };
}
function storageConfig() {
  if (s3Configured()) {
    return {
      my_images: s3("image", "public/", false),
      private_images: s3("image", "private/images/", true),
      private_files: s3("file", "private/files/", true)
    };
  }
  return {
    my_images: local("image", "public", "/api/uploads"),
    private_images: local("image", "private-images", "/api/private-files"),
    private_files: local("file", "private-files", "/api/private-files")
  };
}

// features/keystone/index.ts
var databaseURL = process.env.DATABASE_URL || "file:./keystone.db";
var sessionConfig = {
  maxAge: 60 * 60 * 24 * 30,
  secret: process.env.SESSION_SECRET || "this secret should only be used in development"
};
var allFlags = Object.fromEntries(ROLE_FLAGS.map((flag2) => [flag2, true]));
var { withAuth } = (0, import_auth.createAuth)({
  listKey: "User",
  identityField: "email",
  secretField: "password",
  initFirstItem: {
    fields: ["name", "email", "password"],
    itemData: { role: { create: { name: "Owner", ...allFlags } } }
  },
  passwordResetLink: {
    async sendToken(args) {
      await sendPasswordResetEmail(args.token, args.identity);
    }
  },
  sessionData: `
    name
    email
    yards { id }
    role {
      id
      name
      ${ROLE_FLAGS.join("\n      ")}
    }
  `
});
var keystone_default = withAuth(
  (0, import_core15.config)({
    db: {
      provider: "postgresql",
      url: pooledDatabaseUrl(databaseURL),
      // Keystone returns failed queries as values; this makes them throw so transactions roll back.
      extendPrismaClient: throwKeystonePrismaErrors,
      extendPrismaSchema: addDatabaseConstraints
    },
    lists: models,
    storage: storageConfig(),
    ui: {
      isAccessAllowed: ({ session }) => session?.data.role?.canAccessDashboard ?? false
    },
    server: { maxFileSize: 12 * 1024 * 1024 },
    // MCP OAuth bearer tokens resolve to the approving user; everything else is unchanged.
    session: withMcpBearerSessions((0, import_session.statelessSessions)(sessionConfig)),
    graphql: {
      extendGraphqlSchema
    }
  })
);

// keystone.ts
var keystone_default2 = keystone_default;
//# sourceMappingURL=config.js.map
