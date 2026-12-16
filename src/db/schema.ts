/**
 * HANDOFF: единая схема Drizzle. Деньги хранятся целыми рублями (integer).
 * site_content.style_json зарезервирован под будущие визуальные настройки
 * и добавляется сидами в старых базах; не удалять без миграции.
 */
import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url").notNull().default("/images/foraging-box.jpg"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    price: integer("price").notNull(),
    oldPrice: integer("old_price"),
    stock: integer("stock").notNull().default(0),
    birdSizes: jsonb("bird_sizes").$type<string[]>().notNull().default([]),
    materials: jsonb("materials").$type<string[]>().notNull().default([]),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    dimensions: text("dimensions").notNull().default(""),
    weightGrams: integer("weight_grams").notNull().default(0),
    careInstructions: text("care_instructions").notNull().default(""),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    badge: text("badge"),
    isVisible: boolean("is_visible").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("products_category_idx").on(table.categoryId),
    index("products_visible_idx").on(table.isVisible),
  ]
);

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  dataBase64: text("data_base64").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    authorName: text("author_name").notNull(),
    birdName: text("bird_name"),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull(),
    isHidden: boolean("is_hidden").notNull().default(false),
    verified: boolean("verified").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("reviews_product_idx").on(table.productId)]
);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email"),
    customerTelegram: text("customer_telegram"),
    comment: text("comment"),
    status: text("status").notNull().default("new"),
    totalAmount: integer("total_amount").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("orders_status_idx").on(table.status)]
);

export interface CustomBoxConfig {
  baseId: number;
  baseName: string;
  basePrice: number;
  baseDimensions: string;
  birdName?: string;
  note?: string;
  totalWeightGrams: number;
  fillings: Array<{
    id: number;
    name: string;
    category: string;
    price: number;
    weightGrams: number;
    quantity: number;
  }>;
}

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    itemType: text("item_type").notNull().default("product"), // 'product' | 'custom_box'
    title: text("title").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    imageUrl: text("image_url"),
    configJson: jsonb("config_json").$type<CustomBoxConfig | null>(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)]
);

export const staffUsers = pgTable("staff_users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("moderator"), // 'owner' | 'admin' | 'moderator'
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const staffSessions = pgTable(
  "staff_sessions",
  {
    id: text("id").primaryKey(), // sha256(token)
    userId: integer("user_id").references(() => staffUsers.id, {
      onDelete: "cascade",
    }),
    isEnvOwner: boolean("is_env_owner").notNull().default(false),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    role: text("role").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("staff_sessions_expires_idx").on(table.expiresAt)]
);

export const staffAudit = pgTable(
  "staff_audit",
  {
    id: serial("id").primaryKey(),
    actorUsername: text("actor_username").notNull(),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    details: text("details"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("staff_audit_created_idx").on(table.createdAt)]
);

export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  label: text("label").notNull(),
  group: text("group").notNull().default("general"),
  fieldType: text("field_type").notNull().default("text"), // 'text' | 'textarea' | 'image'
  styleJson: jsonb("style_json").$type<Record<string, unknown> | null>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const builderBases = pgTable("builder_bases", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  birdSize: text("bird_size").notNull().default("all"), // 'small' | 'medium' | 'large' | 'all'
  dimensions: text("dimensions").notNull().default(""),
  price: integer("price").notNull(),
  maxFillings: integer("max_fillings").notNull().default(6),
  imageUrl: text("image_url").notNull().default("/images/foraging-box.jpg"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const builderFillings = pgTable("builder_fillings", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull().default("herbs"), // 'herbs' | 'wood' | 'cones' | 'treats' | 'texture'
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  weightGrams: integer("weight_grams").notNull().default(30),
  imageUrl: text("image_url").notNull().default("/images/herbs-mix.jpg"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Order = typeof orders.$inferSelect;
export const archiveExports = pgTable(
  "archive_exports",
  {
    id: serial("id").primaryKey(),
    version: integer("version").notNull().unique(),
    filename: text("filename").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    fileCount: integer("file_count").notNull().default(0),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("archive_exports_created_idx").on(table.createdAt)]
);

export type OrderItem = typeof orderItems.$inferSelect;
export type StaffUser = typeof staffUsers.$inferSelect;
export type StaffAuditEntry = typeof staffAudit.$inferSelect;
export type SiteContentEntry = typeof siteContent.$inferSelect;
export type BuilderBase = typeof builderBases.$inferSelect;
export type BuilderFilling = typeof builderFillings.$inferSelect;
export type ArchiveExport = typeof archiveExports.$inferSelect;
