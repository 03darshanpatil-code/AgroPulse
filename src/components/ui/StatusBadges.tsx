import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  BadgeCheck,
  CircleSlash2,
  Clock3,
  FlaskConical,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  CropStatus,
  ModerationStatus,
  RequirementStatus,
  SuggestionStatus,
  VerificationStatus,
} from '../../types';
import { Badge } from './Badge';

const iconClass = 'h-3.5 w-3.5 shrink-0';

export function SampleBadge({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <Badge tone="amber" icon={<FlaskConical className={iconClass} aria-hidden="true" />}>
      {label ?? t('common.sample')}
    </Badge>
  );
}

export function CropStatusBadge({ status }: { status: CropStatus }) {
  const { t } = useTranslation();
  if (status === 'available') {
    return (
      <Badge tone="green" dot>
        {t('crops.statusAvailable')}
      </Badge>
    );
  }
  if (status === 'sold') {
    return (
      <Badge tone="slate" icon={<BadgeCheck className={iconClass} aria-hidden="true" />}>
        {t('crops.statusSold')}
      </Badge>
    );
  }
  return (
    <Badge tone="red" icon={<CircleSlash2 className={iconClass} aria-hidden="true" />}>
      {t('crops.statusUnavailable')}
    </Badge>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const { t } = useTranslation();
  if (status === 'verified') {
    return (
      <Badge tone="green" icon={<ShieldCheck className={iconClass} aria-hidden="true" />}>
        {t('buyers.verified')}
      </Badge>
    );
  }
  if (status === 'pending') {
    return (
      <Badge tone="amber" icon={<Clock3 className={iconClass} aria-hidden="true" />}>
        {t('buyers.pending')}
      </Badge>
    );
  }
  return (
    <Badge tone="slate" icon={<ShieldAlert className={iconClass} aria-hidden="true" />}>
      {t('buyers.unverified')}
    </Badge>
  );
}

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  const { t } = useTranslation();
  return status === 'active' ? (
    <Badge tone="lime" dot>
      {t('buyers.active')}
    </Badge>
  ) : (
    <Badge tone="red" dot>
      {t('buyers.expired')}
    </Badge>
  );
}

export function SuggestionStatusBadge({ status }: { status: SuggestionStatus }) {
  const { t } = useTranslation();
  if (status === 'pending') {
    return (
      <Badge tone="amber" icon={<Clock3 className={iconClass} aria-hidden="true" />}>
        {t('suggest.statusPending')}
      </Badge>
    );
  }
  if (status === 'approved') {
    return (
      <Badge tone="green" icon={<BadgeCheck className={iconClass} aria-hidden="true" />}>
        {t('suggest.statusApproved')}
      </Badge>
    );
  }
  return (
    <Badge tone="red" icon={<CircleSlash2 className={iconClass} aria-hidden="true" />}>
      {t('suggest.statusRejected')}
    </Badge>
  );
}

export function ModerationBadge({ status }: { status: ModerationStatus }) {
  const { t } = useTranslation();
  if (status === 'active') {
    return (
      <Badge tone="green" dot>
        {t('adminListings.moderationActive')}
      </Badge>
    );
  }
  if (status === 'flagged') {
    return (
      <Badge tone="amber" icon={<AlertTriangle className={iconClass} aria-hidden="true" />}>
        {t('adminListings.moderationFlagged')}
      </Badge>
    );
  }
  return (
    <Badge tone="red" icon={<ShieldAlert className={iconClass} aria-hidden="true" />}>
      {t('adminListings.moderationRemoved')}
    </Badge>
  );
}
