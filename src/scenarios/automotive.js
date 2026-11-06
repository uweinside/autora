export const AUTOMOTIVE_WEEK = [
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-01',
        subject: 'Automotive | Production coordination priorities',
        body: 'Our fictional automotive plant has six assembly batches planned over the next seven days: four standard-trim batches and two comfort-trim batches. This is a routine planning exercise, not a new vehicle launch.\n\nAction: confirm parts availability, shift coverage, and the planned equipment maintenance window.\nOwner: Daniel Ruiz, Production Planner. Deadline: Day 2, 12:00 UTC.\n\nSource: AUT-MAIL-01',
      },
      {
        sourceRef: 'AUT-MAIL-02',
        subject: 'Automotive | Comfort-trim delivery needs reconfirmation',
        body: 'The seat-cover kits for the two comfort-trim batches are expected on Day 3. Standard-trim kits are already available. The supplier has not yet reconfirmed the comfort-trim shipment.\n\nAction: obtain a written arrival update before the next plan is released.\nOwner: Sofia Berg, Supplier Coordinator. Deadline: Day 2, 10:00 UTC.\n\nSource: AUT-MAIL-02',
      },
    ],
    meetings: [
      {
        sourceRef: 'AUT-MTG-01',
        subject: 'Automotive | Production kickoff',
        body: 'Participants: Daniel Ruiz, Sofia Berg, Ethan Cole (Logistics Lead), Iris Wang (Quality Lead), Ben Turner (Maintenance Coordinator).\n\nNotes: Six batches are planned: four standard-trim and two comfort-trim. Standard kits are available; comfort kits still need a delivery confirmation. Routine quality checks remain mandatory.\nDecision: confirm material availability before finalizing batch order.\nAction: Sofia obtains the supplier update by Day 2, 10:00 UTC.\n\nSource: AUT-MTG-01. Related: AUT-MAIL-01, AUT-MAIL-02.',
        startTime: '09:00', endTime: '09:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-03',
        subject: 'Automotive | Comfort-trim kits delayed until Day 4',
        body: 'The supplier now expects the comfort-trim kits on Day 4 rather than Day 3. Standard-trim kits are unaffected. No comfort-trim material has been received yet.\n\nAction: propose building standard-trim batches first and reserve a receiving checkpoint for Day 4.\nOwner: Daniel Ruiz with Ethan Cole. Deadline: Day 2, 16:00 UTC.\n\nSource: AUT-MAIL-03. Related: AUT-MAIL-02.',
      },
      {
        sourceRef: 'AUT-MAIL-04',
        subject: 'Automotive | Routine maintenance and coverage confirmed',
        body: 'Ben confirmed the planned equipment maintenance window for Day 3, 12:00-13:00 UTC. Shift coverage is available for the proposed batch order. The maintenance window does not need to move.\n\nAction: retain the maintenance break in the revised plan. Do not use it as extra production time.\nOwner: Daniel Ruiz. Deadline: Day 3, 09:00 UTC.\n\nSource: AUT-MAIL-04',
      },
    ],
    meetings: [
      {
        sourceRef: 'AUT-MTG-02',
        subject: 'Automotive | Supplier and sequence coordination',
        body: 'Participants: Daniel Ruiz, Sofia Berg, Ethan Cole, Ben Turner.\n\nNotes: Comfort-trim kits are delayed until Day 4. Standard kits and shift coverage are available. The Day 3 maintenance window remains in place.\nDecision: build the four standard-trim batches before the two comfort-trim batches. Keep the six-batch target provisional until kits are received and quality checks pass.\nAction: Daniel issues the revised sequence by Day 3, 09:00 UTC; Ethan checks receipt on Day 4.\n\nSource: AUT-MTG-02. Related: AUT-MAIL-03, AUT-MAIL-04.',
        startTime: '16:00', endTime: '16:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-05',
        subject: 'Automotive | Revised sequence issued and maintenance completed',
        body: 'Daniel issued the standard-first sequence before the shift briefing. Ben completed the scheduled maintenance within its Day 3 window and handed the equipment back through the normal process. Comfort-trim kits are still expected on Day 4.\n\nAction: use the revised plan at each shift handover and keep the receiving checkpoint visible.\nOwner: Daniel Ruiz with Ethan Cole. Deadline: next shift handover.\n\nSource: AUT-MAIL-05. Related: AUT-MAIL-03, AUT-MAIL-04.',
      },
      {
        sourceRef: 'AUT-MAIL-06',
        subject: 'Automotive | Routine check found incomplete batch labels',
        body: 'Iris found incomplete traceability labels on two incoming standard-trim kit containers. The two containers are on hold pending corrected labels and verification. No defect in the parts has been established; do not treat that as a release decision. Other verified stock covers the current standard batches.\n\nAction: request corrected labels and keep the affected containers on hold until Quality signs off.\nOwner: Sofia Berg with Iris Wang. Deadline: Day 4, 12:00 UTC.\n\nSource: AUT-MAIL-06',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-07',
        subject: 'Automotive | Comfort-trim kits received, checks pending',
        body: 'The comfort-trim kits arrived on Day 4 and Logistics matched the quantities to the order. Incoming quality checks are still pending. Receipt alone does not authorize use in production.\n\nAction: complete the normal incoming checks before scheduling comfort-trim assembly.\nOwner: Iris Wang. Deadline: Day 4, 16:00 UTC.\n\nSource: AUT-MAIL-07. Related: AUT-MAIL-03.',
      },
      {
        sourceRef: 'AUT-MAIL-08',
        subject: 'Automotive | Corrected standard-kit labels verified',
        body: 'The supplier provided corrected labels for the two held standard-trim containers. Iris verified them against the delivery records and released those containers through the normal quality process. This closes the label hold, not the separate comfort-kit checks.\n\nAction: update stock status and retain the corrected records.\nOwner: Ethan Cole. Deadline: Day 4, 15:00 UTC.\n\nSource: AUT-MAIL-08. Related: AUT-MAIL-06.',
      },
    ],
    meetings: [
      {
        sourceRef: 'AUT-MTG-03',
        subject: 'Automotive | Quality follow-up',
        body: 'Participants: Iris Wang, Sofia Berg, Ethan Cole, Daniel Ruiz.\n\nNotes: Corrected standard-kit labels were verified and the two containers released. Comfort-trim kits arrived in full and passed the normal incoming checks by 16:00 UTC.\nDecision: release the comfort-trim kits for the two remaining batches. No quality checks were bypassed.\nAction: Daniel confirms the remaining sequence at the next shift briefing. Sofia drafts an earlier label-check step by Day 8, 12:00 UTC.\n\nSource: AUT-MTG-03. Related: AUT-MAIL-06, AUT-MAIL-07, AUT-MAIL-08.',
        startTime: '16:30', endTime: '17:00',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-09',
        subject: 'Automotive | Four standard batches complete, comfort work released',
        body: 'All four standard-trim batches are complete. The two comfort-trim batches are now in the released sequence after the Day 4 incoming checks passed. The six-batch total is not complete yet.\n\nAction: record progress and open tasks at every shift handover.\nOwner: Daniel Ruiz. Deadline: each shift change through Day 6.\n\nSource: AUT-MAIL-09. Related: AUT-MTG-03.',
      },
      {
        sourceRef: 'AUT-MAIL-10',
        subject: 'Automotive | Shift handover missing one material status update',
        body: 'The current handover sheet still shows the comfort-trim kits as awaiting checks, although Iris released them on Day 4. The production plan is correct, but the handover record needs to catch up.\n\nAction: correct the sheet and add a check that material status matches the quality record.\nOwner: Daniel Ruiz with Iris Wang. Deadline: Day 5, 15:00 UTC.\n\nSource: AUT-MAIL-10. Related: AUT-MTG-03, AUT-MAIL-09.',
      },
    ],
    meetings: [
      {
        sourceRef: 'AUT-MTG-04',
        subject: 'Automotive | Shift handover review',
        body: 'Participants: Daniel Ruiz, Iris Wang, Ethan Cole, Ben Turner.\n\nNotes: Four standard batches are complete and two comfort batches remain. Daniel corrected the handover sheet to show the Day 4 quality release; Iris confirmed it matches the quality record.\nDecision: check material status against quality records at each handover. Keep completed work separate from planned work.\nAction: Daniel reports final batch completion by Day 6, 16:00 UTC.\n\nSource: AUT-MTG-04. Related: AUT-MAIL-09, AUT-MAIL-10.',
        startTime: '16:00', endTime: '16:30',
      },
    ],
  },
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-11',
        subject: 'Automotive | All six planned batches completed',
        body: 'The two comfort-trim batches are complete, bringing the total to six: four standard-trim and two comfort-trim. Routine completion checks passed and all batch records are available. The revised sequence absorbed the supplier delay.\n\nAction: reconcile production, material, and handover records before closing the period.\nOwner: Daniel Ruiz with Iris Wang. Deadline: Day 7, 12:00 UTC.\n\nSource: AUT-MAIL-11. Related: AUT-MAIL-09, AUT-MAIL-10.',
      },
      {
        sourceRef: 'AUT-MAIL-12',
        subject: 'Automotive | Supplier follow-up remains open',
        body: 'The delayed comfort-kit delivery and the standard-kit label hold are resolved. Sofia is drafting an earlier label-check step so incomplete paperwork can be caught before dispatch. The draft is not yet approved or in use.\n\nAction: share the draft with Quality and Logistics.\nOwner: Sofia Berg. Deadline: Day 8, 12:00 UTC.\n\nSource: AUT-MAIL-12. Related: AUT-MAIL-06, AUT-MTG-03.',
      },
    ],
    meetings: [],
  },
  {
    emails: [
      {
        sourceRef: 'AUT-MAIL-13',
        subject: 'Automotive | Production and material records reconciled',
        body: 'Daniel and Iris reconciled all six batch records against material releases and shift handovers. There are no outstanding batch holds or missing completion records. The planned maintenance was completed without moving its agreed window.\n\nDecision: close the delivery, label-hold, and handover correction actions. Retain the supplier label-check improvement as an open follow-up.\nOwner: Daniel Ruiz.\n\nSource: AUT-MAIL-13. Related: AUT-MAIL-05, AUT-MAIL-11, AUT-MAIL-12.',
      },
      {
        sourceRef: 'AUT-MAIL-14',
        subject: 'Automotive | Seven-day production summary',
        body: 'Summary: six batches completed after resequencing around a one-day parts delay. Two containers needed corrected labels; Quality verified and released them. Routine maintenance and quality checks were retained, and the handover status mismatch was corrected.\n\nRemaining action: Sofia shares the earlier label-check draft with Iris and Ethan by Day 8, 12:00 UTC. No production batches remain open for this period.\n\nSource: AUT-MAIL-14. Related: AUT-MAIL-13.',
      },
    ],
    meetings: [
      {
        sourceRef: 'AUT-MTG-05',
        subject: 'Automotive | Production review and next-period handover',
        body: 'Participants: Daniel Ruiz, Sofia Berg, Ethan Cole, Iris Wang, Ben Turner.\n\nNotes: All six batches and records are complete. The supplier delivery delay, label hold, and handover correction are closed. Planned maintenance and normal quality checks were preserved.\nDecision: carry one improvement into the next period, without reopening completed batches.\nAction: Sofia sends the earlier label-check draft to Quality and Logistics by Day 8, 12:00 UTC.\n\nSource: AUT-MTG-05. Related: AUT-MAIL-12, AUT-MAIL-13, AUT-MAIL-14.',
        startTime: '15:00', endTime: '15:30',
      },
    ],
  },
];
