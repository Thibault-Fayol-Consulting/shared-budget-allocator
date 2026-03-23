/**
 * --------------------------------------------------------------------------
 * ROAS-Based Budget Allocator — Google Ads Script
 * --------------------------------------------------------------------------
 * Adjusts individual campaign daily budgets based on ROAS performance.
 * Increases budgets for high-ROAS campaigns and decreases for low-ROAS,
 * with configurable caps and floors.
 *
 * This script manages individual campaign budgets, not shared budgets.
 *
 * Author : Thibault Fayol — Thibault Fayol Consulting
 * Website: https://thibaultfayol.com
 * License: MIT
 * --------------------------------------------------------------------------
 */

var CONFIG = {
  TEST_MODE: true,
  NOTIFICATION_EMAIL: 'you@example.com',
  MIN_ROAS_TO_INCREASE: 4.0,
  MAX_ROAS_TO_DECREASE: 2.0,
  ADJUSTMENT_PERCENT: 10,
  MAX_BUDGET_CAP: 500,
  MIN_BUDGET_FLOOR: 5,
  DATE_RANGE: 'LAST_30_DAYS'
};

function main() {
  try {
    Logger.log('ROAS-Based Budget Allocator — start');

    var tz = AdsApp.currentAccount().getTimeZone();
    var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var accountName = AdsApp.currentAccount().getName();

    var query =
      'SELECT campaign.name, campaign.id, ' +
      'metrics.cost_micros, metrics.conversions_value ' +
      'FROM campaign ' +
      'WHERE campaign.status = "ENABLED" ' +
      'AND segments.date DURING ' + CONFIG.DATE_RANGE;

    var rows = AdsApp.search(query);
    var perfData = {};

    while (rows.hasNext()) {
      var row = rows.next();
      var id = row.campaign.id;
      if (!perfData[id]) {
        perfData[id] = { name: row.campaign.name, cost: 0, convValue: 0 };
      }
      perfData[id].cost += row.metrics.costMicros / 1000000;
      perfData[id].convValue += (row.metrics.conversionsValue || 0);
    }

    var changes = [];
    var campIter = AdsApp.campaigns()
      .withCondition('Status = ENABLED')
      .get();

    while (campIter.hasNext()) {
      var camp = campIter.next();
      var data = perfData[camp.getId()];

      if (!data || data.cost <= 0 || !camp.getBudget()) { continue; }

      var roas = data.convValue / data.cost;
      var currentBudget = camp.getBudget().getAmount();
      var newBudget = currentBudget;
      var action = 'NONE';

      if (roas >= CONFIG.MIN_ROAS_TO_INCREASE) {
        newBudget = currentBudget * (1 + CONFIG.ADJUSTMENT_PERCENT / 100);
        action = 'INCREASE';
      } else if (roas <= CONFIG.MAX_ROAS_TO_DECREASE) {
        newBudget = currentBudget * (1 - CONFIG.ADJUSTMENT_PERCENT / 100);
        action = 'DECREASE';
      }

      newBudget = Math.min(newBudget, CONFIG.MAX_BUDGET_CAP);
      newBudget = Math.max(newBudget, CONFIG.MIN_BUDGET_FLOOR);
      newBudget = Math.round(newBudget * 100) / 100;

      if (action !== 'NONE' && newBudget !== currentBudget) {
        Logger.log(camp.getName() + ' — ROAS: ' + roas.toFixed(2) +
          ', $' + currentBudget + ' -> $' + newBudget + ' (' + action + ')');

        if (!CONFIG.TEST_MODE) { camp.getBudget().setAmount(newBudget); }

        changes.push(camp.getName() + ' | ROAS ' + roas.toFixed(2) +
          ' | $' + currentBudget + ' -> $' + newBudget + ' | ' + action);
      }
    }

    var subject = '[Budget Allocator] ' + accountName + ' — ' + today;
    var body = 'ROAS-Based Budget Allocator\nDate: ' + today +
      '\nIncrease above ROAS ' + CONFIG.MIN_ROAS_TO_INCREASE +
      ', decrease below ' + CONFIG.MAX_ROAS_TO_DECREASE +
      '\nAdjustment: ' + CONFIG.ADJUSTMENT_PERCENT + '%' +
      '\nCap: $' + CONFIG.MAX_BUDGET_CAP + ' | Floor: $' + CONFIG.MIN_BUDGET_FLOOR +
      '\nChanges: ' + changes.length + '\n\n';

    if (changes.length > 0) { body += changes.join('\n') + '\n'; }
    body += '\n' + (CONFIG.TEST_MODE ? '(TEST MODE)\n' : '');

    MailApp.sendEmail(CONFIG.NOTIFICATION_EMAIL, subject, body);
    Logger.log('Done. ' + changes.length + ' changes.');

  } catch (e) {
    Logger.log('ERROR: ' + e.message);
    MailApp.sendEmail(CONFIG.NOTIFICATION_EMAIL,
      '[Budget Allocator] Error', e.message + '\n' + e.stack);
  }
}
