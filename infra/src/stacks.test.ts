import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { describe, expect, test } from 'vitest';
import { BudgetStack } from './budget-stack.ts';
import { SiteStack } from './site-stack.ts';

const env = { region: 'us-east-1' };
const budget = Template.fromStack(new BudgetStack(new App(), 'Budget', { env }));
const site = Template.fromStack(new SiteStack(new App(), 'Site', { env }));

const idOf = (type: string): string => {
  const [id, ...others] = Object.keys(site.findResources(type));
  if (!id || others.length > 0) throw new Error(`There should be exactly one ${type}`);
  return id;
};
const propertiesOf = (type: string) => site.findResources(type)[idOf(type)]?.Properties;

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

describe('the bucket', () => {
  test('is private, encrypted and keeps old versions', () => {
    expect(propertiesOf('AWS::S3::Bucket')).toMatchObject({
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
    site.hasResource('AWS::S3::Bucket', { DeletionPolicy: 'Retain' });
  });

  test('lets in nobody but this one distribution, and only to read', () => {
    const statements: Statement[] = propertiesOf('AWS::S3::BucketPolicy').PolicyDocument.Statement;
    type Statement = { Effect: string; Action: string[]; Principal: object; Condition: object };
    const allowed = statements.filter(({ Effect }) => Effect === 'Allow');

    expect(allowed.flatMap(({ Action }) => Action)).toEqual(['s3:GetObject', 's3:ListBucket']);
    for (const { Principal, Condition } of allowed) {
      expect(Principal).toEqual({ Service: 'cloudfront.amazonaws.com' });
      expect(JSON.stringify(Condition)).toContain('AWS:SourceArn');
      expect(JSON.stringify(Condition)).toContain(idOf('AWS::CloudFront::Distribution'));
    }
  });

  test('refuses connections without encryption', () => {
    site.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: 'Deny',
            Action: 's3:*',
            Principal: { AWS: '*' },
            Condition: { Bool: { 'aws:SecureTransport': 'false' } },
          }),
        ]),
      },
    });
  });
});

describe('the site', () => {
  const { DistributionConfig: config } = propertiesOf('AWS::CloudFront::Distribution');

  test('is only served over HTTPS', () => {
    expect(config.DefaultCacheBehavior.ViewerProtocolPolicy).toBe('redirect-to-https');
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
    expect(config.DefaultCacheBehavior.CachePolicyId).toBeTypeOf('string');
    expect(config.DefaultCacheBehavior.ResponseHeadersPolicyId).toBeTypeOf('string');
    expect(config.DefaultCacheBehavior.ForwardedValues).toBeUndefined();
    expect(config.CacheBehaviors ?? []).toEqual([]);
    expect(config.Logging).toBeUndefined();
    expect(propertiesOf('AWS::WAFv2::WebACL').Rules.length).toBeLessThanOrEqual(5);
  });

  test('is on the Free plan, together with its firewall', () => {
    const { PlanFamily, PlanTier, ResourceArns } = propertiesOf(
      'AWS::PricingPlanManager::Subscription',
    );
    expect([PlanFamily, PlanTier]).toEqual(['CloudFront', 'FREE']);
    expect(ResourceArns).toHaveLength(2);
    expect(JSON.stringify(ResourceArns[0])).toContain(idOf('AWS::CloudFront::Distribution'));
    expect(JSON.stringify(ResourceArns[1])).toContain(idOf('AWS::WAFv2::WebACL'));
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
    const [statement, ...others] =
      propertiesOf('AWS::IAM::Role').AssumeRolePolicyDocument.Statement;
    expect(others).toEqual([]);
    expect(statement.Action).toBe('sts:AssumeRoleWithWebIdentity');
    expect(statement.Condition).toEqual({
      StringEquals: {
        'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
        'token.actions.githubusercontent.com:sub':
          'repo:d-kilc@59614787/wikiplace@1515597210:environment:live',
        'token.actions.githubusercontent.com:ref': 'refs/heads/main',
      },
    });
  });

  test('can only add files to this bucket and refresh this site', () => {
    const { Statement } = propertiesOf('AWS::IAM::Policy').PolicyDocument;
    expect(Statement).toEqual([
      {
        Effect: 'Allow',
        Action: 's3:PutObject',
        Resource: { 'Fn::Join': ['', [{ 'Fn::GetAtt': [idOf('AWS::S3::Bucket'), 'Arn'] }, '/*']] },
      },
      {
        Effect: 'Allow',
        Action: ['cloudfront:CreateInvalidation', 'cloudfront:GetInvalidation'],
        Resource: expect.anything(),
      },
    ]);
    expect(JSON.stringify(Statement[1].Resource)).toContain(idOf('AWS::CloudFront::Distribution'));
    expect(propertiesOf('AWS::IAM::Role').ManagedPolicyArns).toBeUndefined();
  });
});
