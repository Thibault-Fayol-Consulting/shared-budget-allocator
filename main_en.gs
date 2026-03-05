/**
 * --------------------------------------------------------------------------
 * shared-budget-allocator - Google Ads Script for SMBs
 * --------------------------------------------------------------------------
 * Author: Thibault Fayol - Consultant SEA PME
 * Website: https://thibaultfayol.com
 * License: MIT
 * --------------------------------------------------------------------------
 */
var CONFIG = { TEST_MODE: true, MIN_ROAS_TO_INCREASE: 4.0, MAX_ROAS_TO_DECREASE: 2.0, BUDGET_ADJUST_PERCENT: 10 };
function main() {
    var campIter = AdsApp.campaigns().withCondition("Status = ENABLED").forDateRange("LAST_30_DAYS").get();
    while (campIter.hasNext()) {
        var camp = campIter.next();
        var stats = camp.getStatsFor("LAST_30_DAYS");
        var cost = stats.getCost();
        var convValue = stats.getConversionValue();
        if (cost > 0 && camp.getBudget()) {
            var roas = convValue / cost;
            var currentBudget = camp.getBudget().getAmount();
            if (roas >= CONFIG.MIN_ROAS_TO_INCREASE) {
                var newBudget = currentBudget * (1 + (CONFIG.BUDGET_ADJUST_PERCENT/100));
                Logger.log(camp.getName() + " - High ROAS (" + roas.toFixed(2) + "). Increasing budget to " + newBudget.toFixed(2));
                if (!CONFIG.TEST_MODE) camp.getBudget().setAmount(newBudget);
            } else if (roas <= CONFIG.MAX_ROAS_TO_DECREASE) {
                var newBudget = currentBudget * (1 - (CONFIG.BUDGET_ADJUST_PERCENT/100));
                Logger.log(camp.getName() + " - Low ROAS (" + roas.toFixed(2) + "). Decreasing budget to " + newBudget.toFixed(2));
                if (!CONFIG.TEST_MODE) camp.getBudget().setAmount(newBudget);
            }
        }
    }
}
