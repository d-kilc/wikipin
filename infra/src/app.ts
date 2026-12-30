import { App, Tags } from 'aws-cdk-lib';
import { BudgetStack } from './budget-stack.ts';
import { SiteStack } from './site-stack.ts';

// CloudFront's firewall and certificates only exist in this region. The site itself is worldwide.
const env = { region: 'us-east-1' };

const app = new App();
new BudgetStack(app, 'WikiplaceBudget', { env });
new SiteStack(app, 'WikiplaceSite', { env, terminationProtection: true });
Tags.of(app).add('project', 'wikiplace');
