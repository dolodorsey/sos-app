'use client';

import CustomerPresence from '@/components/CustomerPresence';
import dynamic from 'next/dynamic';
import SOSCustomerOperationsHost from '@/components/SOSCustomerOperationsHost';
import SOSCustomerCancellationHost from '@/components/SOSCustomerCancellationHost';
import SOSCustomerCoverageStatusHost from '@/components/SOSCustomerCoverageStatusHost';
import SOSCustomerTruthHost from '@/components/SOSCustomerTruthHost';
import SOSCustomerReceiptHost from '@/components/SOSCustomerReceiptHost';
import SOSNotificationInboxHost from '@/components/SOSNotificationInboxHost';
import SOSShareTrackingHost from '@/components/SOSShareTrackingHost';
import SOSSettlementReviewHost from '@/components/SOSSettlementReviewHost';
import SOSPaymentReadinessHost from '@/components/SOSPaymentReadinessHost';
import SOSMissionChatHost from '@/components/SOSMissionChatHost';
import SOSMembershipHost from '@/components/SOSMembershipHost';
import SOSRewardsHost from '@/components/SOSRewardsHost';
import SOSProfileToolsHost from '@/components/SOSProfileToolsHost';
import SOSPushRegistrationHost from '@/components/SOSPushRegistrationHost';
import SOSShellControlHost from '@/components/SOSShellControlHost';
import SOSSubcategoryRestoreHost from '@/components/SOSSubcategoryRestoreHost';
import SOSHeroRecruitmentWidget from '@/components/SOSHeroRecruitmentWidget';
import SOSLoading from '@/components/SOSLoading';

const SOSCustomerRealtimeShell = dynamic(() => import('@/components/SOSCustomerRealtimeShell'), {
  ssr: false,
  loading: () => <SOSLoading label="Connecting the response network" />,
});

export default function AppPage() {
  return <><CustomerPresence/><SOSPaymentReadinessHost audience="customer"/><SOSPushRegistrationHost/><SOSNotificationInboxHost/><SOSCustomerRealtimeShell/><SOSShellControlHost/><SOSSubcategoryRestoreHost/><SOSCustomerCoverageStatusHost/><SOSCustomerTruthHost/><SOSCustomerOperationsHost/><SOSCustomerCancellationHost/><SOSSettlementReviewHost/><SOSMissionChatHost/><SOSMembershipHost/><SOSRewardsHost/><SOSProfileToolsHost/><SOSCustomerReceiptHost/><SOSShareTrackingHost/><SOSHeroRecruitmentWidget/></>;
}
