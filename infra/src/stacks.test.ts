import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { describe, expect, test } from 'vitest';
import { BudgetStack } from './budget-stack.ts';
import { DomainStack } from './domain-stack.ts';
import { puzzleCode } from './edge.ts';
import { SiteStack } from './site-stack.ts';

const env = { region: 'us-east-1' };
const budget = Template.fromStack(new BudgetStack(new App(), 'Budget', { env }));
const app = new App();
const domainStack = new DomainStack(app, 'Domain', { env });
const site = Template.fromStack(new SiteStack(app, 'Site', { env, zone: domainStack.zone }));
const domain = Template.fromStack(domainStack);

/** The one resource of this type, or the one whose name starts like this. */
const idOf = (type: string, name = ''): string => {
  const ids = Object.keys(site.findResources(type)).filter((id) => id.startsWith(name));
  const [id] = ids;
  if (!id || ids.length > 1) throw new Error(`There should be exactly one ${type} ${name}`);
  return id;
};
const propertiesOf = (type: string, name?: string) =>
  site.findResources(type)[idOf(type, name)]?.Properties;

test('an email goes out at $1, $5 and $10', () => {
  const [{ Properties }] = Object.values(budget.findResources('AWS::Budgets::Budget')) as [
    { Properties: { NotificationsWithSubscribers: Notice[] } },
  ];
  type Notice = {
    Notification: { Threshold: number; ThresholdType: string };
    Subscribers: { Address: string; SubscriptionType: string }[];
  };

  expect(
    Properties.NotificationsWithSubscribers.map(({ Notification, Subscribers }) => [
      Notification.Threshold,
      Notification.ThresholdType,
      Subscribers,
    ]),
  ).toEqual(
    [1, 5, 10].map((dollars) => [
      dollars,
      'ABSOLUTE_VALUE',
      [{ Address: 'devcullen@proton.me', SubscriptionType: 'EMAIL' }],
    ]),
  );
});

describe('the domain', () => {
  test('stays when the rest is taken down, because the seller knows its name servers', () => {
    const [zone, ...others] = Object.values(domain.findResources('AWS::Route53::HostedZone'));
    expect(others).toEqual([]);
    expect(zone?.Properties.Name).toBe('wikipin.app.');
    expect(zone?.DeletionPolicy).toBe('Retain');
    expect(domainStack.terminationProtection).toBe(true);
  });

  test('leads to the site, with and without www, for old and new networks', () => {
    const records = Object.values(site.findResources('AWS::Route53::RecordSet'));
    expect(records.map(({ Properties: { Name, Type } }) => `${Name} ${Type}`).toSorted()).toEqual([
      'wikipin.app. A',
      'wikipin.app. AAAA',
      'www.wikipin.app. A',
      'www.wikipin.app. AAAA',
    ]);
    for (const { Properties } of records) {
      expect(JSON.stringify(Properties.AliasTarget.DNSName)).toContain(
        idOf('AWS::CloudFront::Distribution'),
      );
    }
  });

  test('has a certificate that renews itself', () => {
    const certificate = propertiesOf('AWS::CertificateManager::Certificate');
    expect(certificate).toMatchObject({
      DomainName: 'wikipin.app',
      SubjectAlternativeNames: ['www.wikipin.app'],
      // AWS renews it as long as the records of the domain prove that it is ours.
      ValidationMethod: 'DNS',
    });
    const { DistributionConfig } = propertiesOf('AWS::CloudFront::Distribution');
    expect(DistributionConfig.Aliases).toEqual(['wikipin.app', 'www.wikipin.app']);
    expect(DistributionConfig.ViewerCertificate).toEqual({
      AcmCertificateArn: { Ref: idOf('AWS::CertificateManager::Certificate') },
      MinimumProtocolVersion: 'TLSv1.2_2021',
      SslSupportMethod: 'sni-only',
    });
  });
});

test('there are two buckets, so that no address of the site can lead to a puzzle', () => {
  site.resourceCountIs('AWS::S3::Bucket', 2);
});

describe.each([
  ['Files', ['s3:GetObject', 's3:ListBucket']],
  // Nobody can find out which days are ready.
  ['Puzzles', ['s3:GetObject']],
])('the bucket called %s', (name, rights) => {
  test('is private, encrypted and keeps old versions', () => {
    expect(propertiesOf('AWS::S3::Bucket', name)).toMatchObject({
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [
          { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } },
        ],
      },
      VersioningConfiguration: { Status: 'Enabled' },
    });
  });

  test('stays when the rest is taken down', () => {
    const bucket = site.findResources('AWS::S3::Bucket')[idOf('AWS::S3::Bucket', name)];
    expect(bucket?.DeletionPolicy).toBe('Retain');
  });

  test('lets in nobody but this one distribution, and only to read', () => {
    const policy = propertiesOf('AWS::S3::BucketPolicy', name);
    expect(policy.Bucket).toEqual({ Ref: idOf('AWS::S3::Bucket', name) });
    const statements: Statement[] = policy.PolicyDocument.Statement;
    type Statement = { Effect: string; Action: string[]; Principal: object; Condition: object };
    const allowed = statements.filter(({ Effect }) => Effect === 'Allow');

    expect(allowed.flatMap(({ Action }) => Action)).toEqual(rights);
    for (const { Principal, Condition } of allowed) {
      expect(Principal).toEqual({ Service: 'cloudfront.amazonaws.com' });
      expect(JSON.stringify(Condition)).toContain('AWS:SourceArn');
      expect(JSON.stringify(Condition)).toContain(idOf('AWS::CloudFront::Distribution'));
    }
  });

  test('refuses connections without encryption', () => {
    expect(propertiesOf('AWS::S3::BucketPolicy', name).PolicyDocument.Statement).toContainEqual(
      expect.objectContaining({
        Effect: 'Deny',
        Action: 's3:*',
        Principal: { AWS: '*' },
        Condition: { Bool: { 'aws:SecureTransport': 'false' } },
      }),
    );
  });
});

describe('the site', () => {
  const { DistributionConfig: config } = propertiesOf('AWS::CloudFront::Distribution');

  /** What happens to pages and other files, and what happens to puzzles. */
  const behaviors = [config.DefaultCacheBehavior, ...config.CacheBehaviors];

  test('is only served over HTTPS', () => {
    for (const { ViewerProtocolPolicy } of behaviors) {
      expect(ViewerProtocolPolicy).toBe('redirect-to-https');
    }
  });

  test('gets puzzles, and nothing else, from their own bucket', () => {
    const originOf = (bucket: string) =>
      config.Origins.find(({ DomainName }: { DomainName: object }) =>
        JSON.stringify(DomainName).includes(idOf('AWS::S3::Bucket', bucket)),
      ).Id;

    expect(
      behaviors.map(({ PathPattern, TargetOriginId }) => [PathPattern, TargetOriginId]),
    ).toEqual([
      [undefined, originOf('Files')],
      ['/puzzles/*', originOf('Puzzles')],
    ]);
  });

  test('looks at the day before it hands out a puzzle', () => {
    type Association = { EventType: string; FunctionARN: unknown };
    const functions = behaviors.map(({ FunctionAssociations }) =>
      Object.fromEntries(
        FunctionAssociations.map(({ EventType, FunctionARN }: Association) => [
          EventType,
          FunctionARN,
        ]),
      ),
    );
    const called = (name: string) => ({
      'Fn::GetAtt': [idOf('AWS::CloudFront::Function', name), 'FunctionARN'],
    });

    expect(functions).toEqual([
      { 'viewer-request': called('FindPage'), 'viewer-response': called('AddHeaders') },
      { 'viewer-request': called('OnlyOpenDays'), 'viewer-response': called('AddHeaders') },
    ]);
    expect(propertiesOf('AWS::CloudFront::Function', 'OnlyOpenDays').FunctionCode).toBe(puzzleCode);
  });

  test('shows the game at its main address, and never a list of files', () => {
    expect(config.DefaultRootObject).toBe('index.html');
  });

  test('says 404 when there is nothing at an address', () => {
    expect(config.CustomErrorResponses).toEqual([
      { ErrorCode: 404, ResponseCode: 404, ResponsePagePath: '/404.html' },
    ]);
  });

  test('uses nothing that the Free plan leaves out', () => {
    // AWS's own rules have fixed ids. Ours would be resources of this stack.
    for (const { CachePolicyId, ResponseHeadersPolicyId, ForwardedValues } of behaviors) {
      expect(CachePolicyId).toBeTypeOf('string');
      expect(ResponseHeadersPolicyId).toBeTypeOf('string');
      expect(ForwardedValues).toBeUndefined();
    }
    expect(behaviors.length).toBeLessThanOrEqual(5);
    expect(config.Logging).toBeUndefined();
    expect(propertiesOf('AWS::WAFv2::WebACL').Rules.length).toBeLessThanOrEqual(5);
  });

  test('is on the Free plan, together with its firewall and its domain', () => {
    const { PlanFamily, PlanTier, ResourceArns } = propertiesOf(
      'AWS::PricingPlanManager::Subscription',
    );
    expect([PlanFamily, PlanTier]).toEqual(['CloudFront', 'FREE']);
    expect(ResourceArns).toHaveLength(3);
    expect(JSON.stringify(ResourceArns[0])).toContain(idOf('AWS::CloudFront::Distribution'));
    expect(JSON.stringify(ResourceArns[1])).toContain(idOf('AWS::WAFv2::WebACL'));
    expect(JSON.stringify(ResourceArns[2])).toContain(':hostedzone/');
  });
});

test('the firewall blocks known attacks and floods', () => {
  type Rule = { Name: string; Priority: number; Action?: object; OverrideAction?: object };
  const rules: Rule[] = propertiesOf('AWS::WAFv2::WebACL').Rules;

  expect(rules.map(({ Name }) => Name)).toEqual([
    'TooManyRequests',
    'AWSManagedRulesAmazonIpReputationList',
    'AWSManagedRulesKnownBadInputsRuleSet',
    'AWSManagedRulesCommonRuleSet',
  ]);
  for (const { Name, Action, OverrideAction } of rules) {
    // "None" means that AWS's list may block. The other choice is to only count.
    expect(Action ?? OverrideAction, Name).toEqual(Action ? { Block: {} } : { None: {} });
  }
});

describe('GitHub', () => {
  test('gets in only from main, with a job that the owner has approved', () => {
    const [statement, ...others] = propertiesOf('AWS::IAM::Role', 'Uploader')
      .AssumeRolePolicyDocument.Statement;
    expect(others).toEqual([]);
    expect(statement.Action).toBe('sts:AssumeRoleWithWebIdentity');
    expect(statement.Condition).toEqual({
      StringEquals: {
        'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
        'token.actions.githubusercontent.com:sub':
          'repo:d-kilc@59614787/wikipin@1515597210:environment:live',
        'token.actions.githubusercontent.com:ref': 'refs/heads/main',
      },
    });
  });

  test('can only add files to this bucket and refresh this site', () => {
    const { Statement } = propertiesOf('AWS::IAM::Policy', 'Uploader').PolicyDocument;
    expect(Statement).toEqual([
      {
        Effect: 'Allow',
        Action: 's3:PutObject',
        Resource: {
          'Fn::Join': ['', [{ 'Fn::GetAtt': [idOf('AWS::S3::Bucket', 'Files'), 'Arn'] }, '/*']],
        },
      },
      {
        Effect: 'Allow',
        Action: ['cloudfront:CreateInvalidation', 'cloudfront:GetInvalidation'],
        Resource: expect.anything(),
      },
    ]);
    expect(JSON.stringify(Statement[1].Resource)).toContain(idOf('AWS::CloudFront::Distribution'));
    expect(propertiesOf('AWS::IAM::Role', 'Uploader').ManagedPolicyArns).toBeUndefined();
  });
});

describe('the private repo with the puzzles', () => {
  const role = propertiesOf('AWS::IAM::Role', 'PuzzleUploader');

  test('gets in only from its own main branch', () => {
    const [statement, ...others] = role.AssumeRolePolicyDocument.Statement;
    expect(others).toEqual([]);
    expect(statement.Action).toBe('sts:AssumeRoleWithWebIdentity');
    expect(statement.Condition).toEqual({
      StringEquals: {
        'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
        'token.actions.githubusercontent.com:sub':
          'repo:d-kilc@59614787/daily-puzzles@1518295282:ref:refs/heads/main',
        'token.actions.githubusercontent.com:ref': 'refs/heads/main',
      },
    });
  });

  test('can only add puzzles', () => {
    const { Statement } = propertiesOf('AWS::IAM::Policy', 'PuzzleUploader').PolicyDocument;
    const bucket = { 'Fn::GetAtt': [idOf('AWS::S3::Bucket', 'Puzzles'), 'Arn'] };
    expect(Statement).toEqual([
      {
        Effect: 'Allow',
        Action: 's3:PutObject',
        Resource: { 'Fn::Join': ['', [bucket, '/puzzles/*']] },
      },
    ]);
    expect(role.ManagedPolicyArns).toBeUndefined();
  });
});
