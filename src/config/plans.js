/** Given to a new shop when no plan is sent. */
const DEFAULT_PLAN_KEY = 'epospilot';

/**
 * The plan sold to new shops: every feature, priced per location.
 * 'unlimited' is on purpose. A null limit falls back to the limit catalog's default instead.
 * maxLocations is what one payment covers. createTenant raises it when a shop pays for more.
 */
const SINGLE_PLAN = {
    planKey: DEFAULT_PLAN_KEY,
    name: 'EposPilot',
    description: 'Every feature, priced per location',
    priceMetadata: { monthly: 49, yearly: 529.2, currency: 'GBP', perLocation: true },
    features: { repairs: true, reports: true, inventory: true, printing: true, stock_transfer: true, stock_adjustment: true, audit: true, sales: true, invoices: false },
    limits: { maxUsers: 'unlimited', maxLocations: 1, maxRepairsPerMonth: 'unlimited' },
    isActive: true
};

/** No longer sold. Shops already on them keep them, so never delete these from the catalog. */
const RETIRED_PLAN_KEYS = ['starter', 'pro', 'enterprise'];

module.exports = { DEFAULT_PLAN_KEY, SINGLE_PLAN, RETIRED_PLAN_KEYS };
