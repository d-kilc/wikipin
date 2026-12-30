import { CfnOutput, Fn, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import { HostedZone, type IHostedZone } from 'aws-cdk-lib/aws-route53';
import type { Construct } from 'constructs';
import { DOMAIN } from './edge.ts';

/**
 * The address book of the domain. The seller of the domain sends everyone to its name servers. It
 * is on its own, because a new one would have other name servers, and it has to be there before
 * AWS can hand out a certificate.
 */
export class DomainStack extends Stack {
  readonly zone: IHostedZone;

  constructor(scope: Construct, id: string, props: StackProps) {
    super(scope, id, { ...props, terminationProtection: true });

    const zone = new HostedZone(this, 'Zone', { zoneName: DOMAIN });
    zone.applyRemovalPolicy(RemovalPolicy.RETAIN);
    this.zone = zone;

    new CfnOutput(this, 'NameServers', { value: Fn.join(' ', zone.hostedZoneNameServers ?? []) });
  }
}
