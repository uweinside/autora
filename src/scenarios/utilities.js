export const UTILITIES_WEEK = [
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-01',
        subject: 'Utilities | Service priorities for the next seven days',
        body: 'Our fictional regional utility has twelve routine meter cabinet visits planned across the North and Riverside service areas. These are scheduled maintenance visits, not emergency repairs. Keep customer appointments and crew availability aligned.\n\nAction: confirm the visit list and flag missing equipment before customer notices go out.\nOwner: Maya Chen, Operations Manager. Deadline: Day 2, 12:00 UTC.\n\nSource: UTL-MAIL-01',
      },
      {
        sourceRef: 'UTL-MAIL-02',
        subject: 'Utilities | Two Riverside visits still need customer confirmation',
        body: 'Ten of the twelve visits are confirmed. Two Riverside customers have not yet accepted a time window. Do not mark those appointments as agreed.\n\nAction: contact both customers and record their preferred windows.\nOwner: Lena Ortiz, Customer Service Lead. Deadline: Day 2, 15:00 UTC.\n\nSource: UTL-MAIL-02',
      },
    ],
    meetings: [
      {
        sourceRef: 'UTL-MTG-01',
        subject: 'Utilities | Operations kickoff',
        body: 'Participants: Maya Chen, Ben Carter (Maintenance Planner), Aisha Patel (Field Supervisor), Lena Ortiz, Sam Reed (Procurement Coordinator).\n\nNotes: Review twelve routine visits. Ten customer windows are confirmed and two remain open. No interruption to service is planned in this exercise.\nDecision: Ben owns the consolidated schedule; Lena confirms customer windows; Sam checks equipment availability.\nAction: return exceptions by Day 2, 12:00 UTC.\n\nSource: UTL-MTG-01. Related: UTL-MAIL-01, UTL-MAIL-02.',
        startTime: '09:00', endTime: '09:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-03',
        subject: 'Utilities | One equipment kit will arrive a day late',
        body: 'The supplier now expects the cabinet kit for Riverside visit R12 on Day 5 instead of Day 4. The other eleven kits are available. This affects one routine visit only; no customer service outage has been reported.\n\nAction: propose a Day 6 visit window and confirm the revised delivery in writing.\nOwner: Sam Reed with Ben Carter. Deadline: Day 3, 10:00 UTC.\n\nSource: UTL-MAIL-03',
      },
      {
        sourceRef: 'UTL-MAIL-04',
        subject: 'Utilities | Customer windows agreed, R12 needs a revised offer',
        body: 'Both previously open customer windows are now confirmed. However, the equipment delay means the agreed Day 4 window for R12 cannot be used. The customer has not yet accepted a replacement.\n\nAction: offer Day 6, 10:00-12:00 UTC, without promising it until the crew and customer agree.\nOwner: Lena Ortiz. Deadline: Day 3, 15:00 UTC.\n\nSource: UTL-MAIL-04. Related: UTL-MAIL-02, UTL-MAIL-03.',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-05',
        subject: 'Utilities | Revised crew plan for Riverside R12',
        body: 'Aisha has confirmed a crew for R12 on Day 6, 10:00-12:00 UTC. The other eleven visits stay on their original schedule. The supplier still expects the missing kit on Day 5.\n\nAction: reserve the crew window and obtain the customer acceptance before issuing the final schedule.\nOwner: Ben Carter. Deadline: Day 3, 16:00 UTC.\n\nSource: UTL-MAIL-05',
      },
      {
        sourceRef: 'UTL-MAIL-06',
        subject: 'Utilities | R12 customer accepts the new visit window',
        body: 'The R12 customer accepted Day 6, 10:00-12:00 UTC. The earlier Day 4 appointment has been removed from the working schedule. All twelve customers now have agreed windows.\n\nAction: send the revised notice and keep a delivery checkpoint on Day 5.\nOwner: Lena Ortiz. Deadline: Day 4, 12:00 UTC.\n\nSource: UTL-MAIL-06. Related: UTL-MAIL-04, UTL-MAIL-05.',
      },
    ],
    meetings: [
      {
        sourceRef: 'UTL-MTG-02',
        subject: 'Utilities | Maintenance coordination',
        body: 'Participants: Ben Carter, Aisha Patel, Lena Ortiz, Sam Reed.\n\nNotes: R12 has moved from Day 4 to Day 6 with crew and customer agreement. Eleven other visits are unchanged. The kit is still expected on Day 5, so completion is not yet assured.\nDecision: publish the revised schedule and check receipt before releasing the R12 crew.\nAction: Sam confirms kit receipt by Day 5, 12:00 UTC.\n\nSource: UTL-MTG-02. Related: UTL-MAIL-03, UTL-MAIL-05, UTL-MAIL-06.',
        startTime: '16:00', endTime: '16:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-07',
        subject: 'Utilities | Revised notices sent and schedule checked',
        body: 'Customer service sent the revised R12 notice. The crew schedule and customer appointment list now both show Day 6, 10:00-12:00 UTC. There are no unconfirmed customer windows.\n\nAction: use this schedule for the field handover; do not use the superseded Day 4 list.\nOwner: Ben Carter. Deadline: before the next crew briefing.\n\nSource: UTL-MAIL-07. Related: UTL-MAIL-06',
      },
      {
        sourceRef: 'UTL-MAIL-08',
        subject: 'Utilities | Reminder wording needs a clearer contact route',
        body: 'Three customers asked which team to call if their availability changes. Their visits remain confirmed, but the reminder template does not make the customer service contact route clear.\n\nAction: revise the template and ask the field team to review the wording. This is a communication improvement, not a change to the visit plan.\nOwner: Lena Ortiz. Deadline: Day 5, 15:00 UTC.\n\nSource: UTL-MAIL-08',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-09',
        subject: 'Utilities | R12 kit received and checked',
        body: 'The missing R12 cabinet kit arrived on Day 5 and the receiving team confirmed it matches the order. The crew can proceed with the agreed Day 6 window. This confirms readiness, not completion of the visit.\n\nAction: include receipt confirmation in the crew handover.\nOwner: Sam Reed with Aisha Patel. Deadline: Day 5, 16:00 UTC.\n\nSource: UTL-MAIL-09. Related: UTL-MAIL-03, UTL-MAIL-05.',
      },
      {
        sourceRef: 'UTL-MAIL-10',
        subject: 'Utilities | New customer reminder wording approved',
        body: 'The field team approved a clearer customer service contact line for visit reminders. The revised wording is ready, but it has not yet been added to the standard template library.\n\nAction: publish the approved wording and confirm the old version is retired.\nOwner: Lena Ortiz. Deadline: Day 7, 12:00 UTC.\n\nSource: UTL-MAIL-10. Related: UTL-MAIL-08.',
      },
    ],
    meetings: [
      {
        sourceRef: 'UTL-MTG-03',
        subject: 'Utilities | Customer service and crew readiness review',
        body: 'Participants: Lena Ortiz, Aisha Patel, Ben Carter, Sam Reed.\n\nNotes: The R12 kit has arrived and all customer windows are agreed. Customer reminder wording has been approved but still needs publication.\nDecision: proceed with R12 on Day 6; keep template publication as a separate tracked action.\nAction: Aisha reports the visit outcome by Day 6, 16:00 UTC. Lena publishes the template by Day 7, 12:00 UTC.\n\nSource: UTL-MTG-03. Related: UTL-MAIL-09, UTL-MAIL-10.',
        startTime: '16:00', endTime: '16:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-11',
        subject: 'Utilities | All twelve routine visits completed',
        body: 'The field team completed R12 in its revised window and closed the other eleven scheduled visits. All twelve visit records are complete. No further visit rescheduling is required for this period.\n\nAction: reconcile the customer appointment list with the completed work records.\nOwner: Ben Carter. Deadline: Day 7, 10:00 UTC.\n\nSource: UTL-MAIL-11. Related: UTL-MAIL-09.',
      },
      {
        sourceRef: 'UTL-MAIL-12',
        subject: 'Utilities | Earlier equipment checks proposed for next period',
        body: 'The R12 delay was managed without cancelling the visit, but the supplier update arrived after customer windows were agreed. We should check kit availability earlier in the next planning cycle.\n\nAction: draft a simple equipment-readiness checkpoint before customer notices are issued.\nOwner: Sam Reed. Deadline: Day 8, 12:00 UTC.\n\nSource: UTL-MAIL-12',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'UTL-MAIL-13',
        subject: 'Utilities | Records reconciled and reminder template published',
        body: 'Ben reconciled all twelve completed visits against the customer list with no gaps. Lena published the approved reminder template and retired the previous version.\n\nDecision: close the visit scheduling and customer wording actions. The earlier equipment-readiness checkpoint is still open with Sam for Day 8.\nOwner: Maya Chen.\n\nSource: UTL-MAIL-13. Related: UTL-MAIL-10, UTL-MAIL-11, UTL-MAIL-12.',
      },
      {
        sourceRef: 'UTL-MAIL-14',
        subject: 'Utilities | Seven-day service summary and next action',
        body: 'Summary: twelve routine visits completed. One equipment delivery slipped, one visit moved with customer agreement, and the reminder template was improved. The R12 scheduling issue is closed.\n\nRemaining action: Sam drafts an earlier equipment-readiness checkpoint by Day 8, 12:00 UTC. Maya will review it before the next customer notice cycle. No further customer appointments are outstanding.\n\nSource: UTL-MAIL-14. Related: UTL-MAIL-13.',
      },
    ],
    meetings: [
      {
        sourceRef: 'UTL-MTG-04',
        subject: 'Utilities | Operations handover and follow-up',
        body: 'Participants: Maya Chen, Ben Carter, Aisha Patel, Lena Ortiz, Sam Reed.\n\nNotes: All twelve visits and their records are complete. The revised customer reminder template is live. The R12 delivery and scheduling issue is closed.\nDecision: retain a single improvement action for the next planning cycle.\nAction: Sam drafts the equipment-readiness checkpoint by Day 8, 12:00 UTC; Maya reviews before the next notice cycle.\n\nSource: UTL-MTG-04. Related: UTL-MAIL-12, UTL-MAIL-13, UTL-MAIL-14.',
        startTime: '15:00', endTime: '15:30',
      },
    ],
  },
];
