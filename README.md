# ROAS-Based Budget Allocator

A Google Ads Script that automatically adjusts individual campaign daily budgets based on ROAS performance.

**Important:** This script adjusts individual campaign budgets based on ROAS performance. It does not manage shared budgets.

## What It Does

- Pulls campaign cost and conversion value via GAQL
- Calculates ROAS for each campaign over the configured date range
- Increases budget for high-ROAS campaigns, decreases for low-ROAS
- Enforces maximum and minimum budget caps
- Sends an email report of all budget adjustments

## Setup

1. In Google Ads, go to **Tools & Settings > Bulk Actions > Scripts**
2. Paste the contents of `main_en.gs` (or `main_fr.gs` for French)
3. Update the `CONFIG` values
4. Set `TEST_MODE` to `false` when ready
5. Schedule the script to run daily

## CONFIG Reference

| Parameter              | Type    | Default        | Description                                              |
|------------------------|---------|----------------|----------------------------------------------------------|
| `TEST_MODE`            | Boolean | `true`         | When true, logs changes but does not modify budgets      |
| `NOTIFICATION_EMAIL`   | String  | —              | Email address for reports and error alerts                |
| `MIN_ROAS_TO_INCREASE` | Number  | `4.0`          | ROAS threshold — campaigns above this get a budget boost |
| `MAX_ROAS_TO_DECREASE` | Number  | `2.0`          | ROAS floor — campaigns below this get a budget cut       |
| `ADJUSTMENT_PERCENT`   | Number  | `10`           | Percentage to adjust budget by                           |
| `MAX_BUDGET_CAP`       | Number  | `500`          | Maximum daily budget (prevents runaway increases)        |
| `MIN_BUDGET_FLOOR`     | Number  | `5`            | Minimum daily budget                                     |
| `DATE_RANGE`           | String  | `LAST_30_DAYS` | GAQL date range for ROAS calculation                     |

## How It Works

1. Runs a GAQL query to get cost and conversion value per campaign
2. Calculates ROAS = conversion value / cost
3. Adjusts budgets up or down by `ADJUSTMENT_PERCENT`%
4. Clamps between floor and cap
5. Sends email report

## Requirements

- Google Ads account with conversion tracking and conversion value
- Google Ads Scripts access

## License

MIT — Thibault Fayol Consulting
