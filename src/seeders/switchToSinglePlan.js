/**
 * Adds the single per-location plan and stops offering the old plans to new shops.
 * Shops already on an old plan keep it. Prints what it would do unless run with --apply.
 *
 *   npm run plans:single            (preview)
 *   npm run plans:single -- --apply
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const PlanCatalog = require('../models/PlanCatalog');
const Tenant = require('../models/Tenant');
const TenantSubscription = require('../models/TenantSubscription');
const { getEntitlements } = require('../services/entitlementsService');
const { SINGLE_PLAN, RETIRED_PLAN_KEYS } = require('../config/plans');

async function shopEntitlements() {
    const [tenants, subscriptions] = await Promise.all([
        Tenant.distinct('tenantId'),
        TenantSubscription.distinct('tenantId')
    ]);
    const result = {};
    const log = console.log;
    console.log = () => {}; // getEntitlements logs a line for every call
    try {
        for (const id of new Set([...tenants, ...subscriptions])) result[id] = await getEntitlements(id);
    } finally {
        console.log = log;
    }
    return result;
}

async function run() {
    const apply = process.argv.includes('--apply');
    await connectDB();

    const before = await shopEntitlements();
    console.log('Shops now:');
    for (const [id, e] of Object.entries(before)) console.log(`  ${id}: ${e.planKey}`);

    const exists = await PlanCatalog.exists({ planKey: SINGLE_PLAN.planKey });
    const retiring = await PlanCatalog.distinct('planKey', { planKey: { $in: RETIRED_PLAN_KEYS }, isActive: true });
    console.log(`Plan to add: ${exists ? 'none, it already exists and will be left as it is' : SINGLE_PLAN.planKey}`);
    console.log(`Plans to hide from new shops: ${retiring.join(', ') || 'none'}`);

    if (!apply) {
        console.log('Preview only. Nothing was changed. Run again with --apply to make these changes.');
    } else {
        if (!exists) await PlanCatalog.create(SINGLE_PLAN);
        await PlanCatalog.updateMany({ planKey: { $in: retiring } }, { $set: { isActive: false, updatedAtUtc: new Date() } });

        const after = await shopEntitlements();
        const changed = Object.keys(before).filter((id) => JSON.stringify(before[id]) !== JSON.stringify(after[id]));
        console.log(`Done. Checked ${Object.keys(before).length} shops: ${changed.length ? `CHANGED: ${changed.join(', ')}` : 'none changed'}.`);
        if (changed.length) process.exitCode = 1;
    }
    await mongoose.disconnect();
}

run().catch((e) => {
    console.error(e);
    process.exit(1);
});
