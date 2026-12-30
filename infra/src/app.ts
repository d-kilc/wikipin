import { App, Tags } from 'aws-cdk-lib';
import { BudgetStack } from './budget-stack.ts';
import { SiteStack } from './site-stack.ts';

// CloudFront's firewall and certificates only exist in this region. The site itself is worldwide.
const env = { region: 'us-east-1' };

// The stacks have the game's first name. With another one, AWS would build the site again, at a new
// address.
const app = new App();
new BudgetStack(app, 'WikiplaceBudget', { env });
new SiteStack(app, 'WikiplaceSite', { env, terminationProtection: true });
Tags.of(app).add('project', 'wikipin');
