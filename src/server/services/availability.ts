export function isOpen(campaign: { isActive: boolean; startsAt: Date | null; endsAt: Date | null }, now = new Date()) {
  return campaign.isActive && (!campaign.startsAt || campaign.startsAt <= now) &&
    (!campaign.endsAt || campaign.endsAt >= now);
}
