import { Stack, type StackProps } from 'aws-cdk-lib';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import type { Construct } from 'constructs';

const ALERTS_TO = 'devcullen@proton.me';
/** In dollars. The last one is the budget. */
const ALERTS_AT = [1, 5, 10];

/**
 * Sends an email when a month gets expensive. It covers the whole AWS account, because costs that
 * nobody expected wouldn't carry Wikiplace's name either.
 */
export class BudgetStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps) {
    super(scope, id, props);

    new CfnBudget(this, 'Budget', {
      budget: {
        budgetName: 'wikiplace-alerts',
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: { amount: Math.max(...ALERTS_AT), unit: 'USD' },
      },
      notificationsWithSubscribers: ALERTS_AT.map((threshold) => ({
        notification: {
          notificationType: 'ACTUAL',
          comparisonOperator: 'GREATER_THAN',
          thresholdType: 'ABSOLUTE_VALUE',
          threshold,
        },
        subscribers: [{ subscriptionType: 'EMAIL', address: ALERTS_TO }],
      })),
    });
  }
}
