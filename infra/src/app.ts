import { App, Tags } from 'aws-cdk-lib';
import { BudgetStack } from './budget-stack.ts';
import { DomainStack } from './domain-stack.ts';
import { SiteStack } from './site-stack.ts';

// CloudFront's firewall and certificates only exist in this region. The site itself is worldwide.
const env = { region: 'us-east-1' };

// The older stacks have the game's first name. With another one, AWS would build them again.
const app = new App();
new BudgetStack(app, 'WikiplaceBudget', { env });
const { zone } = new DomainStack(app, 'WikipinDomain', { env });
new SiteStack(app, 'WikiplaceSite', { env, zone, terminationProtection: true });
Tags.of(app).add('project', 'wikipin');
