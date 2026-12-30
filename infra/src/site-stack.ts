import {
  Annotations,
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
} from 'aws-cdk-lib';
import { Certificate, CertificateValidation } from 'aws-cdk-lib/aws-certificatemanager';
import {
  AccessLevel,
  type AddBehaviorOptions,
  CachePolicy,
  Distribution,
  Function as EdgeFunction,
  FunctionCode,
  FunctionEventType,
  FunctionRuntime,
  HttpVersion,
  ResponseHeadersPolicy,
  SecurityPolicyProtocol,
  ViewerProtocolPolicy,
} from 'aws-cdk-lib/aws-cloudfront';
import { S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import { PolicyStatement, Role, WebIdentityPrincipal } from 'aws-cdk-lib/aws-iam';
import { CfnSubscription } from 'aws-cdk-lib/aws-pricingplanmanager';
import { AaaaRecord, ARecord, type IHostedZone, RecordTarget } from 'aws-cdk-lib/aws-route53';
import { CloudFrontTarget } from 'aws-cdk-lib/aws-route53-targets';
import { BlockPublicAccess, Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import { CfnWebACL } from 'aws-cdk-lib/aws-wafv2';
import type { Construct } from 'constructs';
import { DOMAIN, puzzleCode, requestCode, responseCode } from './edge.ts';

/**
 * How GitHub signs a job of this repo that the owner has approved. The numbers are the ids of the
 * owner and the repo, so someone who takes over an old name still can't get in.
 */
const APPROVED_JOB = 'repo:d-kilc@59614787/wikipin@1515597210:environment:live';
/**
 * A job of the private repo with the puzzles. It runs every day, so nobody has to approve it. All it
 * can do is add puzzles, and those are only data.
 */
const DAILY_JOB = 'repo:d-kilc@59614787/daily-puzzles@1518295282:ref:refs/heads/main';
const GITHUB = 'token.actions.githubusercontent.com';

interface SiteProps extends StackProps {
  /** The address book of the domain. */
  zone: IHostedZone;
}

/**
 * The website: a private bucket with its files, another one with the daily puzzles, and CloudFront,
 * which serves them to everyone.
 */
export class SiteStack extends Stack {
  constructor(scope: Construct, id: string, { zone, ...props }: SiteProps) {
    super(scope, id, props);

    const files = this.#createBucket('Files');
    // Puzzles are uploaded days ahead. In a bucket of their own, no address can lead to one except
    // through the function that looks at the day.
    const puzzles = this.#createBucket('Puzzles');

    const firewall = this.#createFirewall();
    const addHeaders = this.#createFunction('AddHeaders', responseCode);

    // CloudFront's Free plan has no headers or caching rules of our own. AWS's ready-made ones cover
    // most of it, and a function adds the rest.
    const behavior = (onRequest: EdgeFunction) =>
      ({
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: ResponseHeadersPolicy.SECURITY_HEADERS,
        functionAssociations: [
          { eventType: FunctionEventType.VIEWER_REQUEST, function: onRequest },
          { eventType: FunctionEventType.VIEWER_RESPONSE, function: addHeaders },
        ],
      }) satisfies AddBehaviorOptions;

    // Free, and AWS renews it as long as the domain leads here.
    const certificate = new Certificate(this, 'Certificate', {
      domainName: DOMAIN,
      subjectAlternativeNames: [`www.${DOMAIN}`],
      validation: CertificateValidation.fromDns(zone),
    });

    const distribution = new Distribution(this, 'Site', {
      comment: 'Wikipin',
      domainNames: [DOMAIN, `www.${DOMAIN}`],
      certificate,
      minimumProtocolVersion: SecurityPolicyProtocol.TLS_V1_2_2021,
      defaultRootObject: 'index.html',
      httpVersion: HttpVersion.HTTP2_AND_3,
      webAclId: firewall.attrArn,
      defaultBehavior: {
        // Without the right to list files, a missing one would look like a forbidden one.
        origin: S3BucketOrigin.withOriginAccessControl(files, {
          originAccessLevels: [AccessLevel.READ, AccessLevel.LIST],
        }),
        ...behavior(this.#createFunction('FindPage', requestCode)),
      },
      additionalBehaviors: {
        '/puzzles/*': {
          origin: S3BucketOrigin.withOriginAccessControl(puzzles),
          ...behavior(this.#createFunction('OnlyOpenDays', puzzleCode)),
        },
      },
      errorResponses: [{ httpStatus: 404, responseHttpStatus: 404, responsePagePath: '/404.html' }],
    });

    // The warning is about "/", which would list the files if there were no `defaultRootObject`.
    Annotations.of(distribution).acknowledgeWarning(
      '@aws-cdk/aws-cloudfront-origins:listBucketSecurityRisk',
    );

    const target = RecordTarget.fromAlias(new CloudFrontTarget(distribution));
    for (const [name, recordName] of [
      ['Main', DOMAIN],
      ['Www', `www.${DOMAIN}`],
    ] as const) {
      new ARecord(this, `${name}Record`, { zone, recordName, target });
      new AaaaRecord(this, `${name}RecordV6`, { zone, recordName, target });
    }

    // A fixed price of nothing, firewall and domain included. With too many visitors the site gets slower, but
    // it never costs more.
    new CfnSubscription(this, 'FreePlan', {
      planFamily: 'CloudFront',
      planTier: 'FREE',
      resourceArns: [distribution.distributionArn, firewall.attrArn, zone.hostedZoneArn],
    });

    const uploader = this.#createUploader('Uploader', {
      description: 'Lets an approved GitHub job upload the Wikipin site',
      job: APPROVED_JOB,
      where: files.arnForObjects('*'),
    });
    uploader.addToPolicy(
      new PolicyStatement({
        actions: ['cloudfront:CreateInvalidation', 'cloudfront:GetInvalidation'],
        resources: [distribution.distributionArn],
      }),
    );

    const puzzleUploader = this.#createUploader('PuzzleUploader', {
      description: 'Lets a daily GitHub job upload the next Wikipin puzzles',
      job: DAILY_JOB,
      where: puzzles.arnForObjects('puzzles/*'),
    });

    new CfnOutput(this, 'Address', { value: `https://${DOMAIN}` });
    new CfnOutput(this, 'BucketName', { value: files.bucketName });
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new CfnOutput(this, 'UploaderRole', { value: uploader.roleArn });
    new CfnOutput(this, 'PuzzleBucketName', { value: puzzles.bucketName });
    new CfnOutput(this, 'PuzzleUploaderRole', { value: puzzleUploader.roleArn });
  }

  /** Private, and it stays when everything else is taken down. */
  #createBucket(id: string) {
    return new Bucket(this, id, {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      minimumTLSVersion: 1.2,
      versioned: true,
      lifecycleRules: [
        {
          noncurrentVersionExpiration: Duration.days(90),
          abortIncompleteMultipartUploadAfter: Duration.days(1),
        },
      ],
      removalPolicy: RemovalPolicy.RETAIN,
    });
  }

  /** A role for one kind of GitHub job. It can add files, but it can't delete or even read any. */
  #createUploader(
    id: string,
    { description, job, where }: { description: string; job: string; where: string },
  ) {
    // The account already knows GitHub, because another project uses it too.
    const provider = `arn:${this.partition}:iam::${this.account}:oidc-provider/${GITHUB}`;
    const role = new Role(this, id, {
      description,
      assumedBy: new WebIdentityPrincipal(provider, {
        StringEquals: {
          [`${GITHUB}:aud`]: 'sts.amazonaws.com',
          [`${GITHUB}:sub`]: job,
          [`${GITHUB}:ref`]: 'refs/heads/main',
        },
      }),
      maxSessionDuration: Duration.hours(1),
    });
    role.addToPolicy(new PolicyStatement({ actions: ['s3:PutObject'], resources: [where] }));
    return role;
  }

  #createFunction(id: string, code: string) {
    return new EdgeFunction(this, id, {
      code: FunctionCode.fromInline(code),
      runtime: FunctionRuntime.JS_2_0,
    });
  }

  /** Blocks known attacks, and anyone who asks for far more than a player needs. */
  #createFirewall() {
    const seen = (metricName: string) => ({
      metricName,
      cloudWatchMetricsEnabled: true,
      sampledRequestsEnabled: true,
    });
    const listsFromAws = [
      'AWSManagedRulesAmazonIpReputationList',
      'AWSManagedRulesKnownBadInputsRuleSet',
      'AWSManagedRulesCommonRuleSet',
    ];

    return new CfnWebACL(this, 'Firewall', {
      scope: 'CLOUDFRONT',
      defaultAction: { allow: {} },
      visibilityConfig: seen('wikipin'),
      rules: [
        {
          name: 'TooManyRequests',
          priority: 0,
          // Someone's first game takes about 12 requests. A whole school can share one address.
          statement: { rateBasedStatement: { aggregateKeyType: 'IP', limit: 2000 } },
          action: { block: {} },
          visibilityConfig: seen('TooManyRequests'),
        },
        ...listsFromAws.map((name, index) => ({
          name,
          priority: index + 1,
          statement: { managedRuleGroupStatement: { vendorName: 'AWS', name } },
          overrideAction: { none: {} },
          visibilityConfig: seen(name),
        })),
      ],
    });
  }
}
