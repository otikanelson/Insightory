// What each kind of activity is called and how it's drawn.
export const ACTIVITY: Record<string, { label: string; icon: string; tone: "accent" | "good" | "warn" | "bad" | "neutral"; group: string }> = {
  sign_in: { label: "Signed in", icon: "signin", tone: "neutral", group: "signins" },
  sale: { label: "Sale", icon: "cart", tone: "good", group: "sales" },
  stock_added: { label: "Stock added", icon: "plus", tone: "accent", group: "stock" },
  product_registered: { label: "Product registered", icon: "tag", tone: "accent", group: "stock" },
  product_edited: { label: "Product edited", icon: "edit", tone: "neutral", group: "stock" },
  product_deleted: { label: "Product deleted", icon: "trash", tone: "bad", group: "stock" },
  batch_removed: { label: "Batch removed", icon: "trash", tone: "bad", group: "stock" },
  discount: { label: "Discount", icon: "tag", tone: "warn", group: "stock" },
  price_changed: { label: "Price changed", icon: "edit", tone: "warn", group: "stock" },
  staff_added: { label: "Staff added", icon: "user", tone: "accent", group: "team" },
  staff_approved: { label: "Staff approved", icon: "check", tone: "good", group: "team" },
  staff_removed: { label: "Staff removed", icon: "x", tone: "bad", group: "team" },
  permissions_changed: { label: "Permissions changed", icon: "key", tone: "warn", group: "team" },
};

export const ACTIVITY_GROUPS: { key: string; label: string; icon: string }[] = [
  { key: "all", label: "Everything", icon: "pulse" },
  { key: "sales", label: "Sales", icon: "cart" },
  { key: "stock", label: "Stock changes", icon: "box" },
  { key: "signins", label: "Sign-ins", icon: "signin" },
  { key: "team", label: "Team changes", icon: "people" },
];

export const toneVar = (tone: string) =>
  tone === "good" ? ["var(--good-soft)", "var(--good)"]
  : tone === "warn" ? ["var(--warn-soft)", "var(--warn)"]
  : tone === "bad" ? ["var(--bad-soft)", "var(--bad)"]
  : tone === "neutral" ? ["var(--sunken)", "var(--muted)"]
  : ["var(--accent-soft)", "var(--accent-ink)"];
