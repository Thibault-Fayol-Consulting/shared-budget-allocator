/**
 * --------------------------------------------------------------------------
 * Allocateur de Budget par ROAS — Script Google Ads
 * --------------------------------------------------------------------------
 * Ajuste les budgets journaliers des campagnes en fonction de leur ROAS.
 * Augmente les budgets performants et reduit les sous-performants, avec
 * plafonds et planchers configurables.
 *
 * Ce script gere les budgets individuels, pas les budgets partages.
 *
 * Auteur : Thibault Fayol — Thibault Fayol Consulting
 * Site   : https://thibaultfayol.com
 * Licence: MIT
 * --------------------------------------------------------------------------
 */

var CONFIG = {
  TEST_MODE: true,
  NOTIFICATION_EMAIL: 'vous@exemple.com',
  MIN_ROAS_TO_INCREASE: 4.0,
  MAX_ROAS_TO_DECREASE: 2.0,
  ADJUSTMENT_PERCENT: 10,
  MAX_BUDGET_CAP: 500,
  MIN_BUDGET_FLOOR: 5,
  DATE_RANGE: 'LAST_30_DAYS'
};

function main() {
  try {
    Logger.log('Allocateur de Budget par ROAS — demarrage');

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
      var budgetNew = currentBudget;
      var action = 'AUCUN';

      if (roas >= CONFIG.MIN_ROAS_TO_INCREASE) {
        budgetNew = currentBudget * (1 + CONFIG.ADJUSTMENT_PERCENT / 100);
        action = 'HAUSSE';
      } else if (roas <= CONFIG.MAX_ROAS_TO_DECREASE) {
        budgetNew = currentBudget * (1 - CONFIG.ADJUSTMENT_PERCENT / 100);
        action = 'BAISSE';
      }

      budgetNew = Math.min(budgetNew, CONFIG.MAX_BUDGET_CAP);
      budgetNew = Math.max(budgetNew, CONFIG.MIN_BUDGET_FLOOR);
      budgetNew = Math.round(budgetNew * 100) / 100;

      if (action !== 'AUCUN' && budgetNew !== currentBudget) {
        Logger.log(camp.getName() + ' — ROAS : ' + roas.toFixed(2) +
          ', ' + currentBudget + ' -> ' + budgetNew + ' EUR (' + action + ')');
        if (!CONFIG.TEST_MODE) { camp.getBudget().setAmount(budgetNew); }
        changes.push(camp.getName() + ' | ROAS ' + roas.toFixed(2) +
          ' | ' + currentBudget + ' -> ' + budgetNew + ' EUR | ' + action);
      }
    }

    var subject = '[Allocateur Budget] ' + accountName + ' — ' + today;
    var body = 'Allocateur de Budget par ROAS\nDate : ' + today +
      '\nHausse si ROAS > ' + CONFIG.MIN_ROAS_TO_INCREASE +
      ', baisse si ROAS < ' + CONFIG.MAX_ROAS_TO_DECREASE +
      '\nAjustement : ' + CONFIG.ADJUSTMENT_PERCENT + '%' +
      '\nPlafond : ' + CONFIG.MAX_BUDGET_CAP + ' | Plancher : ' + CONFIG.MIN_BUDGET_FLOOR +
      '\nModifications : ' + changes.length + '\n\n';

    if (changes.length > 0) { body += changes.join('\n') + '\n'; }
    body += '\n' + (CONFIG.TEST_MODE ? '(MODE TEST)\n' : '');

    MailApp.sendEmail(CONFIG.NOTIFICATION_EMAIL, subject, body);
    Logger.log('Termine. ' + changes.length + ' modifications.');

  } catch (e) {
    Logger.log('ERREUR : ' + e.message);
    MailApp.sendEmail(CONFIG.NOTIFICATION_EMAIL,
      '[Allocateur Budget] Erreur', e.message + '\n' + e.stack);
  }
}
