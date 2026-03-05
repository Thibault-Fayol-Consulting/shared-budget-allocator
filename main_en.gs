/**
 * shared-budget-allocator - Google Ads Script for SMBs
 * Author: Thibault Fayol
 */
var CONFIG = { TEST_MODE: true, EMAIL: "contact@domain.com" };
function main(){
  var budgetIter = AdsApp.budgets().withCondition("Amount > 0").get();
  while(budgetIter.hasNext()){
    var budget = budgetIter.next();
    var cost = budget.getStatsFor("TODAY").getCost();
    Logger.log("Budget " + budget.getName() + " spent " + cost);
    // Adjust logic here
  }
}